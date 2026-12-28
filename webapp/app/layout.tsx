import type { Metadata, Viewport } from 'next';
import './globals.css';
import Frame from '@/components/Frame';

export const metadata: Metadata = {
  title: 'BLOCKY 事業管理',
  description: 'BLOCKY プロジェクトメンバー用ポータル',
  manifest: '/manifest.json',
  icons: { icon: '/icon-192.png', apple: '/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'BLOCKY', statusBarStyle: 'default' },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <Frame>{children}</Frame>
      </body>
    </html>
  );
}
