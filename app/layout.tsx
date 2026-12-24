import type { Metadata } from 'next';
import { Geist, Geist_Mono, Newsreader } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const serif = Newsreader({ subsets: ['latin'], variable: '--f-serif', style: ['normal', 'italic'] });
const sans = Geist({ subsets: ['latin'], variable: '--f-sans' });
const mono = Geist_Mono({ subsets: ['latin'], variable: '--f-mono' });

export const metadata: Metadata = {
  title: 'Factcheckam',
  description: 'Check the factual claims in a piece of text against web sources.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
