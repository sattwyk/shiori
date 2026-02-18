'use client';

import { motion } from 'motion/react';
import { LogOut } from 'lucide-react';

import { signOut } from '@/app/auth/actions';
import { emitAuthSyncEvent } from '@/lib/auth/cross-tab';

export function SignOutButton() {
  return (
    <form
      action={signOut}
      onSubmit={() => {
        emitAuthSyncEvent('SIGNED_OUT');
      }}
    >
      <motion.button
        type='submit'
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        transition={{ duration: 0.15 }}
        className='text-muted-foreground hover:bg-destructive/10 hover:text-destructive inline-flex h-9 w-9 items-center justify-center border border-input bg-background transition-[background-color,color,border-color] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'
        aria-label='Sign out'
      >
        <LogOut className='h-4 w-4' aria-hidden='true' />
      </motion.button>
    </form>
  );
}
