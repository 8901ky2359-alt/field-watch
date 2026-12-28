import type { Item } from '@/lib/kinds';
import { artFor, Scene, Thumb } from './Art';
import { Photo, photoFor } from './Photo';
import { Badge, Lines, More, parseBlocks } from './ui';

const FLAGS: Record<string, string> = { 日本: '🇯🇵', アメリカ: '🇺🇸', 'UAE（ドバイ）': '🇦🇪', シンガポール: '🇸🇬', オーストラリア: '🇦🇺', スイス: '🇨🇭', イギリス: '🇬🇧', フランス: '🇫🇷' };

/** 最初の数行だけ見せて、残りはたたむ */
function Brief({ lines, show = 2 }: { lines: string[]; show?: number }) {
  const all = lines.filter((l) => l.trim());
  if (all.length <= show + 1) return <Lines lines={all} />;
  return <><Lines lines={all.slice(0, show)} /><More><Lines lines={all.slice(show)} /></More></>;
}

export default function SectionView({ item, onEdit }: { item: Item<'section'>; onEdit(): void }) {
  const { title, body, layout, certainty } = item.data;
  const blocks = parseBlocks(body);
  // 見出しだけで絵が決まらないときは、資料の題名や順番から選ぶ
  const art = (heading: string, i: number) => artFor(heading, artFor(title, (['block', 'store', 'globe'] as const)[i % 3]));
  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center gap-x-3"><h2 className="text-xl font-bold">{title}</h2><Badge>{certainty}</Badge><button className="btn-text -my-2 ml-auto" onClick={onEdit}>編集</button></div>
      {layout === 'cards' ? (
        <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 xl:grid-cols-3" role="group" aria-label={title} tabIndex={0}>
          {blocks.map((b, i) => <div key={i} className="w-[78%] shrink-0 snap-start overflow-hidden rounded-2xl bg-card sm:w-auto">{/商品/.test(title) ? <Photo name={photoFor(b.heading.replace(/BLOCKY/i, ''))} className="aspect-[4/3] w-full mix-blend-multiply" /> : <Scene name={art(b.heading, i)} />}<div className="p-4">{b.heading && <h3 className="mb-1 text-[17px] font-bold text-forest">{b.heading}</h3>}<Brief lines={b.lines} /></div></div>)}
        </div>
      ) : layout === 'timeline' ? (
        <ol className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {blocks.map((b, i) => (
            <li key={i} className="relative overflow-hidden rounded-2xl bg-card">
              <Scene name={art(b.heading, i)} className="h-[120px] w-full" />
              <span aria-hidden="true" className="num absolute left-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-forest text-lg font-bold text-white">{i + 1}</span>
              <div className="p-4"><h3 className="mb-1 text-[17px] font-bold text-forest">{b.heading.replace(/^\d+\.\s*/, '')}</h3><Brief lines={b.lines} /></div>
            </li>
          ))}
        </ol>
      ) : layout === 'tags' ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{blocks.map((b, i) => (
          <div key={i} className="rounded-2xl bg-card p-4">
            {b.heading && <h3 className="mb-3 flex items-center gap-3 font-bold text-forest"><Thumb name={art(b.heading, i)} />{b.heading}</h3>}
            <ul className="flex flex-wrap gap-2">{b.lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2)).map((l) => <li key={l} className="rounded-full bg-paper px-3.5 py-1.5 text-[15px]">{FLAGS[l] && <span aria-hidden="true" className="mr-1.5">{FLAGS[l]}</span>}{l}</li>)}</ul>
            {b.lines.some((l) => l.trim() && !l.startsWith('- ')) && <div className="mt-3 text-sm text-ink-soft"><Lines lines={b.lines.filter((l) => !l.startsWith('- '))} /></div>}
          </div>
        ))}</div>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-card"><Scene name={artFor(title, 'forest')} className="h-[150px] w-full sm:h-[200px]" /><div className="space-y-3 p-4 sm:p-5">{blocks.map((b, i) => <div key={i}>{b.heading && <h3 className="text-[17px] font-bold text-forest">{b.heading}</h3>}<Brief lines={b.lines} show={3} /></div>)}</div></div>
      )}
    </section>
  );
}
