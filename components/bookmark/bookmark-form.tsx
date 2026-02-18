import { AnimatePresence, motion } from 'motion/react';
import { Globe, Link2, Loader2, Plus, Type } from 'lucide-react';

import type { BookmarkFieldErrors } from '@/components/bookmark/types';
import { fadeIn, scaleIn, tapScale } from '@/lib/motion';

type BookmarkFormProps = {
  title: string;
  url: string;
  isBusy: boolean;
  isAuthenticated: boolean;
  pendingSyncCount: number;
  fieldErrors: BookmarkFieldErrors;
  isSyncing: boolean;
  onTitleChange: (value: string) => void;
  onUrlChange: (value: string) => void;
  onSubmit: () => void;
};

export function BookmarkForm({
  title,
  url,
  isBusy,
  isAuthenticated,
  pendingSyncCount,
  fieldErrors,
  isSyncing,
  onTitleChange,
  onUrlChange,
  onSubmit,
}: BookmarkFormProps) {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !isBusy) {
      e.preventDefault();
      onSubmit();
    }
  };

  return (
    <motion.section
      variants={fadeIn}
      initial='hidden'
      animate='visible'
      className='ring-foreground/10 bg-card text-card-foreground ring-1 p-4 sm:p-5'
    >
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-2.5'>
          <div className='bg-primary/10 text-primary flex h-8 w-8 items-center justify-center'>
            <Plus className='h-4 w-4' aria-hidden='true' />
          </div>
          <h2 className='text-sm font-medium'>Add bookmark</h2>
        </div>

        {!isAuthenticated ? (
          <span className='bg-secondary text-muted-foreground inline-flex items-center gap-1.5 px-2 py-1 text-xs'>
            <Globe className='h-3 w-3' aria-hidden='true' />
            Local only
          </span>
        ) : pendingSyncCount > 0 ? (
          <span className='bg-secondary text-secondary-foreground inline-flex items-center gap-1.5 px-2 py-1 text-xs'>
            <Loader2 className='h-3 w-3 animate-spin' aria-hidden='true' />
            {pendingSyncCount} pending
          </span>
        ) : null}
      </div>

      {/* Form */}
      <div className='mt-4 space-y-3'>
        {/* Title Input */}
        <div className='space-y-1.5'>
          <label htmlFor='bookmark-title' className='sr-only'>
            Bookmark title
          </label>
          <div className='relative'>
            <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground'>
              <Type className='h-4 w-4' aria-hidden='true' />
            </div>
            <input
              id='bookmark-title'
              required
              name='title'
              autoComplete='off'
              placeholder='e.g. React documentation…'
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              onKeyDown={handleKeyDown}
              className='w-full border border-input bg-background py-2.5 pl-10 pr-3 text-xs placeholder:text-muted-foreground/60 transition-[border-color,box-shadow] focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring'
            />
          </div>
          <AnimatePresence>
            {fieldErrors.title && (
              <motion.p
                variants={scaleIn}
                initial='hidden'
                animate='visible'
                exit='hidden'
                className='text-destructive flex items-center gap-1 pl-1 text-xs'
                role='alert'
                aria-live='polite'
              >
                <span
                  className='bg-destructive inline-block h-1 w-1'
                  aria-hidden='true'
                />
                {fieldErrors.title}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* URL Input */}
        <div className='space-y-1.5'>
          <label htmlFor='bookmark-url' className='sr-only'>
            Bookmark URL
          </label>
          <div className='relative'>
            <div className='pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground'>
              <Link2 className='h-4 w-4' aria-hidden='true' />
            </div>
            <input
              id='bookmark-url'
              required
              name='url'
              type='url'
              autoComplete='off'
              placeholder='https://…'
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
              onKeyDown={handleKeyDown}
              className='w-full border border-input bg-background py-2.5 pl-10 pr-3 text-xs placeholder:text-muted-foreground/60 transition-[border-color,box-shadow] focus:border-ring focus:outline-none focus:ring-1 focus:ring-ring'
            />
          </div>
          <AnimatePresence>
            {fieldErrors.url && (
              <motion.p
                variants={scaleIn}
                initial='hidden'
                animate='visible'
                exit='hidden'
                className='text-destructive flex items-center gap-1 pl-1 text-xs'
                role='alert'
                aria-live='polite'
              >
                <span
                  className='bg-destructive inline-block h-1 w-1'
                  aria-hidden='true'
                />
                {fieldErrors.url}
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        {/* Submit Button */}
        <motion.button
          type='button'
          disabled={isBusy}
          onClick={onSubmit}
          whileTap={tapScale}
          className='bg-primary text-primary-foreground inline-flex h-8 w-full items-center justify-center gap-2 border border-transparent px-2.5 text-xs font-medium transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
        >
          <span className='relative flex items-center justify-center gap-2'>
            {isBusy ? (
              <>
                <Loader2 className='h-4 w-4 animate-spin' aria-hidden='true' />
                {isSyncing ? 'Syncing…' : 'Adding…'}
              </>
            ) : (
              <>
                <Plus className='h-4 w-4' aria-hidden='true' />
                Add Bookmark
              </>
            )}
          </span>
        </motion.button>
      </div>
    </motion.section>
  );
}
