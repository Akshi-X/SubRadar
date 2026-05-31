import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { sendRenewalAlertEmail, UpcomingRenewal } from "@/lib/mailer";
import { sendTelegramAlert } from "@/lib/telegram";

export async function GET(req: NextRequest) {
  // Optional Vercel Cron Security verification
  const authHeader = req.headers.get("Authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized cron execution." }, { status: 401 });
  }

  console.log("[Cron: Send Alerts] Commencing daily alert dispatcher...");

  try {
    // 1. Fetch all subscriptions renewing in next 7 days across all users
    const subsRes = await query(
      `SELECT * FROM subscriptions 
       WHERE next_renewal <= CURRENT_DATE + 7 
         AND next_renewal >= CURRENT_DATE`
    );

    const activeRenewals = subsRes.rows;
    console.log(`[Cron: Send Alerts] Detected ${activeRenewals.length} upcoming renewals requiring alerts.`);

    if (activeRenewals.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No upcoming renewals found across any users. No alerts dispatched.",
        dispatchedCount: 0,
      });
    }

    // 2. Group subscriptions by user_id
    const userGroupMap: Record<string, any[]> = {};
    activeRenewals.forEach((sub) => {
      if (!userGroupMap[sub.user_id]) {
        userGroupMap[sub.user_id] = [];
      }
      userGroupMap[sub.user_id].push(sub);
    });

    const userIds = Object.keys(userGroupMap);
    let successfulDispatches = 0;
    let failedDispatches = 0;

    // 3. Process alerts per user group
    for (const userId of userIds) {
      try {
        // Fetch user account information
        const userRes = await query("SELECT id, email, name, telegram_chat_id FROM users WHERE id = $1", [userId]);
        if (userRes.rowCount === 0) {
          console.warn(`[Cron: Send Alerts] User ID ${userId} not found in database. Skipping.`);
          continue;
        }
        const dbUser = userRes.rows[0];
        const userSubs = userGroupMap[userId];

        // Format dates & days remaining
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const formattedRenewals: UpcomingRenewal[] = userSubs.map((sub) => {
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

        const servicesAlerted = formattedRenewals.map((r) => r.name);
        let channelsSentCount = 0;

        // A. Dispatch Email Alert
        try {
          await sendRenewalAlertEmail(dbUser.email, dbUser.name || "SubRadar User", formattedRenewals);
          channelsSentCount++;
          
          // Log alert_log inside DB
          await query(
            `INSERT INTO alert_logs (user_id, services_alerted, channel)
             VALUES ($1, $2, 'email')`,
            [userId, servicesAlerted]
          );
        } catch (mailErr) {
          console.error(`[Cron: Send Alerts] Email alert failed for ${dbUser.email}:`, mailErr);
        }

        // B. Dispatch Telegram Alert
        if (dbUser.telegram_chat_id) {
          try {
            const tgSuccess = await sendTelegramAlert(
              dbUser.telegram_chat_id,
              dbUser.name || "SubRadar User",
              formattedRenewals
            );
            if (tgSuccess) {
              channelsSentCount++;
              
              // Log alert_log inside DB
              await query(
                `INSERT INTO alert_logs (user_id, services_alerted, channel)
                 VALUES ($1, $2, 'telegram')`,
                [userId, servicesAlerted]
              );
            }
          } catch (tgErr) {
            console.error(`[Cron: Send Alerts] Telegram alert failed for user ${dbUser.email}:`, tgErr);
          }
        }

        if (channelsSentCount > 0) {
          successfulDispatches++;
        } else {
          failedDispatches++;
        }

      } catch (userErr) {
        console.error(`[Cron: Send Alerts] Failed to dispatch alerts for user group ${userId}:`, userErr);
        failedDispatches++;
      }
    }

    return NextResponse.json({
      success: true,
      message: "Daily alert dispatching completed.",
      successfulUsers: successfulDispatches,
      failedUsers: failedDispatches,
      totalAlertedSubscriptions: activeRenewals.length,
    });

  } catch (error: any) {
    console.error("[Cron: Send Alerts Error]", error);
    return NextResponse.json(
      { error: "Cron alerts encountered an internal failure.", details: error.message || error },
      { status: 500 }
    );
  }
}
