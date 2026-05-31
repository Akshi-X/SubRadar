import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { query } from "@/lib/db";
import { sendRenewalAlertEmail, UpcomingRenewal } from "@/lib/mailer";
import { sendTelegramAlert } from "@/lib/telegram";

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized. Please sign in." }, { status: 401 });
    }
    const userId = (session.user as any).id;

    // 2. Fetch user details (email, name, telegram chat id)
    const userRes = await query("SELECT * FROM users WHERE id = $1", [userId]);
    if (userRes.rowCount === 0) {
      return NextResponse.json({ error: "User account not found in database." }, { status: 404 });
    }
    const dbUser = userRes.rows[0];

    // 3. Fetch user subscriptions renewing in next 7 days (including today)
    // next_renewal <= CURRENT_DATE + 7 and next_renewal >= CURRENT_DATE
    const subsRes = await query(
      `SELECT * FROM subscriptions 
       WHERE user_id = $1 
         AND next_renewal <= CURRENT_DATE + 7 
         AND next_renewal >= CURRENT_DATE`,
      [userId]
    );

    const subscriptions = subsRes.rows;

    if (subscriptions.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No upcoming renewals found in the next 7 days. No alerts sent.",
        alertCount: 0,
      });
    }

    // 4. Format and map upcoming renewals
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingRenewals: UpcomingRenewal[] = subscriptions.map((sub) => {
      const renewalDate = new Date(sub.next_renewal);
      renewalDate.setHours(0, 0, 0, 0);
      
      const diffTime = renewalDate.getTime() - today.getTime();
      const daysLeft = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

      return {
        name: sub.name,
        amount: parseFloat(sub.amount),
        cycle: sub.cycle,
        next_renewal: new Date(sub.next_renewal).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }),
        daysLeft,
      };
    });

    const servicesAlerted = upcomingRenewals.map((r) => r.name);
    const channelsSent: string[] = [];

    // 5. Send Email Alert via Nodemailer
    try {
      await sendRenewalAlertEmail(dbUser.email, dbUser.name || "SubRadar User", upcomingRenewals);
      channelsSent.push("email");
      
      // Log alert_log for email
      await query(
        `INSERT INTO alert_logs (user_id, services_alerted, channel)
         VALUES ($1, $2, 'email')`,
        [userId, servicesAlerted]
      );
    } catch (mailErr) {
      console.error("Failed to send renewal email:", mailErr);
    }

    // 6. Send Telegram Alert if configured
    if (dbUser.telegram_chat_id) {
      try {
        const tgSuccess = await sendTelegramAlert(
          dbUser.telegram_chat_id,
          dbUser.name || "SubRadar User",
          upcomingRenewals
        );
        if (tgSuccess) {
          channelsSent.push("telegram");
          
          // Log alert_log for telegram
          await query(
            `INSERT INTO alert_logs (user_id, services_alerted, channel)
             VALUES ($1, $2, 'telegram')`,
            [userId, servicesAlerted]
          );
        }
      } catch (tgErr) {
        console.error("Failed to send Telegram alert:", tgErr);
      }
    }

    if (channelsSent.length === 0) {
      return NextResponse.json(
        { error: "Alerts failed to dispatch across all channels." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Renewal alert forecast dispatched successfully!`,
      channels: channelsSent,
      services: servicesAlerted,
      alertCount: upcomingRenewals.length,
    });
  } catch (error: any) {
    console.error("Error in /api/send-alert:", error);
    return NextResponse.json(
      { error: "Internal server error occurred.", details: error.message || error },
      { status: 500 }
    );
  }
}
