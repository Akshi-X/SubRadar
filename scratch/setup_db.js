const { Pool } = require('pg');
const path = require('path');
const fs = require('fs');

// Load environment variables from .env.local or .env in the project root
const rootEnvPath = path.resolve(__dirname, '../.env.local');
const rootEnv2Path = path.resolve(__dirname, '../.env');

let envFileContent = '';
if (fs.existsSync(rootEnvPath)) {
  envFileContent = fs.readFileSync(rootEnvPath, 'utf8');
} else if (fs.existsSync(rootEnv2Path)) {
  envFileContent = fs.readFileSync(rootEnv2Path, 'utf8');
}

if (envFileContent) {
  envFileContent.split('\n').forEach(line => {
    // Clean comments
    const cleanLine = line.split('#')[0].trim();
    const parts = cleanLine.split('=');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
      if (key && !process.env[key]) {
        process.env[key] = val;
      }
    }
  });
}

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("Error: DATABASE_URL environment variable is not defined in .env.local.");
  process.exit(1);
}

// Strip query parameters (like ?sslmode=...) to allow programmatic rejectUnauthorized rules to take precedence
const cleanConnectionString = connectionString.split('?')[0];

const pool = new Pool({
  connectionString: cleanConnectionString,
  ssl: connectionString.includes('localhost') || connectionString.includes('127.0.0.1')
    ? false
    : { rejectUnauthorized: false }
});

const sql = `
CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  email text UNIQUE NOT NULL,
  name text,
  access_token text,
  refresh_token text,
  token_expiry timestamptz,
  telegram_chat_id text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  amount numeric NOT NULL,
  currency text DEFAULT 'INR',
  cycle text CHECK (cycle in ('monthly','yearly','quarterly')),
  next_renewal date NOT NULL,
  last_billed date,
  source text CHECK (source in ('gmail','manual')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT unique_user_subscription UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS alert_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text REFERENCES users(id) ON DELETE CASCADE,
  sent_at timestamptz DEFAULT now(),
  services_alerted text[],
  channel text CHECK (channel in ('email','telegram'))
);
`;

async function main() {
  console.log("Connecting to PostgreSQL...");
  const client = await pool.connect();
  try {
    console.log("Running schema migrations...");
    await client.query(sql);
    console.log("Success! SubRadar database schema has been initialized successfully.");
  } catch (err) {
    console.error("Migration failed:", err);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
