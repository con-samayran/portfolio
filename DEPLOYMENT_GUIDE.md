# Deployment & GoDaddy Domain Guide (`samayran.in`)

Follow these simple steps to take your portfolio live on **`samayran.in`** with persistent cloud storage for your videos, UI/UX screenshots, resume, and analytics.

---

## Step 1: Set Up Free Supabase Cloud Database & Storage
1. Go to [supabase.com](https://supabase.com) and sign in with GitHub or Google.
2. Click **New Project**, name it `samayran-portfolio`, set a database password, and choose the **Mumbai (ap-south-1)** region (closest for fast loading in India).
3. Once created, open **SQL Editor** on the left sidebar → **New Query**.
4. Open `supabase/schema.sql` from this project, copy everything, paste it into the SQL Editor, and click **Run**.
5. Go to **Project Settings** (gear icon) → **API** and copy these two values:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **`service_role` secret key** (click *Reveal* — keep this private!)

---

## Step 2: Deploy to Vercel
1. Push this project folder (`samayran-portfolio`) to a private or public GitHub repository.
2. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import your GitHub repo.
3. Before clicking **Deploy**, expand **Environment Variables** and add:
   - `ADMIN_USERNAME` = `Samayran`
   - `ADMIN_PASSWORD` = `@Samayran9243671135`
   - `SESSION_SECRET` = any random 32+ character string (e.g. `samayran-prod-secret-9243671135-xyz`)
   - `NEXT_PUBLIC_SUPABASE_URL` = *(your Supabase Project URL)*
   - `SUPABASE_SERVICE_ROLE_KEY` = *(your Supabase `service_role` key)*
   - `SUPABASE_STORAGE_BUCKET` = `portfolio-media`
   - `GEMINI_API_KEY` = *(your Google AI Studio Gemini API key — server-side only)*
   - `RESEND_API_KEY` = *(your Resend API key for contact form email delivery)*
   - `CONTACT_FROM_EMAIL` = *(verified Resend sender, e.g. `Samayran Portfolio <hello@samayran.in>`, or `Samayran Portfolio <onboarding@resend.dev>` for testing)*
   - `CONTACT_TO_EMAIL` = *(inbox email where contact form submissions should arrive)*
4. Click **Deploy**. Your site will be live on a `.vercel.app` URL in ~60 seconds.

---

## Step 2B: Configure Contact Form Email Delivery (Resend) & AI Theme Generator (Gemini)
1. **Resend Email Setup:**
   - Create a free account at [resend.com](https://resend.com) and generate an API key (`re_...`).
   - Add and verify your `samayran.in` domain in **Resend → Domains** (add the TXT/MX/DKIM records in GoDaddy DNS) so you can send from `hello@samayran.in` or `noreply@samayran.in`. *(For quick sandbox testing before domain verification, `onboarding@resend.dev` sends only to your Resend account email.)*
   - Add `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, and `CONTACT_TO_EMAIL` to `.env.local` and **Vercel → Project Settings → Environment Variables**, then redeploy.
2. **Gemini AI Theme Generator Setup:**
   - Generate an API key in [Google AI Studio](https://aistudio.google.com/).
   - Add `GEMINI_API_KEY` to `.env.local` and **Vercel → Project Settings → Environment Variables** (never pasted into the browser or exposed to client code).
3. **Existing Supabase Database Migration:**
   - Re-run the idempotent `alter table public.projects add column if not exists ...` statements from `supabase/schema.sql` inside **Supabase → SQL Editor** so existing projects support Before/After color comparison stills and Web/Mobile screenshot galleries without losing any existing records.

---

## Step 3: Connect Your GoDaddy Domain (`samayran.in`)
1. In your Vercel project, go to **Settings → Domains**.
2. Type `samayran.in` and click **Add** (Vercel will also ask to add `www.samayran.in` — accept that).
3. Log in to **GoDaddy** → **My Products** → next to `samayran.in`, click **DNS**.
4. Delete any conflicting old `A` record for `@` (such as GoDaddy's parked IP) and add these two records:

| Type | Name | Value | TTL |
| :--- | :--- | :--- | :--- |
| **A** | `@` | `76.76.21.21` | `600 seconds` (or Default) |
| **CNAME** | `www` | `cname.vercel-dns.com` | `600 seconds` (or Default) |

5. Save your DNS changes. Within 5–30 minutes, Vercel will automatically issue an SSL certificate (`https://samayran.in`).

---

## Step 4: Using Your Hidden Private Admin Dashboard
- **Trigger 1:** Scroll to the footer and **click the tiny dot** next to `samayran.in` **5 times rapidly**.
- **Trigger 2:** Press **`Ctrl + Shift + A`** (Windows/Linux) or **`Cmd + Shift + A`** (Mac) anywhere on the page.
- Sign in with your `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
- From inside the dashboard you can:
  - View live visits, tab switches, video plays, resume downloads, and contact inquiries.
  - Upload new videos/screenshots or paste YouTube/Vimeo/Figma links for any project.
  - Drag & drop your `.pdf`/`.doc`/`.docx` Resume or paste a Google Drive link.
  - Switch the **Default Landing Tab** between **UI/UX Design** and **Video Editing** in 1 click.
