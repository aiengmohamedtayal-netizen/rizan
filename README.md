# ريزان — Rizan Luxury Arabic Perfume Store

**ريزان (لكل عطر قصة)** — متجر عطور عربية معاصر بتصميم RTL كامل باللغة العربية، متكامل مع قاعدة بيانات **Supabase**، ولوحة تحكم شاملة لإدارة المتجر والمنتجات والطلبات، ومساعد عطور ذكي عبر **Cloudflare Pages Functions**.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Radix UI / shadcn primitives, Framer Motion, Lucide Icons, Wouter, Sonner
- **Backend & Database:** Supabase (PostgreSQL, Row-Level Security, Atomic `place_order` RPC, Stock Restoration Trigger, Supabase Auth, Supabase Storage `store-assets` bucket)
- **Serverless AI Proxy:** Cloudflare Pages Function (`functions/api/chat.ts`) compatible with OpenAI/Qwen endpoints (`SovereignEG/Qwen3.8-27B-FP8`)
- **PDF Invoices & Analytics:** Printable A4 Arabic PDF invoices, Spring Odometer KPIs, interactive revenue area charts, and CSV order export

---

## Project Structure

- `src/pages/` — Storefront pages (`HomePage`, `ShopPage`, `ProductDetailsPage`, `CheckoutPage`, `TrackOrderPage`, `PerfumeQuizPage`, `WishlistPage`)
- `src/pages/admin/` — Lazy-loaded Admin Control Panel (`/admin/*`) protected by Supabase Auth (`admin_users`)
- `src/services/` — `storeRepository.ts`, `supabaseDb.ts`, `chatbotService.ts`
- `functions/api/chat.ts` — Cloudflare Pages Function AI proxy reading server-side `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL`
- `supabase/schema.sql` — Complete PostgreSQL schema, RLS policies, RPCs, triggers, and Storage bucket setup

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local`):
   ```bash
   cp .env.example .env.local
   ```
   Required variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `AI_API_KEY` *(server-only)*
   - `AI_BASE_URL` *(server-only)*
   - `AI_MODEL` *(server-only)*

3. **Apply Supabase database schema:**
   Run `supabase/schema.sql` in your Supabase SQL Editor, then add your admin account's `user_id` and `email` to `public.admin_users`.

4. **Run development server:**
   ```bash
   npm run dev
   ```

5. **Typecheck & Production Build:**
   ```bash
   npx tsc --noEmit && npm run build
   ```

---

## Cloudflare Pages Deployment

- **Live URL:** `https://rizan-perfumes.pages.dev`
- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Functions directory:** `functions/` (automatically serves `/api/chat`)
- **SPA Routing:** `public/_redirects` (`/* /index.html 200`)

Configure the following environment variables in Cloudflare Pages (Production & Preview):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `AI_API_KEY` *(Secret — server-only)*
- `AI_BASE_URL` *(server-only)*
- `AI_MODEL` *(server-only)*
