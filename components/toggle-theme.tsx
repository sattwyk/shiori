'use client';

import { motion } from 'motion/react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function ModeToggle() {
  const { setTheme, theme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.15 }}
          />
        }
        className='relative inline-flex h-9 w-9 items-center justify-center rounded border border-border bg-background text-muted-foreground transition-[background-color,color] hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background'
      >
        <Sun
          className='h-4 w-4 scale-100 rotate-0 transition-[transform,opacity] dark:scale-0 dark:-rotate-90'
          aria-hidden='true'
        />
        <Moon
          className='absolute h-4 w-4 scale-0 rotate-90 transition-[transform,opacity] dark:scale-100 dark:rotate-0'
          aria-hidden='true'
        />
        <span className='sr-only'>Toggle theme</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='min-w-32'>
        <DropdownMenuItem
          onClick={() => setTheme('light')}
          className='flex items-center gap-2'
        >
          <Sun className='h-4 w-4' aria-hidden='true' />
          <span>Light</span>
          {theme === 'light' && (
            <span className='ml-auto h-1.5 w-1.5 rounded-full bg-primary' />
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme('dark')}
          className='flex items-center gap-2'
        >
          <Moon className='h-4 w-4' aria-hidden='true' />
          <span>Dark</span>
          {theme === 'dark' && (
            <span className='ml-auto h-1.5 w-1.5 rounded-full bg-primary' />
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme('system')}
          className='flex items-center gap-2'
        >
          <Monitor className='h-4 w-4' aria-hidden='true' />
          <span>System</span>
          {theme === 'system' && (
            <span className='ml-auto h-1.5 w-1.5 rounded-full bg-primary' />
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
