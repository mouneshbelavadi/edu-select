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
  title: 'EduSelect — College Discovery, Pathways & Exam Guidance for India',
  description:
    'Explore 26,900+ institutions across 10 categories and 28 Indian states. Compare colleges, plan career pathways, review exams, and verify official admission sources.',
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
