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

## Drizzle + Supabase

Drizzle is configured for Supabase Postgres in:

- `drizzle.config.ts`
- `lib/db/client.ts`
- `lib/db/schema.ts`
- `drizzle/0000_rainy_matthew_murdock.sql`

Add these variables to `.env.local`:

```bash
# Use the Supabase Shared Pooler URL for serverless/Next.js
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-<region>.pooler.supabase.com:6543/postgres

# Optional: cap local postgres-js pool size (default is 1 in this project)
DB_POOL_MAX=1
```

Database scripts (Bun):

```bash
bun run db:generate
bun run db:migrate
bun run db:push
bun run db:studio
```

The initial migration creates `bookmarks`, enables RLS, adds per-user policies, and adds the table to the `supabase_realtime` publication.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
