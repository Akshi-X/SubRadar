import { GoogleGenerativeAI } from "@google/generative-ai";

export interface ParsedEmailInfo {
  sender: string;
  subject: string;
  body: string;
  date: Date;
}

export interface ExtractedSubscription {
  name: string;
  amount: number;
  currency: string;
  cycle: 'monthly' | 'yearly' | 'quarterly';
  next_renewal: string; // ISO date string (YYYY-MM-DD)
  last_billed: string;  // ISO date string (YYYY-MM-DD)
  source: 'gmail';
}

/**
 * Batch parse function taking an array of raw email info and returning ExtractedSubscriptions
 * using Google Gemini for accurate parsing. This avoids hitting rate limits (429).
 */
export async function parseBillingEmailsBatch(emails: ParsedEmailInfo[]): Promise<ExtractedSubscription[]> {
  if (emails.length === 0) return [];

  const combinedText = emails.map((email, index) => 
    `--- EMAIL ${index + 1} ---
From: ${email.sender}
Subject: ${email.subject}
Date: ${email.date.toISOString()}

Body:
${email.body.substring(0, 2000)}` // Limit each email body to 2000 chars to save tokens
  ).join('\n\n');

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
    // Using gemini-flash-latest for fast and cheap inference
    const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

    const prompt = `
    You are an expert at extracting recurring subscription billing details from emails.
    Below is a batch of emails. Extract the subscription details from all of them combined.
    
    CRITICAL INSTRUCTIONS:
    1. ONLY extract RECURRING subscriptions (e.g., Netflix, Spotify, iCloud, AWS, Gym memberships, Software SaaS).
    2. DO NOT extract one-time purchases (e.g., Uber rides, food delivery, Amazon shopping orders, single item purchases).
    
    If the emails contain recurring subscriptions, return them as a JSON ARRAY of objects matching this exact schema:
    [
      {
        "name": "Service Name (e.g. Netflix)",
        "amount": 199.0,
        "cycle": "monthly", // strictly one of: "monthly", "yearly", "quarterly"
        "last_billed": "YYYY-MM-DD",
        "next_renewal": "YYYY-MM-DD"
      }
    ]
    
    If there are NO recurring subscriptions found in the emails, return an empty array: []

    Convert USD amounts to INR by multiplying by 84. Return only the numeric amount.
    Return ONLY the valid JSON array. Do not include markdown ticks, explanations, or any other text.

    Emails Batch Text:
    ${combinedText}
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Robust JSON extraction
    let jsonString = text.trim();
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      jsonString = jsonMatch[1].trim();
    } else {
      const start = text.indexOf('[');
      const end = text.lastIndexOf(']');
      if (start !== -1 && end !== -1) {
        jsonString = text.substring(start, end + 1);
      }
    }
    
    const data = JSON.parse(jsonString);

    if (!Array.isArray(data)) {
        return [];
    }

    const subscriptions: ExtractedSubscription[] = [];

    for (const item of data) {
      if (item.name && item.amount !== undefined) {
        subscriptions.push({
          name: item.name,
          amount: Number(item.amount) || 0,
          currency: 'INR',
          cycle: item.cycle === 'yearly' || item.cycle === 'quarterly' ? item.cycle : 'monthly',
          next_renewal: item.next_renewal || item.last_billed || new Date().toISOString().split('T')[0],
          last_billed: item.last_billed || new Date().toISOString().split('T')[0],
          source: 'gmail',
        });
      }
    }

    return subscriptions;
  } catch (error) {
    console.error("Error parsing batch with Gemini:", error);
    return []; // Return empty array on failure so we can continue
  }
}
