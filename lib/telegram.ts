import { UpcomingRenewal } from './mailer';

/**
 * Sends a premium Markdown notification via the Telegram Bot API.
 */
export async function sendTelegramAlert(
  chatId: string,
  userName: string,
  renewals: UpcomingRenewal[]
): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    console.log("Telegram alert skipped: TELEGRAM_BOT_TOKEN environment variable not set.");
    return false;
  }

  const currencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  });

  let message = `🔔 *SubRadar Renewal Forecast*\n\n`;
  message += `Hi ${userName},\nWe detected *${renewals.length}* subscription renewals in the next 7 days:\n\n`;

  renewals.forEach((r, idx) => {
    let urgencyEmoji = 'ℹ️';
    if (r.daysLeft <= 3) urgencyEmoji = '🚨';
    else if (r.daysLeft <= 7) urgencyEmoji = '⚠️';

    message += `${urgencyEmoji} *${idx + 1}. ${r.name}*\n`;
    message += `💰 Amount: *${currencyFormatter.format(r.amount)}* (${r.cycle})\n`;
    const daysStr = r.daysLeft === 0 ? 'Today!' : r.daysLeft === 1 ? '1 day left!' : `${r.daysLeft} days left`;
    message += `🗓 Date: *${r.next_renewal}* (_${daysStr}_)\n\n`;
  });

  const dashboardUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  message += `🔗 [Open SubRadar Dashboard](${dashboardUrl}/dashboard)`;

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'Markdown',
        disable_web_page_preview: true,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`Telegram Bot API HTTP Error:`, errText);
      return false;
    }

    console.log(`Telegram alert successfully delivered to chat: ${chatId}`);
    return true;
  } catch (err) {
    console.error(`Failed to execute Telegram bot alert:`, err);
    return false;
  }
}
