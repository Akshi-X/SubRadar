import { GoogleGenerativeAI } from "@google/generative-ai";
import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

async function test() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const combinedText = `From: billing@netflix.com\nSubject: Your Netflix Membership\nDate: 2023-10-15T12:00:00.000Z\n\nBody:\nYour monthly Netflix membership for $15.49 has been renewed. Next billing date is Nov 15, 2023.`;

  const prompt = `
  You are an expert at extracting subscription billing details from emails.
  Extract the following information from the email text below:
  - name: The name of the subscription service (e.g., Netflix, Spotify, Amazon Prime, Google One, etc.)
  - amount: The billed amount as a number. If the currency is USD, convert it to INR (multiply by 84). Return only the number.
  - cycle: The billing cycle, which must be exactly one of: "monthly", "yearly", "quarterly". Default to "monthly".
  - last_billed: The date the bill was issued, in YYYY-MM-DD format.
  - next_renewal: The date the next bill is due, in YYYY-MM-DD format. Calculate this based on last_billed and cycle if not explicitly stated.

  Return the result strictly as a valid JSON object matching this schema, with no markdown formatting or extra text:
  {
    "name": "Service Name",
    "amount": 199.0,
    "cycle": "monthly",
    "last_billed": "YYYY-MM-DD",
    "next_renewal": "YYYY-MM-DD"
  }

  Email Text:
  ${combinedText}
  `;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    console.log("RAW GEMINI RESPONSE:");
    console.log(text);
    
    let jsonString = text;
    const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      jsonString = jsonMatch[1];
    } else {
      const start = text.indexOf('{');
      const end = text.lastIndexOf('}');
      if (start !== -1 && end !== -1) {
        jsonString = text.substring(start, end + 1);
      }
    }
    
    console.log("EXTRACTED JSON STRING:");
    console.log(jsonString);

    const data = JSON.parse(jsonString);
    console.log("PARSED DATA:");
    console.log(data);
  } catch (error) {
    console.error("Error:", error);
  }
}

test();
