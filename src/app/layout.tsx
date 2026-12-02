import { LanguageProvider } from '@/components/providers/LanguageProvider';
import { PwaClient } from '@/components/features/PwaClient';
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { Navbar } from '@/components/ui/Navbar';
import { Footer } from '@/components/ui/Footer';
import { NextAuthProvider } from '@/components/providers/NextAuthProvider';
import { CompareBar } from '@/components/features/CompareBar';
import { HomeAiDrawer } from '@/components/home/HomeAiDrawer';
import { Toaster } from 'react-hot-toast';

// Self-hosted variable Latin subsets avoid Google Fonts build-time fetch/parser failures in CI (Next 14).
const inter = localFont({
  src: './fonts/inter-latin.woff2',
  variable: '--font-inter',
  weight: '100 900',
  display: 'swap',
});

const fraunces = localFont({
  src: './fonts/fraunces-latin.woff2',
  variable: '--font-fraunces',
  weight: '100 900',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://careers.vtuadda.com'),
  title: 'EduSelect — Find Your Best Engineering College & Career Path in India',
  description:
    'Explore 450+ top engineering colleges across 28 Indian states. Discover career pathways, compare institutions, predict cutoffs, and plan your engineering future.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="font-sans antialiased min-h-screen flex flex-col bg-white text-[#0F172A]">
        <NextAuthProvider><LanguageProvider><PwaClient />
          <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
          <Navbar />
          <main className="flex-1 w-full">{children}</main>
          <CompareBar />
          <HomeAiDrawer />
          <Footer />
        </LanguageProvider></NextAuthProvider>
      </body>
    </html>
  );
}
