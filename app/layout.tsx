import type { Metadata } from 'next';
import { Inter, Geist_Mono } from 'next/font/google';
import { QueryProvider } from '@/components/query-provider';
import { ThemeProvider } from '@/components/theme-provider';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: 'Shiori — Your bookmarks, everywhere',
    template: '%s | Shiori',
  },
  description:
    'Save links instantly. Sign in with Google to sync across every device.',
  other: {
    'color-scheme': 'light dark',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='en' suppressHydrationWarning>
      <head>
        <meta
          name='theme-color'
          content='#f8f8fa'
          media='(prefers-color-scheme: light)'
        />
        <meta
          name='theme-color'
          content='#1e1e22'
          media='(prefers-color-scheme: dark)'
        />
      </head>
      <body className={`${inter.variable} ${geistMono.variable} antialiased`}>
        <ThemeProvider
          attribute='class'
          defaultTheme='system'
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>{children}</QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
