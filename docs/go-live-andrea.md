# Going live for Andrea's demo login

Written December 13, 2026, for branch `fix/andrea-dashboard-ready`. Andrea Gunter gets a
Publisher account on https://kingswood-business-demo.vercel.app/admin.

## What the branch changes

| # | Problem found in review | Change |
|---|---|---|
| 1 | Free Supabase project pauses after a week with no use | Optional daily `/api/keep-awake` cron (vercel.json). Off until `CRON_SECRET` is set |
| 2 | Row level security off on every public table (Supabase advisor, Oct 20 and 27) | Migration `20261213_170000_enable_rls`: RLS on for all public tables, Data API roles' privileges revoked. Payload is the table owner and is unaffected |
| 4 | Header, Footer, Site settings, Programs, Media and Redirects editable but never read by the site | Hidden from everyone but administrators, in the menu, the dashboard and their URLs. Users list hidden too; her own account stays under the account menu |
| 5 | Live preview never updated | `LivePreviewListener` sends Payload's ready message and refreshes on each save. The page follows the form a couple of seconds after typing stops |
| 6 | Draft mode stuck on with no way out | Red bar on public pages while in draft mode, with a Leave draft view link (`/api/exit-preview`) |
| 7 | Schedule publish shown with no job runner | Turned off on Pages and Programs |
| 8 | Tutorial said pictures could be chosen on a page | Copy corrected. Images and files hidden from Publishers |
| 9 | Demo enquiries page public and per-instance | Administrators only, linked only for them, copy explains it may be empty |
| 11 | Tour said "Ten short steps" | Now "A few short steps", and its selectors no longer depend on panel order |
| 12 | Outage page said there was "no database behind" the site | Now "Editing is temporarily unavailable" with a retry note |

Item 10, the password reset email, needs a setting rather than code. See step 6.

## Steps, in order

1. **Restore the database.** Supabase dashboard, project "KU Site Project", Restore. Wait
   until it shows healthy. The admin picks it up within a minute, no redeploy needed.
2. **Choose how to stop it pausing again.** Either upgrade the project to Pro, which never
   pauses, or set a `CRON_SECRET` environment variable in Vercel (Production) to any long
   random string, which switches on the daily keep-awake request. Pro is the safer choice
   for a VP-facing demo. The keep-awake job is the free option and depends on Supabase
   counting one query a day as activity.
3. **Check the Vercel variables** for Production: `CMS_CONTENT=on` and `PREVIEW_SECRET`
   (any long random string). Without `PREVIEW_SECRET` the eye icon shows the public page.
4. **Apply the migrations, then merge and deploy.** `npm run payload:migrate` with the
   production `DATABASE_URL` applies the pending October migration and the row level
   security one. Nothing in this repo runs migrations during a Vercel build, so this is a
   separate step unless the project's build command was changed in Vercel. Then rerun
   Supabase's security advisor; `rls_disabled_in_public` should be gone.
5. **Seed the four pages** if the dashboard lists them as "Not created yet":
   `npx tsx scripts/seed-institutional-pages.ts` with the production `DATABASE_URL`.
6. **Create Andrea's account.** Sign in as an administrator, open People with access,
   Create, enter her email, role Publisher, and a password you give her directly. Password
   reset emails will not reach her yet: Resend is still on its test sender, which only
   delivers to the account owner. Verify a sending domain in Resend and update
   `INQUIRY_FROM` if she should be able to reset her own password.
7. **Sign in as her once** (or with a second Publisher test account) and walk through:
   open Admissions, change a word, press the eye icon, watch the preview update, publish,
   check the public page, then press Leave draft view on the red bar.
8. **Send her** https://kingswood-business-demo.vercel.app/admin and her password. Do not
   send a per-deployment preview link; those ask for a Vercel login.
