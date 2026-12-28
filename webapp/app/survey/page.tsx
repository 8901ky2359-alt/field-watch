import type { Metadata } from 'next';
import SurveyForm from '@/components/SurveyForm';

const title = 'BLOCKY 木のヨガブロック', description = 'あなたの声で、値段と形を決めます。1分で終わるアンケートです。';
export const metadata: Metadata = {
  metadataBase: new URL('https://field-watch.8901-ky-2359.workers.dev'),
  title, description, manifest: null,
  openGraph: { title, description, type: 'website', locale: 'ja_JP', images: ['/img/survey-card.jpg'] },
};
export default function Page() { return <SurveyForm />; }
