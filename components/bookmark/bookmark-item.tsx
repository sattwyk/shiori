import { motion } from 'motion/react';
import { ExternalLink, Globe, Trash2 } from 'lucide-react';

import type { BookmarkItem as BookmarkItemType } from '@/components/bookmark/types';
import { hoverLift, tapScale } from '@/lib/motion';

type BookmarkItemProps = {
  bookmark: BookmarkItemType;
  isBusy: boolean;
  onDeleteAction: (id: string) => void;
};

function getFaviconUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${parsed.hostname}&sz=32`;
  } catch {
    return '';
  }
}

function formatUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace('www.', '');
  } catch {
    return url;
  }
}

export function BookmarkItem({
  bookmark,
  isBusy,
  onDeleteAction,
}: BookmarkItemProps) {
  const faviconUrl = getFaviconUrl(bookmark.url);

  return (
    <motion.article
      whileHover={hoverLift}
      whileTap={tapScale}
      className='ring-foreground/10 bg-card text-card-foreground group flex items-center gap-3 ring-1 p-3 transition-colors hover:bg-muted/30'
    >
      {/* Favicon */}
      <div className='bg-secondary flex h-9 w-9 shrink-0 items-center justify-center'>
        {faviconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={faviconUrl}
            alt=''
            width={20}
            height={20}
            className='h-5 w-5'
            onError={(e) => {
              e.currentTarget.style.display = 'none';
              e.currentTarget.nextElementSibling?.classList.remove('hidden');
            }}
          />
        ) : null}
        <Globe
          className={`h-5 w-5 text-muted-foreground ${faviconUrl ? 'hidden' : ''}`}
          aria-hidden='true'
        />
      </div>
      {/* Content */}
      <div className='min-w-0 flex-1'>
        <h3 className='truncate text-xs font-medium text-foreground'>
          {bookmark.title}
        </h3>
        <a
          href={bookmark.url}
          target='_blank'
          rel='noreferrer'
          className='text-muted-foreground hover:text-foreground group/link mt-0.5 inline-flex max-w-full items-center gap-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
        >
          <span className='truncate'>{formatUrl(bookmark.url)}</span>
          <ExternalLink
            className='h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover/link:opacity-100'
            aria-hidden='true'
          />
        </a>
      </div>
      {/* Delete Button */}
      <motion.button
        type='button'
        disabled={isBusy}
        onClick={() => onDeleteAction(bookmark.id)}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        transition={{ duration: 0.15 }}
        className='text-muted-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:ring-ring flex h-8 w-8 shrink-0 items-center justify-center border border-transparent opacity-0 transition-[opacity,background-color,color] group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-1 disabled:cursor-not-allowed disabled:opacity-40'
        aria-label='Delete bookmark'
      >
        <Trash2 className='h-4 w-4' aria-hidden='true' />
      </motion.button>
    </motion.article>
  );
}
