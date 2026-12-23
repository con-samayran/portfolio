import type { Metadata } from 'next';
import {
  Instrument_Serif,
  Inter,
  JetBrains_Mono,
  Oswald,
  Plus_Jakarta_Sans,
  Space_Grotesk,
  Syne,
} from 'next/font/google';
import { getPortfolioState } from '@/lib/store';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
});
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space',
  display: 'swap',
});
const syne = Syne({ subsets: ['latin'], variable: '--font-syne', display: 'swap' });
const oswald = Oswald({ subsets: ['latin'], variable: '--font-oswald', display: 'swap' });
const instrumentSerif = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-instrument-serif',
  display: 'swap',
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { settings } = await getPortfolioState();
    return {
      title: settings.seoTitle || 'Samayran — UI/UX Designer & Video Editor | samayran.in',
      description:
        settings.seoDescription ||
        'Dual-persona Master Portfolio of Samayran: UI/UX Design Systems & Mobile Apps alongside Cinematic Wedding Films & Reels.',
      metadataBase: new URL('https://samayran.in'),
      openGraph: {
        title: settings.seoTitle || 'Samayran — UI/UX Designer & Video Editor',
        description: settings.seoDescription,
        url: 'https://samayran.in',
        siteName: settings.domainLabel || 'samayran.in',
        type: 'website',
      },
    };
  } catch {
    return {
      title: 'Samayran — UI/UX Designer & Video Editor | samayran.in',
      description: 'Dual-persona portfolio of Samayran.',
    };
  }
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${plusJakarta.variable} ${spaceGrotesk.variable} ${syne.variable} ${oswald.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-black font-sans text-white antialiased">
        {children}
      </body>
    </html>
  );
}
