'use client';

import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Sparkles } from 'lucide-react';

import { BookmarkItem } from '@/components/bookmark/bookmark-item';
import type { BookmarkItem as BookmarkItemType } from '@/components/bookmark/types';
import { fadeIn, staggerContainer, staggerItem } from '@/lib/motion';

type BookmarkListProps = {
  bookmarks: BookmarkItemType[];
  isBusy: boolean;
  onDeleteAction: (id: string) => void;
};

export function BookmarkList({
  bookmarks,
  isBusy,
  onDeleteAction,
}: BookmarkListProps) {
  return (
    <section>
      {/* Section Header */}
      <div className='mb-3 flex items-center justify-between'>
        <div className='flex items-center gap-2'>
          <h2 className='text-xs font-medium text-foreground'>Saved</h2>
          <span className='bg-secondary text-secondary-foreground inline-flex h-5 min-w-5 items-center justify-center px-1.5 text-xs'>
            {bookmarks.length}
          </span>
        </div>
      </div>

      {/* Bookmarks Grid */}
      <AnimatePresence mode='popLayout'>
        {bookmarks.length === 0 ? (
          <motion.div
            key='empty-state'
            variants={fadeIn}
            initial='hidden'
            animate='visible'
            exit='exit'
            className='ring-foreground/10 bg-card text-card-foreground flex flex-col items-center justify-center gap-1 ring-1 px-6 py-10 text-center'
          >
            <div className='bg-primary/10 mb-3 flex h-14 w-14 items-center justify-center'>
              <Bookmark className='h-8 w-8 text-primary' aria-hidden='true' />
            </div>
            <h3 className='text-sm font-medium'>No bookmarks yet</h3>
            <p className='text-muted-foreground mt-1 max-w-sm text-xs'>
              Paste a URL above and hit Enter — your first bookmark will show up
              right here.
            </p>
            <div className='text-muted-foreground mt-3 flex items-center gap-1.5 text-xs'>
              <Sparkles className='h-3.5 w-3.5' aria-hidden='true' />
              <span>Tip: Press Enter to add without clicking</span>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key='bookmark-list'
            variants={staggerContainer}
            initial='hidden'
            animate='visible'
            className='space-y-3'
          >
            <AnimatePresence initial={false}>
              {bookmarks.map((bookmark) => (
                <motion.div
                  key={bookmark.id}
                  variants={staggerItem}
                  initial='hidden'
                  animate='visible'
                  exit='exit'
                  layout
                  layoutId={bookmark.id}
                >
                  <BookmarkItem
                    bookmark={bookmark}
                    isBusy={isBusy}
                    onDeleteAction={onDeleteAction}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
