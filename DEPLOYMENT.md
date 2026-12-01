# Deployment & Production Readiness Guide

This document describes the supported build, runtime, Supabase configuration, and Edge Function setup for **Marketing Studio AI** (React + Vite + TypeScript + Express + Supabase).

---

## 1. Environment Variables & Secret Hygiene

Configure environment variables on your hosting platform or local `.env` file (never commit `.env` or any secret values to Git). `.env.example` intentionally contains empty placeholders only:

| Variable | Scope | Required | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Server-only (`server.ts`) | For live `/api/chat` & AI Studio | Gemini API key used exclusively by the backend Express proxy. **Never** prefix with `VITE_`. |
| `APP_URL` | Server-only / Optional | Recommended in production | Public origin URL of the deployed application. |
| `SUPABASE_URL` | Server-only (optional override) | Optional | Supabase project URL used by `/api/chat` token verification (falls back to `VITE_SUPABASE_URL`). |
| `SUPABASE_ANON_KEY` | Server-only (optional override) | Optional | Supabase anon key used by `/api/chat` token verification (falls back to `VITE_SUPABASE_ANON_KEY`). |
| `VITE_SUPABASE_URL` | Browser bundle (`vite build`) | Required for Live Mode | Supabase project URL (`https://<project-ref>.supabase.co`). |
| `VITE_SUPABASE_ANON_KEY` | Browser bundle (`vite build`) | Required for Live Mode | Supabase public **anon** key only. Never place `service_role` or `sb_secret_*` keys here. |

### Demo Mode vs. Live Mode
- **Demo Mode:** Active **only** in explicit development builds (`npm run dev` / `import.meta.env.DEV`) when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are intentionally unconfigured. Production builds and `npm start` (`NODE_ENV=production`) never fall back to Demo Mode and refuse to start if required credentials are missing or misassigned.
- **Live Mode:** Active whenever Supabase is configured in the build environment. Unauthenticated users are routed to `/signin`, auth/data failures display explicit errors and retry actions, and Demo Mode fixtures are never rendered as workspace data.

### Credential Rotation Notice
- A prior version of `.env.example` in this project contained an actual Supabase secret key (`sb_secret_...`) mistakenly assigned to `GEMINI_API_KEY`, along with a Supabase project URL and anon JWT.
- `.env.example` has been sanitized to empty placeholders, and no secrets remain in tracked workspace files.
- Because no `.git` history exists inside this container runtime, verify your upstream repository history; if those earlier values were ever committed to any Git branch or CI log, **rotate the exposed Supabase secret key (`sb_secret_...`) immediately** in the Supabase Dashboard (and replace any legacy keys).

---

## 2. Supported Development, Build & Production Start Commands

- **Development (Express API + Vite middleware on port `3000`):**
  ```bash
  npm run dev
  ```
- **Production Build (builds Vite client into `dist/` and bundles `server.ts` into `dist/server.js`):**
  ```bash
  npm run build
  ```
- **Production Start (serves `/api/*`, static assets from `dist/`, and SPA fallback on `PORT` defaulting to `3000`):**
  ```bash
  npm start
  ```
- **Typecheck & Unit Tests:**
  ```bash
  npm run lint
  npm test
  ```

### Health Check
- `GET /api/health` returns `{ "ok": true, "mode": "production" | "development" }`.
- Unknown `/api/*` paths return JSON `404` (`{ "error": "API route not found." }`).

---

## 3. Supabase Database Migrations

Apply migrations in strict chronological order (`supabase db push` or Supabase CLI migration runner):

1. `20261109000000_init_schema.sql` — Core workspaces & profiles schema
2. `20261128000000_content_assets.sql` — Content library schema & RLS
3. `20261128010000_campaigns.sql` — Campaigns schema & RLS
4. `20261128020000_calendar_events.sql` — Calendar events schema & cross-workspace link validation
5. `20261128030000_team_workspace.sql` — `workspace_members`, `workspace_invitations`, member & invitation RPCs
6. `20261128040000_notifications.sql` — Workspace-scoped notifications, triggers & Realtime publication
7. `20261128050000_auth_onboarding_integrity.sql` — Auth signup profile sync trigger & `complete_workspace_onboarding` RPC
8. `20261128060000_unified_rls_hardening.sql` — Authoritative `workspace_members (status = 'Active')` helpers & unified RLS policies
9. `20261128070000_notification_reliability.sql` — Post-invite signup notification trigger & backfill, microsecond dedupe keys, workspace-scoped `dedupe_key` unique index, server-side `read_at` enforcement, and `mark_workspace_notifications_read` RPC

---

## 4. Required Supabase Dashboard Configuration

Before going live against a hosted Supabase project, verify the following settings in the Supabase Dashboard:

1. **Authentication → URL Configuration:**
   - **Site URL:** Set to your production HTTPS origin (e.g., `https://app.yourdomain.com`).
   - **Redirect URLs:** Add `/reset-password` and `/verify-email` callback URLs for your production origin (e.g., `https://app.yourdomain.com/reset-password`, `https://app.yourdomain.com/verify-email`).
2. **Authentication → Providers / Email:**
   - Enable Email provider and email confirmations as required by your onboarding flow.
3. **Database → Extensions & Realtime:**
   - Ensure `pgcrypto` (schema `extensions`) is enabled (used for invitation token generation/hashing).
   - Confirm `public.notifications` is present in the `supabase_realtime` publication so notification updates stream to authenticated recipients.

---

## 5. Edge Function Deployment (`send-workspace-invite`)

Deploy the workspace invitation email Edge Function with Supabase CLI:

```bash
supabase functions deploy send-workspace-invite
```

Configure the following secrets in Supabase (`supabase secrets set ...`):

| Secret | Required | Description |
| --- | --- | --- |
| `RESEND_API_KEY` | Yes (for email delivery) | Resend API key used server-side by the Edge Function. |
| `INVITE_FROM_EMAIL` | Yes (for email delivery) | Verified sender identity (e.g., `Marketing Studio AI <noreply@yourdomain.com>`). |
| `APP_BASE_URL` | Recommended | Public HTTPS URL of your app. Email links direct recipients cleanly to `/team` **without** embedding raw invitation tokens in the URL. |
| `ALLOWED_ORIGINS` | Optional | Comma-separated allowlist of origins permitted for browser CORS requests (defaults safely to `APP_BASE_URL` origin when set). |
| `SUPABASE_URL` | Auto-provided in Supabase | Supabase project URL. |
| `SUPABASE_ANON_KEY` | Auto-provided in Supabase | Supabase anon key for JWT verification (`getUser()` + `get_workspace_role`). |

> Note: Supabase Edge Functions (`Deno`) cannot be executed by Node locally without Deno installed; verify `send-workspace-invite` end-to-end after deploying to your Supabase project with a valid Resend sender domain.

---

## 6. Netlify Deployment

A repository-level `netlify.toml` configures Netlify builds with:
- **Build command:** `npm run build:client`
- **Publish directory:** `dist`
- **SPA redirect:** `/* -> /index.html` (`200`) so direct visits to `/signin`, `/signup`, `/verify-email`, and `/reset-password` resolve cleanly.

### Required Netlify Environment Variable Settings
1. In **Site configuration → Environment variables**, set:
   - `VITE_SUPABASE_URL` = your Supabase project URL (`https://<project-ref>.supabase.co`, without surrounding quotes)
   - `VITE_SUPABASE_ANON_KEY` = your Supabase public `anon` JWT or `sb_publishable_...` key (never `sb_secret_*` or `service_role`, without surrounding quotes)
2. Ensure both variables have **Builds** scope enabled for your target deploy context (**Production**, **Deploy Previews**, or **Branch deploys**). Vite statically inlines `VITE_*` values during `vite build`; variables restricted only to Runtime/Functions are unavailable during client bundling.
3. Trigger **Trigger deploy → Clear cache and deploy site** after updating environment variables so Netlify does not reuse cached build outputs.
4. In Supabase Dashboard (**Authentication → URL Configuration**), add your Netlify origin (`https://<site>.netlify.app` or custom domain) to **Site URL** and **Redirect URLs** (`/verify-email`, `/reset-password`).
5. Because Netlify static hosting serves `dist/` only, host `server.ts` separately (or route `/api/*` in `netlify.toml`) if using live `/api/chat`.

