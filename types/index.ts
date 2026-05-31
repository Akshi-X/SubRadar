export interface User {
  id: string; // Google sub id or email
  email: string;
  name?: string;
  access_token?: string;
  refresh_token?: string;
  token_expiry?: string; // ISO timestamptz string
  telegram_chat_id?: string;
  created_at?: string;
}

export interface Subscription {
  id: string; // uuid string
  user_id: string;
  name: string;
  amount: number; // numeric in Postgres, parsed as number in JS
  currency: string; // default 'INR'
  cycle: 'monthly' | 'yearly' | 'quarterly';
  next_renewal: string; // date string YYYY-MM-DD
  last_billed?: string; // date string YYYY-MM-DD
  source: 'gmail' | 'manual';
  created_at?: string;
  updated_at?: string;
}

export interface AlertLog {
  id: string; // uuid string
  user_id: string;
  sent_at: string; // ISO timestamptz string
  services_alerted: string[]; // text[] in Postgres
  channel: 'email' | 'telegram';
}
