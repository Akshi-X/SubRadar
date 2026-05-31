# SubRadar 🌌 — Automated Subscription Tracker

SubRadar is a premium subscription tracking web application built on a modern 3D glassmorphic dark theme. The core user flow is designed for zero manual entry: a user clicks **"Connect Gmail"**, approves the Google OAuth consent, and is immediately redirected to a fully populated dashboard showing their active subscriptions, monthly spends, yearly projections, and upcoming renewal timeline—parsed directly from email billing receipts, invoices, and purchase confirmations.

---

## 🚀 Key Visual & Feature Highlights

- **3D Floating Hero**: Slow-drifting brand initial cards (Netflix, Spotify, Apple, Google, YouTube, etc.) orbiting in a responsive Three.js particle starfield.
- **Urgency Glow Cards**: Subscriptions render as card components with backdrop glass blurs and border glows that change color by urgency:
  - **Cyan Glow (Safe)**: > 7 days left.
  - **Amber Glow (Warning)**: Within 7 days.
  - **Red Glow (Critical)**: Within 3 days (pulses visually).
  - Hovering lifts cards by `translateY(-6px)` and intensifies their glowing shadows.
- **Onboarding Shimmer & Status Progress**: Upon first login, shows a detailed progress bar detailing the background scan steps while rendering 6 shimmer card skeletons.
- **Recharts Analytics**: Monthly recurring costs bar charts and category division donut pie charts.
- **Futuristic Renewal Timeline**: Scrollable 30-day horizontal calendar timeline mapping upcoming renewals.
- **SMTP & Telegram Notifications**: Warning alerts are sent out at 7 days and 3 days. Includes a Telegram bot integration to receive warning forecast updates.
- **Automated Offline Sync**: Vercel daily crons refresh Google OAuth tokens offline and trigger sweeps automatically.

---

## 🛠 Tech Stack

- **Frontend**: Next.js 14 App Router, Tailwind CSS, Three.js, Framer Motion, Recharts, Lucide Icons, react-hot-toast.
- **Authentication**: NextAuth.js with Google OAuth.
- **Database**: Direct PostgreSQL client (`pg` connection pool with dev-cache protection).
- **Alerts**: Nodemailer (SMTP) + Telegram Bot API.
- **Cron Jobs**: Vercel Cron Jobs (`vercel.json` integration).

---

## 📋 Database Schema Setup

Execute this SQL script in your PostgreSQL database (hosted on Supabase, Neon, AWS, or run locally) to initialize the schemas:

```sql
-- 1. Create Users Table
CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY, -- Google sub ID or email
  email text UNIQUE NOT NULL,
  name text,
  access_token text,
  refresh_token text,
  token_expiry timestamptz,
  telegram_chat_id text,
  created_at timestamptz DEFAULT now()
);

-- 2. Create Subscriptions Table (with Unique constraint for upsert tracking)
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

-- 3. Create Alert Logs Table
CREATE TABLE IF NOT EXISTS alert_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text REFERENCES users(id) ON DELETE CASCADE,
  sent_at timestamptz DEFAULT now(),
  services_alerted text[],
  channel text CHECK (channel in ('email','telegram'))
);
```

---

## 🔑 Environment Variables Setup

Create a `.env.local` file in the workspace root and supply the following variables:

```env
# 1. NextAuth Configurations
NEXTAUTH_SECRET=your_nextauth_secret_random_key  # Run "openssl rand -base64 32" to generate
NEXTAUTH_URL=http://localhost:3000

# 2. Google OAuth Credentials
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your_google_client_secret

# 3. PostgreSQL Connection String
# Compatible with Neon, Supabase Pooler/Direct, or Local Postgres
DATABASE_URL=postgresql://postgres:your_db_password@your_db_host:5432/postgres?sslmode=require

# 4. Nodemailer SMTP (e.g. Gmail App Password, Mailtrap, etc.)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_smtp_email_address@gmail.com
SMTP_PASS=your_smtp_app_password_key

# 5. Telegram Bot API Integration (Optional)
TELEGRAM_BOT_TOKEN=123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ

# 6. Vercel Cron Security Key (Optional - protects Cron endpoints in production)
CRON_SECRET=your_vercel_cron_secret_random_key
```

---

## 🛠 Step-by-Step Google OAuth Configuration Guide

To enable Gmail reading and persistent offline access, configure your Google Developer Console exactly as follows:

1. **Create Project**: Go to the [Google Cloud Console](https://console.cloud.google.com/), create a new project, and select it.
2. **Enable Gmail API**: Search for **"Gmail API"** in the Library and click **"Enable"**.
3. **Configure OAuth Consent Screen**:
   - Select User Type: **External**.
   - Fill in App Name, User Support Email, and Developer Contact Info.
   - Click **Save and Continue**.
4. **Define OAuth Scopes**:
   - Add these standard scopes: `.../auth/userinfo.email`, `.../auth/userinfo.profile`, `openid`.
   - Add the specific restricted Gmail scope: `https://www.googleapis.com/auth/gmail.readonly` (this allows read-only sweeps for receipt parsing).
5. **Set Publishing Status**: Set your project state to **Testing** and add your own Google email address as a **Test User** (required while the app is unverified).
6. **Create OAuth 2.0 Credentials**:
   - Go to **Credentials** -> **Create Credentials** -> **OAuth Client ID**.
   - Application Type: **Web application**.
   - Name: `SubRadar Tracker`.
   - **Authorized JavaScript origins**:
     - `http://localhost:3000` (for local development)
     - `https://your-app-domain.vercel.app` (for production)
   - **Authorized redirect URIs** (NextAuth default redirect):
     - `http://localhost:3000/api/auth/callback/google`
     - `https://your-app-domain.vercel.app/api/auth/callback/google`
   - Click **Create** to obtain your `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

---

## 💻 Local Development Setup

1. Clone or navigate to the repository directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Initialize the database schemas inside your PostgreSQL host (using the SQL scripts above or running `node scratch/setup_db.js`).
4. Set up the `.env.local` environment file as outlined.
5. Launch the local developer server:
   ```bash
   npm run dev
   ```
6. Open [http://localhost:3000](http://localhost:3000) and click **Connect Gmail** to log in and watch the scan trigger!

---

## ⚡ Deployment to Vercel (Zero Config)

SubRadar is fully optimized for continuous delivery on Vercel:

1. Push your codebase to a GitHub, GitLab, or Bitbucket repository.
2. Log into the [Vercel Dashboard](https://vercel.com/) and import the project.
3. Supply all environment variables under the **Environment Variables** panel during setup.
4. Click **Deploy**. Vercel will build the serverless API routes, page routers, and load layouts seamlessly.
5. **Cron Jobs Activation**: Since `vercel.json` is packaged in the root of the project, Vercel will automatically detect the cron configurations and instantiate two background cron entries inside the project settings:
   - `0 8 * * *` -> Daily Gmail scans for active offline users (`/api/cron/daily-scan`).
   - `0 9 * * *` -> Daily renewal forecast warnings dispatch (`/api/cron/send-alerts`).
