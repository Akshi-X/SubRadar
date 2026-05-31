import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";

// GET all subscriptions for the logged-in user
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    
    const result = await query(
      `SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY next_renewal ASC`,
      [userId]
    );

    return NextResponse.json({ subscriptions: result.rows });
  } catch (error: any) {
    console.error("GET subscriptions error:", error);
    return NextResponse.json({ error: "Database error occurred", details: error.message }, { status: 500 });
  }
}

// POST: Add or upsert a manually created subscription
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = (session.user as any).id;
    
    const body = await req.json();
    const { name, amount, cycle, next_renewal, last_billed } = body;

    if (!name || amount === undefined || !cycle || !next_renewal) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount < 0) {
      return NextResponse.json({ error: "Amount must be a positive number" }, { status: 400 });
    }

    // Insert or update on conflict of (user_id, name)
    const result = await query(
      `INSERT INTO subscriptions (user_id, name, amount, currency, cycle, next_renewal, last_billed, source)
       VALUES ($1, $2, $3, 'INR', $4, $5, $6, 'manual')
       ON CONFLICT (user_id, name) DO UPDATE SET
         amount = EXCLUDED.amount,
         cycle = EXCLUDED.cycle,
         next_renewal = EXCLUDED.next_renewal,
         last_billed = EXCLUDED.last_billed,
         source = 'manual',
         updated_at = now()
       RETURNING *`,
      [userId, name, numericAmount, cycle, next_renewal, last_billed || null]
    );

    return NextResponse.json({ success: true, subscription: result.rows[0] });
  } catch (error: any) {
    console.error("POST subscription error:", error);
    return NextResponse.json({ error: "Database error occurred", details: error.message }, { status: 500 });
  }
}

// DELETE a subscription owned by the user
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const userId = (session.user as any).id;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Missing subscription ID" }, { status: 400 });
    }

    const result = await query(
      `DELETE FROM subscriptions WHERE id = $1 AND user_id = $2 RETURNING *`,
      [id, userId]
    );

    if (result.rowCount === 0) {
      return NextResponse.json({ error: "Subscription not found or not owned by user" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Subscription deleted successfully" });
  } catch (error: any) {
    console.error("DELETE subscription error:", error);
    return NextResponse.json({ error: "Database error occurred", details: error.message }, { status: 500 });
  }
}
