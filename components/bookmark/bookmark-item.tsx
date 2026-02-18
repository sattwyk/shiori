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
      className='group glass-card flex items-center gap-4 rounded-md p-4 transition-shadow hover:shadow-md'
    >
      {' '}
      {/* Favicon */}
      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-secondary'>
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
        <h3 className='font-medium text-foreground truncate'>
          {bookmark.title}
        </h3>
        <a
          href={bookmark.url}
          target='_blank'
          rel='noreferrer'
          className='mt-0.5 inline-flex max-w-full items-center gap-1 rounded-sm text-sm text-muted-foreground hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group/link'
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
        className='flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-muted-foreground opacity-0 transition-[opacity,background-color,color] hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
        aria-label='Delete bookmark'
      >
        <Trash2 className='h-4 w-4' aria-hidden='true' />
      </motion.button>
    </motion.article>
  );
}
