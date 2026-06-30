# c2r MUSIC Admin HUB

Production-ready Next.js foundation for C2R Music artist, release, rights, distribution, royalty, and team operations.

## What Works

- Supabase email/password authentication with cookie-based SSR sessions
- Pending account approval and admin invitations
- Role-aware navigation for owner, admin, artist, manager, rights, distribution, and finance users
- Artist assignments enforced with Postgres Row Level Security
- Release submissions with UPC, ISRC, writers, producers, splits, artwork, and forecasts
- Private Supabase Storage cover-art uploads and signed image URLs
- Rights-clearance and distribution-status workflows
- Manager release submissions automatically create MRLA clearance tasks
- Internal direct messages between approved team members
- Owner/admin course creator with a built-in C2R training assistant
- Interactive royalty calculator with saved estimates
- Admin team roster, roles, invitations, approvals, and suspensions
- All original Command, C2R Culture, C2R Network, and department hubs with role-based task queues
- A dedicated monthly availability and operations calendar for every artist
- Per-artist contract vaults and protected contact information tabs
- Responsive light/dark C2R interface
- Vercel production build and `app.c2rmusic.com` metadata

## Local Preview

Without environment variables the application opens in a safe preview mode with sample records.

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

## Connect Supabase

1. Create a Supabase project.
2. Open the Supabase SQL Editor and run both files in `supabase/migrations` in filename order.
3. Copy `.env.example` to `.env.local` and add the project URL, publishable key, and secret key.
4. Set `NEXT_PUBLIC_APP_URL=http://localhost:3000` locally.
5. Create the first user in Supabase Auth.
6. Promote that user with:

```sql
update public.profiles
set role = 'owner', approved = true
where email = 'OWNER_EMAIL_HERE';
```

The secret key is used only by server actions that invite and approve team members. Never expose it through a `NEXT_PUBLIC_` variable.

## Deploy to Vercel

1. Push this directory to a Git repository.
2. Import the repository into Vercel. If this is part of a larger repository, set the project Root Directory to `outputs/c2r-music-app`.
3. Add the three Supabase variables from `.env.example` to Production, Preview, and Development as appropriate.
4. Set `NEXT_PUBLIC_APP_URL=https://app.c2rmusic.com` for Production.
5. Deploy and confirm the generated `vercel.app` URL works.
6. Add `app.c2rmusic.com` in Vercel Project Settings > Domains and apply the DNS record Vercel shows.
7. In Supabase Authentication > URL Configuration, set the Site URL to `https://app.c2rmusic.com` and add `https://app.c2rmusic.com/auth/callback` to Redirect URLs.

## Production Checklist

- Confirm email delivery and customize Supabase Auth email templates.
- Create the first owner and verify admin invitations.
- Assign every non-admin team member to the correct artist.
- Test artist isolation with two separate accounts.
- Confirm cover art remains private and is served only by signed URLs.
- Enable Supabase backups and organization MFA.
- Review streaming rate assumptions with C2R finance; estimates are not royalty statements.
- Add legal privacy, terms, data retention, and incident-response policies before broad rollout.

## Commands

```bash
pnpm typecheck
pnpm build
pnpm start
```
