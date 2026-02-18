import type { Metadata } from 'next';

import { BookmarkHeader } from '@/components/bookmark/header';
import { BookmarkApp } from '@/components/bookmark-app';
import type { BookmarkItem } from '@/components/bookmark/types';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = {
  title: 'Shiori — Your bookmarks, everywhere',
  description:
    'Save links instantly. Sign in with Google to sync across every device.',
};

type HomePageProps = {
  searchParams: Promise<{
    error?: string | string[];
  }>;
};

type BookmarkRow = {
  id: string;
  title: string;
  url: string;
  created_at: string;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const query = await searchParams;
  const error = query.error;
  const errorMessage = Array.isArray(error) ? error[0] : error;

  const { data } = user
    ? await supabase
        .from('bookmarks')
        .select('id,title,url,created_at')
        .order('created_at', { ascending: false })
    : { data: [] as BookmarkRow[] };

  const initialBookmarks: BookmarkItem[] = (data ?? []).map((bookmark) => ({
    id: bookmark.id,
    title: bookmark.title,
    url: bookmark.url,
    createdAt: bookmark.created_at,
  }));

  const displayName =
    user?.user_metadata?.full_name ??
    user?.user_metadata?.name ??
    user?.email ??
    'Guest';

  return (
    <div className='bg-background min-h-screen'>
      <BookmarkHeader
        displayName={displayName}
        isAuthenticated={Boolean(user)}
      />

      <main className='mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8'>
        {errorMessage ? (
          <div className='text-destructive mb-4 flex items-center gap-2 border border-destructive/30 bg-destructive/5 px-4 py-3 text-xs'>
            <svg
              className='h-4 w-4 shrink-0'
              fill='none'
              viewBox='0 0 24 24'
              stroke='currentColor'
              aria-hidden='true'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
                d='M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
              />
            </svg>
            {errorMessage}
          </div>
        ) : null}

        <BookmarkApp
          key={user?.id ?? 'guest'}
          initialBookmarks={initialBookmarks}
          isAuthenticated={Boolean(user)}
          userId={user?.id ?? null}
        />
      </main>
    </div>
  );
}
