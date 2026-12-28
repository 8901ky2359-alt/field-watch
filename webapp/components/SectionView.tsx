import type { Item } from '@/lib/kinds';
import { Badge, Lines, parseBlocks } from './ui';

export default function SectionView({ item, onEdit }: { item: Item<'section'>; onEdit(): void }) {
  const { title, body, layout, certainty } = item.data;
  const blocks = parseBlocks(body);
  return (
    <section className="border-t border-line pt-6 first:border-0 first:pt-0">
      <div className="mb-4 flex flex-wrap items-center gap-x-3"><h2 className="text-lg font-bold">{title}</h2><Badge>{certainty}</Badge><button className="btn-text -my-2 ml-auto" onClick={onEdit}>編集</button></div>
      {layout === 'cards' ? (
        <div className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 xl:grid-cols-3" role="group" aria-label={title} tabIndex={0}>{blocks.map((b, i) => <div key={i} className="w-[82%] shrink-0 snap-start rounded-md border border-line bg-white p-4 sm:w-auto sm:p-5">{b.heading && <h3 className="mb-1 font-bold text-forest">{b.heading}</h3>}<Lines lines={b.lines} /></div>)}</div>
      ) : layout === 'timeline' ? (
        <ol className="grid gap-y-8 lg:grid-cols-3">
          {blocks.map((b, i) => (
            <li key={i} className="relative border-l-2 border-wood pl-6 lg:border-l-0 lg:border-t-2 lg:pl-0 lg:pr-6 lg:pt-6">
              <span aria-hidden="true" className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-wood ring-4 ring-paper lg:-top-[7px] lg:left-0" />
              <h3 className="mb-1 font-bold text-forest">{b.heading}</h3><Lines lines={b.lines} />
            </li>
          ))}
        </ol>
      ) : layout === 'tags' ? (
        <div className="space-y-4">{blocks.map((b, i) => (
          <div key={i}>{b.heading && <h3 className="mb-2 text-sm font-bold text-forest">{b.heading}</h3>}
            <ul className="flex flex-wrap gap-2">{b.lines.filter((l) => l.startsWith('- ')).map((l, j) => <li key={j} className="rounded border border-line bg-white px-3 py-1 text-[15px]">{l.slice(2)}</li>)}</ul>
            <Lines lines={b.lines.filter((l) => !l.startsWith('- '))} /></div>
        ))}</div>
      ) : <div className="max-w-3xl space-y-4">{blocks.map((b, i) => <div key={i}>{b.heading && <h3 className="font-bold text-forest">{b.heading}</h3>}<Lines lines={b.lines} /></div>)}</div>}
    </section>
  );
}
