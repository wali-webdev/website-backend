# WaliWebDev

A responsive web-development studio website with Vercel serverless API routes and Supabase database integration.

## Vercel environment variables

- `SUPABASE_URL`: Supabase project URL
- `SUPABASE_ANON_KEY`: Supabase publishable/anon key
- `SUPABASE_SERVICE_ROLE_KEY`: Supabase service-role secret (server-side only; never expose in browser)
- `ADMIN_EMAIL`: exact email address of the administrator's Supabase Auth account

## Admin setup

Create the administrator account in Supabase Authentication, then set the same email in `ADMIN_EMAIL` in Vercel. Open `/admin.html` to sign in. The server checks the signed-in Supabase user and matches the email against `ADMIN_EMAIL` before allowing admin API access.

## Database

Uses only the four isolated `wwd_*` tables in the existing Supabase project. It does not use or modify the Glow & Bloom tables.
