import { Bookmark } from 'lucide-react';

import { signInWithGoogle } from '@/app/auth/actions';
import { SignOutButton } from '@/components/bookmark/sign-out-button';
import { ModeToggle } from '@/components/toggle-theme';

type BookmarkHeaderProps = {
  displayName: string;
  isAuthenticated: boolean;
};

export function BookmarkHeader({
  displayName,
  isAuthenticated,
}: BookmarkHeaderProps) {
  return (
    <header className='bg-background/95 supports-[backdrop-filter]:bg-background/80 border-b backdrop-blur'>
      <div className='mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8'>
        {/* Logo & Branding */}
        <div className='flex min-w-0 items-center gap-3'>
          <div className='bg-primary text-primary-foreground flex h-10 w-10 shrink-0 items-center justify-center'>
            <Bookmark className='h-5 w-5' aria-hidden='true' />
          </div>
          <div className='min-w-0'>
            <h1 className='truncate text-base font-semibold text-foreground sm:text-lg'>
              Shiori
            </h1>
            <p className='text-muted-foreground truncate text-xs sm:text-sm'>
              Your bookmarks, everywhere
            </p>
          </div>
        </div>

        {/* User Section */}
        <div className='flex items-center gap-2 sm:gap-3'>
          <ModeToggle />

          {isAuthenticated ? (
            <div className='flex items-center gap-2 sm:gap-3'>
              <div className='bg-secondary text-secondary-foreground flex items-center gap-2 px-2.5 py-1.5'>
                <div className='bg-primary text-primary-foreground flex h-6 w-6 items-center justify-center text-xs font-medium'>
                  {displayName.slice(0, 1).toUpperCase()}
                </div>
                <span className='hidden max-w-44 truncate text-xs sm:block'>
                  {displayName}
                </span>
              </div>
              <div className='shrink-0'>
                <SignOutButton />
              </div>
            </div>
          ) : (
            <form action={signInWithGoogle}>
              <button
                type='submit'
                className='bg-primary text-primary-foreground inline-flex h-9 items-center gap-2 border border-transparent px-3 text-xs font-medium transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
              >
                <svg
                  className='h-3.5 w-3.5'
                  viewBox='0 0 24 24'
                  fill='currentColor'
                  aria-hidden='true'
                >
                  <path d='M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z' />
                  <path d='M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z' />
                  <path d='M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z' />
                  <path d='M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z' />
                </svg>
                Sign in with Google
              </button>
            </form>
          )}
        </div>
      </div>

      {!isAuthenticated && (
        <div className='border-t'>
          <p className='text-muted-foreground mx-auto w-full max-w-6xl px-4 py-2.5 text-xs sm:px-6 lg:px-8'>
            Bookmarks save locally. Sign in with Google to sync across devices.
          </p>
        </div>
      )}
    </header>
  );
}
