import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import 'katex/dist/katex.min.css';
import './globals.css';
import AuthProvider from '@/components/AuthProvider';
import ThemeProvider from '@/components/ThemeProvider';
import {
  SITE_DESCRIPTION,
  SITE_DEVELOPER,
  SITE_GITHUB_PROFILE,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_REPO_URL,
  SITE_TITLE,
  SITE_URL,
  SITE_WEBSITE,
} from '@/lib/site';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafafa' },
    { media: '(prefers-color-scheme: dark)', color: '#09090b' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME} by ${SITE_DEVELOPER}`,
  },
  description: SITE_DESCRIPTION,
  keywords: SITE_KEYWORDS,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_DEVELOPER, url: SITE_WEBSITE }],
  creator: SITE_DEVELOPER,
  publisher: SITE_DEVELOPER,
  category: 'productivity',
  manifest: '/manifest.json',
  alternates: {
    canonical: '/',
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/icon-192.png',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: 'FloatingNote',
    statusBarStyle: 'default',
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
    siteName: `${SITE_NAME} — ${SITE_DEVELOPER}`,
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/preview.png',
        width: 2560,
        height: 1600,
        alt: `${SITE_NAME} Always-on-Top Online Sticky Notes Preview`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/preview.png'],
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      alternateName: ['Floating Notes', 'Foating Notes', 'Online Sticky Notes', 'Floating Sticky Notes'],
      description: SITE_DESCRIPTION,
      publisher: { '@id': `${SITE_URL}/#organization` },
      inLanguage: 'en',
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_DEVELOPER,
      url: SITE_WEBSITE,
      sameAs: [SITE_WEBSITE, SITE_GITHUB_PROFILE, SITE_REPO_URL],
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#app`,
      name: SITE_NAME,
      alternateName: ['Floating Notes', 'Foating Notes', 'Sticky Notes App', 'Online Sticky Notes'],
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: 'ProductivityApplication',
      operatingSystem: 'Windows, macOS, Linux, Android, iOS, Web Browser',
      isAccessibleForFree: true,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      creator: { '@id': `${SITE_URL}/#organization` },
      publisher: { '@id': `${SITE_URL}/#organization` },
      screenshot: `${SITE_URL}/preview.png`,
      softwareHelp: `${SITE_URL}/guide`,
      featureList: [
        'Always-on-top Document Picture-in-Picture sticky notes over any desktop app',
        'Pin and Unpin mode toggle between always-on-top PiP and standard floating windows',
        'Multi-window floating notes (2+ windows) with 0ms cross-window live sync',
        'Zero-login temporary quick notes that survive page reloads',
        'Passwordless Keyword workspaces plus Email and Google OAuth cloud sync',
        'Microsoft Edge-style named color note groups with drag-and-drop sorting',
        'Word-style H1-H6 heading selector, editable px Font Size control, drag-resize & delete images',
        'Clipboard screenshot paste, Markdown (.md) import/export, and KaTeX LaTeX math',
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE_URL}/#faq`,
      mainEntity: [
        {
          '@type': 'Question',
          name: 'What is FloatingNote?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'FloatingNote, developed by IncodeBD, is a free online sticky notes and quick notes application that lets you pin editable notes always on top across other apps.',
          },
        },
        {
          '@type': 'Question',
          name: 'How do I keep sticky notes always on top in a browser?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Click the Float button in FloatingNote on desktop Chrome or Edge to open a single-layer Document Picture-in-Picture window pinned above every app. You can toggle Pin/Unpin or open multiple floating note windows side-by-side.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I take online sticky notes without creating an account?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Start writing immediately without logging in—guest notes persist across page reloads via localStorage and silent 6-minute IP-scoped server backup, or sync across devices using a passwordless Keyword, Email, or Google sign-in.',
          },
        },
        {
          '@type': 'Question',
          name: 'Does FloatingNote work on Android and mobile browsers?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. FloatingNote works on mobile browsers as an installable PWA (Android Pop-up View & Split Screen) and includes a companion native Android APK for 1-tap always-on-top overlays.',
          },
        },
        {
          '@type': 'Question',
          name: 'Who developed FloatingNote?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'FloatingNote is developed and maintained by IncodeBD (Hasibur).',
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
