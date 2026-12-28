'use client';

import { artFor, Scene } from '@/components/Art';
import { useForm } from '@/components/ItemForm';
import SectionView from '@/components/SectionView';
import { PageHead } from '@/components/ui';
import { photoUrl } from '@/lib/image';
import type { Item } from '@/lib/kinds';
import { useItems } from '@/lib/store';

export default function Org() {
  const members = useItems('member');
  const sections = useItems('section').filter((s) => s.data.page === 'org');
  const form = useForm();
  const of = (g: string) => members.filter((m) => m.data.group === g);
  // 仕事の内容から絵を選ぶ。顔写真を登録すると、そちらを表示する
  const pic = (m: Item<'member'>) => (/創|開発|クリエイティブ/.test(m.data.role) ? 'brand' : /成長|販売|営業/.test(m.data.role) ? 'chart' : artFor(`${m.data.name}${m.data.role}`, 'people'));
  const Card = ({ m, small }: { m: Item<'member'>; small?: boolean }) => {
    const duties = m.data.duties.split('\n').filter(Boolean), show = duties.length > 5 ? 4 : 5;
    return (
      <button onClick={() => form.open({ kind: 'member', item: m })} className="flex h-full w-full flex-col items-stretch justify-start overflow-hidden rounded-2xl bg-white text-left hover:bg-forest-pale">
        {m.data.photos?.length ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={photoUrl(m.data.photos[0])} alt={m.data.name} loading="lazy" className="aspect-[2/1] w-full object-cover" /> : <Scene name={pic(m)} />}
        <span className={small ? 'p-3' : 'p-4'}>
          <span className={`block font-bold leading-snug ${small ? 'text-[15px]' : 'text-xl'}`}>{m.data.name}</span>
          {m.data.role && <span className="block text-[15px] text-wood-dark">{m.data.role}</span>}
          {small ? <span className="mt-0.5 block text-[13px] leading-normal text-ink-soft">{m.data.duties}</span>
            : <span className="mt-3 flex flex-wrap gap-1.5">{duties.slice(0, show).map((d) => <span key={d} className="rounded-full bg-paper px-3 py-1 text-sm">{d}</span>)}{duties.length > show && <span className="px-1 py-1 text-sm text-forest-mid">ほか{duties.length - show}つ</span>}</span>}
        </span>
      </button>
    );
  };
  const Stem = () => <div aria-hidden="true" className="mx-auto h-8 w-0.5 bg-wood" />;
  return (
    <>
      <PageHead title="チーム"><button className="btn" onClick={() => form.open({ kind: 'member' })}>メンバーを追加</button></PageHead>
      <div className="mx-auto max-w-4xl">
        <section aria-label="共同事業者" >
          <h2 className="mb-3 text-xl font-bold">共同事業者</h2>
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">{of('core').map((m) => <Card key={m.id} m={m} />)}</div>
        </section>
        <Stem />
        <section aria-label="製造"><h2 className="mb-3 text-xl font-bold">つくる人</h2><div className="grid gap-4">{of('maker').map((m) => <Card key={m.id} m={m} />)}</div></section>
        <Stem />
        <section aria-label="外部パートナー候補" >
          <h2 className="mb-3 text-xl font-bold">これから組みたい相手（候補）</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{of('external').map((m) => <Card key={m.id} m={m} small />)}</div>
        </section>
      </div>
      <div className="mt-12 space-y-8">{sections.map((s) => <SectionView key={s.id} item={s} onEdit={() => form.open({ kind: 'section', item: s })} />)}</div>
      {form.node}
    </>
  );
}
