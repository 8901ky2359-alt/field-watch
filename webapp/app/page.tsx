'use client';

import Link from 'next/link';
import { useForm } from '@/components/ItemForm';
import { Badge, Bar, Lines, parseBlocks } from '@/components/ui';
import { byUrgency, day, today, yen } from '@/lib/format';
import { TASK_STATUSES } from '@/lib/kinds';
import { useItems } from '@/lib/store';

const More = ({ href, children }: { href: string; children: string }) => <Link href={href} className="btn-text -my-2 shrink-0">{children}</Link>;

export default function Dashboard() {
  const tasks = useItems('task');
  const decisions = useItems('decision');
  const goal = useItems('goal')[0];
  const facts = useItems('section').filter((s) => s.data.page === 'dashboard');
  const form = useForm();

  const done = tasks.filter((t) => t.data.status === '完了').length;
  const rate = tasks.length ? (done / tasks.length) * 100 : 0;
  const open = tasks.filter((t) => t.data.status !== '完了').sort(byUrgency);
  const late = open.filter((t) => t.data.due && t.data.due < today()).length;
  const pending = decisions.filter((d) => d.data.status !== '決定済み')
    .sort((a, b) => (a.data.due || '9999').localeCompare(b.data.due || '9999') || Number(b.data.status === '検討中') - Number(a.data.status === '検討中'));
  const categories = [...new Set(tasks.map((t) => t.data.category || 'その他'))].map((name) => {
    const list = tasks.filter((t) => (t.data.category || 'その他') === name);
    return { name, all: list.length, done: list.filter((t) => t.data.status === '完了').length };
  });

  return (
    <>
      <section className="mb-6 rounded-md bg-forest px-5 py-6 text-white sm:px-8 sm:py-8">
        <h1 className="text-sm text-white/75">現在地</h1>
        <p className="mt-1 text-2xl font-bold sm:text-3xl">{goal?.data.phase || 'フェーズ未設定'}</p>
        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
          {([['タスク完了率', `${Math.round(rate)}%`, `${tasks.length}件中${done}件`], ['決まっていないこと', `${pending.length}件`, `全${decisions.length}件`],
            ['確認待ち', `${tasks.filter((t) => t.data.status === '確認待ち').length}件`, 'タスク'], ['期限切れ', `${late}件`, 'タスク']] as const).map(([l, v, sub]) => (
            <div key={l}><dt className="text-sm text-white/75">{l}</dt><dd className="num text-3xl font-bold">{v}</dd><dd className="text-xs text-white/75">{sub}</dd></div>
          ))}
        </dl>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="panel">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">次にやること</h2><More href="/tasks/">すべて見る</More></div>
          <ul className="divide-y divide-line">
            {open.slice(0, 6).map((t) => (
              <li key={t.id}>
                <button className="w-full py-3 text-left hover:bg-paper" onClick={() => form.open({ kind: 'task', item: t })}>
                  <span className="block font-medium">{t.data.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
                    <Badge>{t.data.status}</Badge><span>{t.data.assignee || '担当未定'}</span>
                    <span className={t.data.due && t.data.due < today() ? 'font-bold text-alert' : ''}>{t.data.due ? `${day(t.data.due)}まで` : '期限未定'}</span>
                  </span>
                </button>
              </li>
            ))}
            {!open.length && <li className="py-3 text-sm text-ink-soft">残っているタスクはありません。</li>}
          </ul>
        </section>

        <section className="panel">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-lg font-bold">決めること</h2><More href="/decisions/">すべて見る</More></div>
          <ul className="divide-y divide-line">
            {pending.slice(0, 6).map((d) => (
              <li key={d.id}>
                <button className="w-full py-3 text-left hover:bg-paper" onClick={() => form.open({ kind: 'decision', item: d })}>
                  <span className="block font-medium">{d.data.title}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink-soft"><Badge>{d.data.status}</Badge><span>{d.data.assignee || '担当未定'}</span><span>{d.data.due ? `${day(d.data.due)}まで` : '期限未定'}</span></span>
                </button>
              </li>
            ))}
            {!pending.length && <li className="py-3 text-sm text-ink-soft">未決の議題はありません。</li>}
          </ul>
        </section>

        {goal && (
          <section className="panel">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold">事業目標</h2><button className="btn-text -my-2" onClick={() => form.open({ kind: 'goal', item: goal })}>実績を更新</button></div>
            <p className="mt-2 text-sm">{goal.data.title}</p>
            <div className="mt-4 space-y-4">
              {([[goal.data.partnerA, goal.data.actualA], [goal.data.partnerB, goal.data.actualB]] as const).map(([name, v], i) => {
                const p = ((v ?? 0) / goal.data.target) * 100;
                return (
                  <div key={i}>
                    <p className="num mb-1 flex justify-between text-sm"><span className="font-medium">{name}</span><span>{yen(v ?? 0)} / {yen(goal.data.target)}（{p.toFixed(p > 0 && p < 10 ? 1 : 0)}%）</span></p>
                    <Bar value={p} label={`${name}の目標達成率`} />
                  </div>
                );
              })}
            </div>
            <p className="num mt-4 text-sm">累計販売総額（実績）：{yen(goal.data.actualSales ?? 0)}{goal.data.asOf && `　${day(goal.data.asOf)}時点`}</p>
            {goal.data.note && <p className="mt-2 text-xs text-ink-soft">{goal.data.note}</p>}
            <div className="mt-2"><More href="/simulator/">達成までの条件を試算する</More></div>
          </section>
        )}

        <section className="panel">
          <h2 className="text-lg font-bold">分野ごとの進み具合</h2>
          <ul className="mt-4 space-y-4">
            {categories.map((c) => (
              <li key={c.name}>
                <p className="num mb-1 flex justify-between gap-3 text-sm"><span>{c.name}</span><span className="shrink-0">{c.done} / {c.all}件</span></p>
                <Bar value={(c.done / c.all) * 100} label={`${c.name}の完了率`} />
              </li>
            ))}
          </ul>
          <p className="num mt-5 flex flex-wrap gap-x-4 border-t border-line pt-3 text-sm text-ink-soft">
            {TASK_STATUSES.map((s) => <span key={s}>{s} {tasks.filter((t) => t.data.status === s).length}</span>)}
          </p>
        </section>

        {facts.map((f) => (
          <section key={f.id} className="panel lg:col-span-2">
            <div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="text-lg font-bold">{f.data.title}</h2><Badge>{f.data.certainty}</Badge><button className="btn-text -my-2 ml-auto" onClick={() => form.open({ kind: 'section', item: f })}>編集</button></div>
            <div className="grid gap-x-10 gap-y-4 sm:grid-cols-2">{parseBlocks(f.data.body).map((b, i) => <div key={i}>{b.heading && <h3 className="font-bold text-forest">{b.heading}</h3>}<Lines lines={b.lines} /></div>)}</div>
          </section>
        ))}
      </div>
      {form.node}
    </>
  );
}
