import type { Metadata } from 'next';
import SalesPage from '@/components/SalesPage';

const title = '世界に、ひとつの＿＿＿。｜BLOCKY 木のヨガブロック', description = '秋田の木を、世界の暮らしへ。言葉を刻める、木のヨガブロック。';
export const metadata: Metadata = {
  metadataBase: new URL('https://field-watch.8901-ky-2359.workers.dev'),
  title, description, manifest: null,
  openGraph: { title, description, type: 'website', locale: 'ja_JP', images: ['/img/survey-card.jpg'] },
};
export default function Page() { return <SalesPage />; }
