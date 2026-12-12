# DoubtX — Ask. Explain. Earn.

DoubtX is an educational knowledge-sharing marketplace built with **React + Vite + Tailwind CSS** and **Supabase (Auth, PostgreSQL + RLS + Atomic RPCs, Storage)**.

## Key Features
- **Dual-Role Marketplace:** Learners upload doubts (text, images, PDFs) with an Indian Rupee (₹) offer; Explainers claim open doubts atomically and submit step-by-step written or recorded video explanations. Single users can operate as **Learner**, **Explainer**, or **Both**.
- **Atomic Claiming & Controlled Release:** PostgreSQL `SECURITY DEFINER` RPCs (`claim_question`, `release_claim`) use `SELECT ... FOR UPDATE` row locks so two explainers never claim the same doubt simultaneously.
- **Simulated INR Payment Mode:** Displays Learner Offer, 15% Platform Commission, and 85% Explainer Net Earnings. Real funds are never charged until a compliant gateway and server-side webhook/signature verification are configured.
- **Ratings, Messaging, Moderation & Admin Console:** 1–5 star + clarity/usefulness reviews, direct 1:1 question threads, notifications, report/block tools, and an admin panel protected by PostgreSQL RLS & triggers.
- **Future AI Architecture Stubs:** Interfaces for AI categorization, smart explainer matching, subject detection, and explanation quality checks (`src/services/aiArchitecture.js`), clearly marked as not connected until wired to an LLM backend.

## Step-by-Step Setup

### 1. Run Locally (Interactive Demo Sandbox Mode)
When `.env` is not configured with live Supabase credentials, DoubtX automatically runs in **Interactive Demo Sandbox Mode** with browser `localStorage` persistence and clearly labeled sample data:
```bash
npm install
npm run dev
```

### 2. Connect Live Supabase (Free Tier — No Billing Card Needed)
1. Create a free project at https://supabase.com/dashboard.
2. Open **SQL Editor** in your Supabase project, paste the full contents of [`supabase/schema.sql`](./supabase/schema.sql), and click **Run**.
3. Copy `.env.example` to `.env` and fill in your **Project URL** (`VITE_SUPABASE_URL`) and **anon public key** (`VITE_SUPABASE_ANON_KEY`) from **Project Settings → API**.
4. **Granting Admin Privileges Securely:** Admin access cannot be selected during signup. Promote a registered user directly in Supabase SQL Editor:
   ```sql
   update public.profiles set is_admin = true where email = 'your-email@domain.com';
   ```

### 3. Deploy to Vercel
1. Import your GitHub repository (`tejas3569/doubtx`) at https://vercel.com/new.
2. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_PAYMENT_MODE=simulation` in Vercel Environment Variables.
3. [`vercel.json`](./vercel.json) handles SPA routing automatically.

## Testing & Build
```bash
npm test
npm run build
```
