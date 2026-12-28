import { WOODS, type Wood } from './Block3D';
import { WOOD_KEYS } from '@/lib/shop';

export default function WoodPick({ label, value, onChange }: { label: string; value: Wood; onChange(w: Wood): void }) {
  return (
    <div role="group" aria-label={label} className="mx-auto flex w-fit gap-1 rounded-full bg-card p-1">
      {WOOD_KEYS.map((w) => <button key={w} type="button" aria-pressed={value === w} className={`min-h-[44px] min-w-[84px] rounded-full px-4 text-[16px] font-medium ${value === w ? 'bg-white text-wood-dark shadow-sm' : 'text-ink-soft'}`} onClick={() => onChange(w)}>{WOODS[w].label}</button>)}
    </div>
  );
}
