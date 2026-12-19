import type { Metadata } from "next";
import Script from "next/script";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import "@heroui/styles/css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import MobileNav from "@/components/layout/MobileNav";
import SecurityProvider from "@/components/common/SecurityProvider";
import LogoRevealSplash from "@/components/common/LogoRevealSplash";
import HeroUIToastProvider from "@/components/common/HeroUIToastProvider";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://stremiostv.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'StremioTV — Watch Movies, TV Shows & Anime Free Online',
    template: '%s | StremioTV',
  },
  description:
    'StremioTV is a free streaming directory to watch movies, TV shows, anime, and Bollywood films online. No ads, no signup, no subscription — stream anything instantly.',
  keywords: [
    'watch movies online free',
    'free streaming site',
    'watch anime online free',
    'bollywood movies online',
    'hindi dubbed movies',
    'watch tv shows online',
    'no ads streaming',
    'free movie streaming 2025',
    'watch movies without signup',
    'StremioTV',
    'streaming aggregator',
    'netflix alternative free',
  ],
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    title: 'StremioTV — Watch Movies, TV Shows & Anime Free Online',
    description:
      'Free streaming directory for movies, TV shows, anime, and Bollywood. No ads, no signup. Stream anything instantly.',
    url: siteUrl,
    siteName: 'StremioTV',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'StremioTV — Free Movie & TV Streaming Directory',
    description:
      'Watch movies, TV shows, and anime online for free. No ads, no account. Stream anything on StremioTV.',
    site: '@stremiostv',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/logo/newlogo.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: '/logo/newlogo.png',
    shortcut: '/logo/newlogo.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'StremioTV',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${outfit.variable} ${plusJakarta.variable} dark`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#e11d48" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body className="bg-sv-bg text-sv-text min-h-dvh overflow-x-hidden antialiased font-sans" suppressHydrationWarning>
        <HeroUIToastProvider />
        <SecurityProvider>
          <Navbar />
          <main className="min-h-screen overflow-x-hidden pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:pb-0">{children}</main>
          <Footer />
          <MobileNav />
        </SecurityProvider>
        <Script
          id="register-sw"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/service-worker.js').then(
                    function(registration) {
                      console.log('SW registered:', registration.scope);
                    },
                    function(err) {
                      console.log('SW registration failed:', err);
                    }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
