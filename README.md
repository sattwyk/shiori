This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Supabase Database Setup

Database schema and policies are managed in Supabase SQL editor/migrations.

Required table:

- `public.bookmarks` with `id`, `user_id`, `title`, `url`, and `created_at`

Required RLS policies:

- `SELECT`: `user_id = auth.uid()`
- `INSERT`: `user_id = auth.uid()`
- `DELETE`: `user_id = auth.uid()`

Required realtime settings:

- Add table to publication:
  - `alter publication supabase_realtime add table public.bookmarks;`
- Set replica identity:
  - `alter table public.bookmarks replica identity full;`

## Supabase Auth (Google OAuth)

Implemented routes:

- `app/page.tsx` (single-page auth + bookmark UI)
- `components/bookmark-app.tsx` (XState state machine for bookmark flows)
- `proxy.ts` (session refresh)
- `app/auth/callback/route.ts` (OAuth code exchange)
- `app/auth/actions.ts` (server actions for sign in/sign out)
- `app/api/bookmarks/route.ts` (add bookmark, server validation)
- `app/api/bookmarks/[id]/route.ts` (delete bookmark, server validation)
- `app/api/bookmarks/sync/route.ts` (sync guest local bookmarks after login)
- `lib/validation/bookmark.ts` (shared Zod schema used client + server)
- `components/bookmark-app.tsx` realtime channel (`INSERT` / `DELETE`) with snapshot reconciliation

Homepage behavior:

- Everyone sees the main bookmark form/list at `/`.
- Unauthenticated users can add/delete bookmarks in browser localStorage.
- A Google sign-up button appears in the top-right header.
- After authentication, guest local bookmarks automatically sync to the user account.
- Authenticated users see profile info, server-backed bookmarks, and sign-out.
- Authenticated tabs receive realtime bookmark inserts/deletes without refresh.

Required env vars:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

Supabase Dashboard configuration:

- Authentication Providers:
  - Enable Google provider.
- URL Configuration:
  - Site URL:
    - Local: `http://localhost:3000`
    - Production: your Vercel URL
  - Redirect URLs:
    - `http://localhost:3000/auth/callback`
    - `https://<your-production-domain>/auth/callback`

Google Cloud OAuth configuration:

- Authorized JavaScript origins:
  - `http://localhost:3000`
  - `https://<your-production-domain>`
- Authorized redirect URIs:
  - `https://<project-ref>.supabase.co/auth/v1/callback`

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
