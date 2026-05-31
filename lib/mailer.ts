import nodemailer from 'nodemailer';

export interface UpcomingRenewal {
  name: string;
  amount: number;
  cycle: string;
  next_renewal: string;
  daysLeft: number;
}

export function getTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465, // true for port 465, false for 587 / other ports
    auth: user && pass ? { user, pass } : undefined,
    tls: {
      rejectUnauthorized: false
    }
  });
}

export async function sendRenewalAlertEmail(
  toEmail: string,
  userName: string,
  renewals: UpcomingRenewal[]
) {
  const transporter = getTransporter();
  
  const currencyFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  });

  const renewalCardsHtml = renewals.map(r => {
    let glowColor = '#06B6D4'; // cyan (safe)
    let badgeBg = 'rgba(6, 182, 212, 0.1)';
    let textColor = '#06B6D4';
    
    if (r.daysLeft <= 3) {
      glowColor = '#EF4444'; // red (urgent)
      badgeBg = 'rgba(239, 68, 68, 0.1)';
      textColor = '#EF4444';
    } else if (r.daysLeft <= 7) {
      glowColor = '#F59E0B'; // amber (warn)
      badgeBg = 'rgba(245, 158, 11, 0.1)';
      textColor = '#F59E0B';
    }

    return `
      <div style="background-color: #121826; border: 1px solid ${glowColor}; border-radius: 12px; padding: 20px; margin-bottom: 16px; text-align: left;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr>
            <td style="font-size: 20px; font-weight: bold; color: #FFFFFF; font-family: 'Syne', sans-serif;">
              ${r.name}
            </td>
            <td align="right">
              <span style="background-color: ${badgeBg}; color: ${textColor}; padding: 6px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; border: 1px solid ${glowColor}50;">
                ${r.daysLeft === 0 ? 'Renewing today!' : r.daysLeft === 1 ? '1 day left!' : `${r.daysLeft} days left`}
              </span>
            </td>
          </tr>
          <tr>
            <td colspan="2" style="padding-top: 12px; font-size: 14px; color: #94A3B8; font-family: 'Inter', sans-serif;">
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="color: #94A3B8;">Amount: <strong style="color: #FFFFFF;">${currencyFormatter.format(r.amount)}</strong> (${r.cycle})</td>
                  <td align="right" style="color: #94A3B8;">Renewal Date: <strong style="color: #FFFFFF;">${r.next_renewal}</strong></td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </div>
    `;
  }).join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Upcoming Renewal Alerts — SubRadar</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Syne:wght@700&display=swap');
        </style>
      </head>
      <body style="background-color: #0B0F19; margin: 0; padding: 0; font-family: 'Inter', Arial, sans-serif; color: #FFFFFF; text-align: center; -webkit-font-smoothing: antialiased;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #0B0F19; padding: 40px 10px;">
          <tr>
            <td align="center">
              <table width="100%" max-width="600" style="max-width: 600px; background-color: #0F1424; border: 1px solid #1E293B; border-radius: 16px; padding: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.6);" cellpadding="0" cellspacing="0" border="0">
                <!-- Header -->
                <tr>
                  <td align="center" style="padding-bottom: 24px;">
                    <div style="font-family: 'Syne', sans-serif; font-size: 28px; font-weight: bold; color: #7C3AED; letter-spacing: 1px;">
                      Sub<span style="color: #06B6D4;">Radar</span>
                    </div>
                    <div style="color: #94A3B8; font-size: 13px; margin-top: 6px; letter-spacing: 0.5px;">Know before you're charged.</div>
                  </td>
                </tr>
                
                <!-- Intro -->
                <tr>
                  <td style="font-size: 15px; line-height: 1.6; color: #94A3B8; padding-bottom: 24px; text-align: left;">
                    Hi <strong style="color: #FFFFFF;">${userName}</strong>,<br><br>
                    This is your automatic subscription renewal forecast. We detected <strong style="color: #06B6D4;">${renewals.length} upcoming renewals</strong> scheduled within the next 7 days.
                  </td>
                </tr>

                <!-- Cards Grid -->
                <tr>
                  <td>
                    ${renewalCardsHtml}
                  </td>
                </tr>

                <!-- Footer / CTA -->
                <tr>
                  <td align="center" style="padding-top: 30px; border-top: 1px solid #1E293B;">
                    <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/dashboard" style="background-color: #7C3AED; color: #FFFFFF; text-decoration: none; padding: 12px 28px; border-radius: 8px; font-weight: bold; font-size: 14px; display: inline-block; box-shadow: 0 4px 14px rgba(124, 58, 237, 0.4); font-family: 'Inter', sans-serif;">
                      Open Dashboard
                    </a>
                    <p style="color: #64748B; font-size: 11px; margin-top: 30px; line-height: 1.5; font-family: 'Inter', sans-serif;">
                      You are receiving this automated alert because you authenticated SubRadar.<br>
                      To configure your notifications or link custom details, visit your dashboard settings.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;

  const senderEmail = process.env.SMTP_USER || 'no-reply@subradar.com';

  return transporter.sendMail({
    from: `"SubRadar Alerts" <${senderEmail}>`,
    to: toEmail,
    subject: `⚠️ SubRadar: ${renewals.length} Subscriptions Renewing Soon!`,
    html: htmlContent,
  });
}
