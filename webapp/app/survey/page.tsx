import type { Metadata } from 'next';
import SurveyForm from '@/components/SurveyForm';

const title = '世界に、ひとつの＿＿＿。｜BLOCKY 木のヨガブロック', description = '続きは、あなたが刻む。秋田杉の年輪を残した、木のヨガブロックを作っています。';
export const metadata: Metadata = {
  metadataBase: new URL('https://field-watch.8901-ky-2359.workers.dev'),
  title, description, manifest: null,
  openGraph: { title, description, type: 'website', locale: 'ja_JP', images: ['/img/survey-card.jpg'] },
};
export default function Page() { return <SurveyForm />; }
