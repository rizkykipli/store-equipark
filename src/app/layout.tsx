import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Equipark — Access Control, CCTV, Kanopi & Smart Home',
  description: 'Access control, CCTV, kanopi, dan smart home BARDI untuk perumahan, apartemen, dan rumah di Indonesia.',
  icons: {
    icon: '/img/logo.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
