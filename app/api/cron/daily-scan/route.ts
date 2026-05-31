import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { scanUserGmail } from "@/lib/gmail";

/**
 * Refreshes an expired Google OAuth access token using a persistent refresh token.
 */
async function refreshGoogleAccessToken(refreshToken: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET environment variables.");
  }

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Google token refresh failed: ${response.statusText}. Details: ${errorBody}`);
  }

  const data = await response.json();
  
  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in, // seconds
  };
}

export async function GET(req: NextRequest) {
  // Optional Vercel Cron Security verification
  const authHeader = req.headers.get("Authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized cron execution." }, { status: 401 });
  }

  console.log("[Cron: Daily Scan] Commencing daily scan for all users...");

  try {
    // 1. Fetch all users who have a refresh token
    const usersRes = await query(
      "SELECT id, email, name, access_token, refresh_token, token_expiry FROM users WHERE refresh_token IS NOT NULL"
    );
    const users = usersRes.rows;

    console.log(`[Cron: Daily Scan] Found ${users.length} registered users with offline access.`);
    
    let scannedCount = 0;
    let failedCount = 0;

    for (const user of users) {
      try {
        let accessToken = user.access_token;
        let expiry = user.token_expiry ? new Date(user.token_expiry) : new Date(0);
        
        const now = new Date();
        const bufferTime = 5 * 60 * 1000; // 5 minute buffer

        // 2. Check if access token is expired or close to expiring
        if (expiry.getTime() - now.getTime() <= bufferTime) {
          console.log(`[Cron: Daily Scan] Token expired or expiring soon for user ${user.email}. Triggering refresh...`);
          
          const refreshResult = await refreshGoogleAccessToken(user.refresh_token);
          accessToken = refreshResult.accessToken;
          const newExpiry = new Date(Date.now() + refreshResult.expiresIn * 1000);

          // Update PostgreSQL user record with fresh tokens
          await query(
            `UPDATE users 
             SET access_token = $1, token_expiry = $2 
             WHERE id = $3`,
            [accessToken, newExpiry, user.id]
          );
          
          console.log(`[Cron: Daily Scan] Token refreshed successfully for: ${user.email}`);
        }

        // 3. Scan Gmail with the refreshed access token
        console.log(`[Cron: Daily Scan] Scanning Gmail for: ${user.email}`);
        const parsedSubscriptions = await scanUserGmail(accessToken);

        // 4. Persist/Upsert subscriptions in database
        for (const sub of parsedSubscriptions) {
          await query(
            `INSERT INTO subscriptions (user_id, name, amount, currency, cycle, next_renewal, last_billed, source)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (user_id, name) DO UPDATE SET
               amount = EXCLUDED.amount,
               currency = EXCLUDED.currency,
               cycle = EXCLUDED.cycle,
               next_renewal = EXCLUDED.next_renewal,
               last_billed = EXCLUDED.last_billed,
               source = EXCLUDED.source,
               updated_at = now()`,
            [
              user.id,
              sub.name,
              sub.amount,
              sub.currency,
              sub.cycle,
              sub.next_renewal,
              sub.last_billed,
              sub.source,
            ]
          );
        }

        scannedCount++;
      } catch (userErr) {
        console.error(`[Cron: Daily Scan] Failed to sync user ${user.email}:`, userErr);
        failedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      message: "Daily scan completed.",
      processedUsers: scannedCount,
      failedUsers: failedCount,
    });

  } catch (error: any) {
    console.error("[Cron: Daily Scan Error]", error);
    return NextResponse.json(
      { error: "Daily scan encountered an internal failure.", details: error.message || error },
      { status: 500 }
    );
  }
}
