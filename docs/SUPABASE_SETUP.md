# Connecting Mansoorah to Supabase (real accounts + admin)

Until these steps are done the site runs in **demo mode** (data stays in each visitor's browser).
Everything here is on Supabase's **free plan** — no card needed.

## 1. Create the project (≈ 3 min)
1. Go to https://supabase.com → **Start your project** → sign in with GitHub.
2. **New project** → name `mansoorah`, choose a strong database password (keep it to yourself), region closest to Oman (e.g. *Middle East* or *Central EU*), plan **Free** → **Create**.

## 2. Create the tables (≈ 1 min)
1. In the project: **SQL Editor** → **New query**.
2. Paste the whole content of [`supabase/schema.sql`](../supabase/schema.sql) → **Run**. You should see “Success. No rows returned”.

This creates `profiles`, `bookings`, `requests`, `catalog` (prices) and `site_content` (admin edits) with row-level security:
customers only see their own bookings; only the admin sees everything.
**`saeedsami466@gmail.com` and `saeedsami559@gmail.com` automatically become admin** when it signs up on the site.

## 3. Auth settings (≈ 1 min)
**Authentication → URL Configuration**
- **Site URL:** `https://saeedsami559-prog.github.io/mansoorah/`
- **Redirect URLs → Add URL:** `https://saeedsami559-prog.github.io/mansoorah/**`

**Authentication → Sign In / Providers → Email**
- Recommended while you start: turn **Confirm email** *off*. Supabase's built-in e-mail sender is limited to a few e-mails per hour; with confirmation on, new users may wait for the e-mail. Turn it back on once you connect your own SMTP (Authentication → Emails → SMTP settings).

## 4. Send the two public values
**Project Settings → API** (or **Data API**):
- **Project URL** – looks like `https://abcdxyz.supabase.co`
- **anon public** key – a long text starting with `eyJ…`

Both are **public by design** (they are visible in every visitor's browser; the security comes from the rules in step 2).
⚠️ **Never** share the `service_role` key or the database password.

They go into `.env.production` in the repo:
```
VITE_SUPABASE_URL=https://abcdxyz.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```
Push → GitHub Actions rebuilds the site with real accounts.

## 5. Create the admin account
Open the live site → **Log in → Sign up** with `saeedsami559@gmail.com` and a password **you** choose → a **Admin** button appears in the header → `/admin`.
The password is never stored in the code or visible to anyone, including the developers.

To make another e-mail admin later, run in the SQL Editor:
```sql
update public.profiles set role = 'admin' where email = 'someone@example.com';
```

## 6. What the admin can do
- **Bookings:** every booking with the customer's name, WhatsApp and address; move it through the stages *Requested → Confirmed → On the way → Completed* (the customer sees the tracker in My Bookings), cancel or reopen it.
- **Accounts** and **Requests** (technician applications, partner requests, contact messages with their reference number).
- **Site editor:** change a service's **price** (applied everywhere, and the database refuses any booking whose total doesn't match), its name and short description in English and Arabic, hide a service, pause a technician who is on leave, edit technician bios, and switch on an **announcement bar** (e.g. an offer).

## 7. The online AI and voice for Mansoor (automatic deploy)
1. Create a personal access token: supabase.com/dashboard/account/tokens → **Generate new token**.
2. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**: name `SUPABASE_ACCESS_TOKEN`, value = the token.
3. GitHub → **Actions → Supabase functions → Run workflow**. It copies the `GEMINI_API_KEY` secret into Supabase secrets and deploys `ask` and `tts`.

## 7b. Manual alternative: the online AI for the Mansoorah Assistant
The chat already answers from the site's own data with no setup. To let it answer free-form questions with AI:
1. Get a free **Gemini API key** (Google AI Studio) – or an Anthropic API key if you prefer Claude.
2. Install the Supabase CLI, then from the repo folder:
```
supabase login
supabase link --project-ref <your-project-ref>
supabase secrets set GEMINI_API_KEY=<your key>
supabase functions deploy ask --no-verify-jwt
```
The key stays in Supabase secrets – never in the website code. The function only answers from the facts in `supabase/functions/ask/facts.json` (generated from the site data on every build) and the site validates every button it suggests. If the AI is busy or not set up, the chat falls back to its built-in answers automatically.

> If you already ran `schema.sql` before December 2026, run it again – it is safe to re-run and adds the new tables and checks.
