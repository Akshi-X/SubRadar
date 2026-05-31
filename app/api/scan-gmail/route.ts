import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { scanUserGmail } from "@/lib/gmail";
import { query } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !(session as any).accessToken) {
      return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
    }

    const accessToken = (session as any).accessToken;
    const userId = (session.user as any).id;

    if (!userId) {
      return NextResponse.json({ error: "User ID not found in session." }, { status: 400 });
    }

    console.log(`Starting Gmail scan for user: ${userId}`);
    const parsedSubscriptions = await scanUserGmail(accessToken);

    // Persist subscriptions in PostgreSQL database
    let upsertCount = 0;
    for (const sub of parsedSubscriptions) {
      try {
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
            userId,
            sub.name,
            sub.amount,
            sub.currency,
            sub.cycle,
            sub.next_renewal,
            sub.last_billed,
            sub.source,
          ]
        );
        upsertCount++;
      } catch (dbErr) {
        console.error(`Failed to upsert subscription "${sub.name}" into database:`, dbErr);
      }
    }

    console.log(`Successfully upserted ${upsertCount} of ${parsedSubscriptions.length} subscriptions.`);

    return NextResponse.json({
      success: true,
      message: "Gmail scan and database sync completed successfully.",
      count: parsedSubscriptions.length,
      saved: upsertCount,
      subscriptions: parsedSubscriptions,
    });
  } catch (error: any) {
    console.error("Error inside /api/scan-gmail:", error);
    return NextResponse.json(
      { error: "Internal server error occurred during scan.", details: error.message || error },
      { status: 500 }
    );
  }
}
