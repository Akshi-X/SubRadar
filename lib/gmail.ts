import { google } from 'googleapis';
import { parseBillingEmailsBatch, ExtractedSubscription } from './parser';

/**
 * Creates a Google OAuth2 client authenticated with the user's access token.
 */
export function getGmailClient(accessToken: string) {
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  oauth2Client.setCredentials({ access_token: accessToken });
  return google.gmail({ version: 'v1', auth: oauth2Client });
}

/**
 * Extracts the body text from a Gmail message payload.
 * Deals with text/plain, text/html, and multi-part messages.
 */
export function getEmailBody(payload: any): string {
  if (!payload) return '';

  let body = '';

  // 1. If payload has parts (multipart), recursively search them
  if (payload.parts && payload.parts.length > 0) {
    for (const part of payload.parts) {
      body += getEmailBody(part);
    }
  }

  // 2. If it's a leaf node, extract content if it's text/plain or text/html
  const mimeType = payload.mimeType || '';
  if (mimeType.includes('text/plain') || mimeType.includes('text/html')) {
    const data = payload.body?.data;
    if (data) {
      const decoded = Buffer.from(data, 'base64').toString('utf8');
      body += decoded + '\n';
    }
  }

  // Fallback: Check if direct body data exists
  if (!body && payload.body?.data) {
    body = Buffer.from(payload.body.data, 'base64').toString('utf8');
  }

  return body;
}

/**
 * Scans a user's Gmail inbox for subscription billing emails and parses them.
 */
export async function scanUserGmail(accessToken: string): Promise<ExtractedSubscription[]> {
  const gmail = getGmailClient(accessToken);
  const subscriptionsMap: Record<string, ExtractedSubscription> = {};

  // Define Gmail search query combining keywords and sender domains
  // This will find emails matching receipt subjects FROM our primary list of service domains.
  const query = `
    (subject:(receipt OR invoice OR billing OR renewal OR subscription OR "thank you" OR payment OR charged OR membership OR plan OR statement OR order) OR "receipt" OR "invoice" OR "renewal" OR "subscription" OR "auto-renew")
    from:(netflix.com OR spotify.com OR amazon.in OR amazon.com OR apple.com OR google.com OR microsoft.com OR hotstar.com OR disneyplus.com OR anthropic.com OR primevideo.com OR youtube.com OR notion.so OR figma.com OR github.com OR dropbox.com OR adobe.com OR linkedin.com OR zoom.us OR slack.com OR openai.com)
  `.replace(/\s+/g, ' ').trim();

  console.log(`Starting scan with query: ${query}`);

  try {
    // 1. Fetch message list
    const res = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      maxResults: 100, // Fetch up to 100 recent emails to increase hit rate
    });

    const messages = res.data.messages || [];
    console.log(`Gmail scan found ${messages.length} matching emails.`);

    if (messages.length === 0) {
      return [];
    }

    // 2. Fetch full details for each email and prepare them for parsing
    const parsedEmailsInfo = [];

    for (const msg of messages) {
      if (!msg.id) continue;

      try {
        const details = await gmail.users.messages.get({
          userId: 'me',
          id: msg.id,
          format: 'full',
        });

        const payload = details.data.payload;
        const headers = payload?.headers || [];

        // Extract sender, subject, date
        const sender = headers.find((h) => h.name?.toLowerCase() === 'from')?.value || '';
        const subject = headers.find((h) => h.name?.toLowerCase() === 'subject')?.value || '';
        const dateStr = headers.find((h) => h.name?.toLowerCase() === 'date')?.value || '';
        
        const date = dateStr ? new Date(dateStr) : new Date();
        const body = getEmailBody(payload);

        parsedEmailsInfo.push({
          sender,
          subject,
          body,
          date,
        });
      } catch (err) {
        console.error(`Failed to fetch message ${msg.id}:`, err);
      }
    }

    // 3. Batch process emails with Gemini to avoid 429 Too Many Requests
    // We will batch them in groups of 15 to stay within safe token limits per request
    const BATCH_SIZE = 15;
    for (let i = 0; i < parsedEmailsInfo.length; i += BATCH_SIZE) {
      const batch = parsedEmailsInfo.slice(i, i + BATCH_SIZE);
      console.log(`Processing batch ${Math.floor(i/BATCH_SIZE) + 1} of ${Math.ceil(parsedEmailsInfo.length/BATCH_SIZE)} (${batch.length} emails)`);
      
      const subscriptions = await parseBillingEmailsBatch(batch);
      
      if (!subscriptions || subscriptions.length === 0) continue;

      // Deduplicate: Keep only the most recent email subscription per service
      for (const subscription of subscriptions) {
        const existing = subscriptionsMap[subscription.name];
        if (!existing) {
          subscriptionsMap[subscription.name] = subscription;
        } else {
          // Compare dates to ensure we keep the absolute latest
          const existingDate = new Date(existing.last_billed);
          const currentDate = new Date(subscription.last_billed);
          if (currentDate > existingDate) {
            subscriptionsMap[subscription.name] = subscription;
          }
        }
      }
      
      // Wait for 5 seconds between batches to respect rate limits further
      if (i + BATCH_SIZE < parsedEmailsInfo.length) {
         await new Promise(resolve => setTimeout(resolve, 5000));
      }
    }

  } catch (error) {
    console.error('Error scanning Gmail:', error);
    throw error;
  }

  // Convert map to array
  const subscriptions = Object.values(subscriptionsMap);
  console.log(`Scan completed. Extracted ${subscriptions.length} unique subscriptions.`);
  return subscriptions;
}
