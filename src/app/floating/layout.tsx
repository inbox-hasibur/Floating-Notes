import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Floating Note Window',
  description: 'Detached floating note editor window for Floating Notes (FloatNote).',
  robots: {
    index: false,
    follow: false,
  },
};

export default function FloatingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
