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
      className='flex items-center gap-3 rounded-md border border-destructive/20 bg-destructive/5 px-4'
      role='alert'
      aria-live='polite'
    >
      <AlertCircle
        className='h-5 w-5 shrink-0 text-destructive'
        aria-hidden='true'
      />
      <span className='flex-1 text-sm text-destructive'>{message}</span>
      <div className='flex items-center gap-1'>
        {onRetry && (
          <button
            type='button'
            onClick={onRetry}
            className='flex h-8 items-center gap-1.5 rounded-sm px-3 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10'
          >
            <RefreshCw className='h-3.5 w-3.5' aria-hidden='true' />
            Retry
          </button>
        )}
        <button
          type='button'
          onClick={onDismiss}
          className='flex h-8 w-8 items-center justify-center rounded-sm text-destructive transition-colors hover:bg-destructive/10'
          aria-label='Dismiss error'
        >
          <X className='h-4 w-4' aria-hidden='true' />
        </button>
      </div>
    </motion.div>
  );
}
