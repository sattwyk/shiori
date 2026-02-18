import { motion } from 'motion/react';
import { AlertCircle, RefreshCw, X } from 'lucide-react';

import { collapseReveal } from '@/lib/motion';

type BookmarkErrorBannerProps = {
  message: string;
  onDismiss: () => void;
  onRetry?: () => void;
};

export function BookmarkErrorBanner({
  message,
  onDismiss,
  onRetry,
}: BookmarkErrorBannerProps) {
  return (
    <motion.div
      variants={collapseReveal}
      initial='hidden'
      animate='visible'
      exit='exit'
      className='border-destructive/30 bg-destructive/5 flex items-center gap-3 border px-4 py-2'
      role='alert'
      aria-live='polite'
    >
      <AlertCircle
        className='h-5 w-5 shrink-0 text-destructive'
        aria-hidden='true'
      />
      <span className='text-destructive flex-1 text-xs'>{message}</span>
      <div className='flex items-center gap-1'>
        {onRetry && (
          <button
            type='button'
            onClick={onRetry}
            className='text-destructive hover:bg-destructive/10 flex h-7 items-center gap-1.5 border border-transparent px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
          >
            <RefreshCw className='h-3.5 w-3.5' aria-hidden='true' />
            Retry
          </button>
        )}
        <button
          type='button'
          onClick={onDismiss}
          className='text-destructive hover:bg-destructive/10 flex h-7 w-7 items-center justify-center border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
          aria-label='Dismiss error'
        >
          <X className='h-4 w-4' aria-hidden='true' />
        </button>
      </div>
    </motion.div>
  );
}
