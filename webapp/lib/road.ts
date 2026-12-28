import type { Item } from './kinds';

type Step = Item<'section'>;
type Task = Item<'task'>;

/** ロードマップのステップ（並び順のまま） */
export const roadOf = (sections: Step[]) => sections.filter((s) => s.data.page === 'road');

/** このやることが入っているステップの id。やること側の指定を優先する */
export function stepOf(task: Task, road: Step[]): string {
  if (task.data.step && road.some((s) => s.id === task.data.step)) return task.data.step;
  return road.find((s) => s.data.tasks?.includes(task.id))?.id ?? '';
}

/** ステップごとのやること。一覧で決めた順、あとから足したものは最後 */
export function roadmap(sections: Step[], tasks: Task[]) {
  const road = roadOf(sections);
  const steps = road.map((step) => {
    const at = (t: Task) => { const i = step.data.tasks?.indexOf(t.id) ?? -1; return i < 0 ? 1e6 : i; };
    const mine = tasks.filter((t) => stepOf(t, road) === step.id).sort((a, b) => at(a) - at(b));
    const done = mine.filter((t) => t.data.status === '完了').length;
    // 目安の時期は、入っているやることのいちばん遅い期限
    const until = mine.map((t) => t.data.due).filter(Boolean).sort().at(-1) ?? '';
    return { step, tasks: mine, done, until, finished: mine.length > 0 && done === mine.length };
  });
  return { steps, now: steps.findIndex((s) => !s.finished) };
}
