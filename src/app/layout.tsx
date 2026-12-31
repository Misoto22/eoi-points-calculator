import React from 'react';
import '../styles/globals.css';
import { Host_Grotesk, Inter } from 'next/font/google';
import { ThemeProvider } from '../components/ThemeProvider';
import SwRegister from '../components/SwRegister';
import { AUTHOR, SITE_NAME, SITE_URL } from '../lib/seo';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

// Headlines and scores only
const hostGrotesk = Host_Grotesk({
  subsets: ['latin'],
  weight: '500',
  variable: '--font-host-grotesk',
  display: 'swap',
});

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F5F5' },
    { media: '(prefers-color-scheme: dark)', color: '#060607' },
  ],
  // Standalone iOS draws the page behind the status bar; cover + explicit
  // safe-area padding (nav bar, floating elements) keeps that zone ours.
  viewportFit: 'cover' as const,
};

export const metadata = {
  // Title, description, canonical, Open Graph and Twitter tags are per language:
  // see buildPageMetadata in src/lib/seo.ts.
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-32x32.png', sizes: '32x32' },
      { url: '/favicon-16x16.png', sizes: '16x16' },
    ],
    shortcut: '/favicon.ico',
    // Served by the src/app/apple-icon.png file convention; linked explicitly
    // because a manual `icons` block suppresses Next's automatic injection.
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  // iOS ignores most of the manifest — these emit the apple-mobile-web-app-*
  // meta tags standalone mode needs on Safari.
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'EOI Points',
  },
  other: {
    // Next emits the modern mobile-web-app-capable; keep the legacy apple tag
    // for iOS < 17.4 standalone detection.
    'apple-mobile-web-app-capable': 'yes',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html data-look="capsule" lang="en" suppressHydrationWarning className={`${inter.variable} ${hostGrotesk.variable}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const storedTheme = localStorage.getItem('theme');
                const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                const theme = storedTheme || 'system';
                const root = document.documentElement;
                root.classList.remove('light', 'dark');
                root.classList.add(theme === 'system' ? systemTheme : theme);
                if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) {
                  root.classList.add('standalone');
                }
              } catch (e) {}
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'WebApplication',
              name: SITE_NAME,
              description: 'Calculate your Expression of Interest points for Australian skilled migration visas (189, 190, 491) under the current points test and the one that applies from 1 July 2027',
              url: SITE_URL,
              author: { '@type': 'Person', ...AUTHOR },
              applicationCategory: 'UtilitiesApplication',
              operatingSystem: 'Any',
              offers: {
                '@type': 'Offer',
                price: '0',
                priceCurrency: 'AUD',
              },
              inLanguage: ['en', 'zh-Hans'],
            }),
          }}
        />
      </head>
      <body>
        <ThemeProvider
          defaultTheme="system"
          enableSystem
          attribute="class"
        >
          {children}
        </ThemeProvider>
        <SwRegister />
      </body>
    </html>
  );
}
