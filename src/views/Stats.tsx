import { motion } from 'motion/react';
import { CalendarDays, Flame, Timer, Trophy } from 'lucide-react';
import { useMemo, useRef, useEffect, useState } from 'react';
import { AnimatedNumber, Card, SectionTitle, Segmented, cx } from '../components/ui';
import { CATEGORIES, CATEGORY_KEYS } from '../lib/data';
import { WEEKDAYS_SHORT, addDays, fmt, parseKey } from '../lib/dates';
import { habitStreak, isDone, isScheduled } from '../lib/game';
import type { Category } from '../lib/types';
import { useStore } from '../store';

function dayFrac(s: ReturnType<typeof useStore.getState>, d: string) {
  const sch = s.habits.filter((h) => isScheduled(h, d));
  if (!sch.length) return null;
  return sch.filter((h) => isDone(h, s.logs[d]?.[h.id])).length / sch.length;
}

export function Stats() {
  const store = useStore();
  const today = store.today();

  return (
    <div>
      <header className="mb-6">
        <h1 className="font-display text-[32px] leading-tight font-bold tracking-tight sm:text-4xl">Stats</h1>
        <p className="mt-1 text-sm text-ink-3">How the days add up.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={<Trophy size={18} />} label="Habits completed" value={store.stats.completions} />
        <Tile icon={<Flame size={18} />} label="Best streak" value={store.streak.best} suffix=" days" />
        <Tile icon={<CalendarDays size={18} />} label="Perfect days" value={store.stats.perfectDays} />
        <Tile icon={<Timer size={18} />} label="Focus time" value={Math.round(store.focus.minutes / 6) / 10} suffix=" h" decimals />
      </div>

      <Card className="mt-6 p-5 sm:p-6">
        <SectionTitle action={<Legend />}>Consistency</SectionTitle>
        <Heatmap />
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-6"><WeekBars /></Card>
        <Card className="p-5 sm:p-6"><AreaRadar /></Card>
      </div>

      <Card className="mt-6 p-5 sm:p-6">
        <SectionTitle>Habit by habit · last 30 days</SectionTitle>
        <div className="divide-y divide-line">
          {store.habits.filter((h) => !h.archived && h.schedule.kind !== 'once').map((h, i) => {
            let due = 0, done = 0;
            const dots: (boolean | null)[] = [];
            for (let k = 29; k >= 0; k--) {
              const d = addDays(today, -k);
              if (!isScheduled(h, d)) { if (k < 14) dots.push(null); continue; }
              const ok = isDone(h, store.logs[d]?.[h.id]);
              if (k > 0 || ok) { due++; if (ok) done++; }
              if (k < 14) dots.push(ok);
            }
            const rate = due ? done / due : 0;
            const C = CATEGORIES[h.category];
            return (
              <motion.div key={h.id} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.03 }} className="flex items-center gap-3 py-3">
                <span className="size-2 shrink-0 rounded-full" style={{ background: C.color }} />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{h.name}</span>
                <span className="hidden gap-1 sm:flex" aria-hidden>
                  {dots.map((ok, j) => <span key={j} className={cx('size-2.5 rounded-[4px]', ok === null ? 'bg-transparent' : ok ? 'bg-accent' : 'bg-line')} />)}
                </span>
                <span className="inline-flex w-12 items-center justify-end gap-0.5 text-xs text-[#ff9a3c] tabular"><Flame size={12} className="fill-current" />{habitStreak(h, store.logs, today)}</span>
                <span className="w-12 text-right text-sm font-semibold tabular">{Math.round(rate * 100)}%</span>
              </motion.div>
            );
          })}
          {store.habits.length === 0 && <p className="py-6 text-center text-sm text-ink-3">Add habits to see them here.</p>}
        </div>
      </Card>

      <Card className="mt-6 p-5 sm:p-6"><MoodTrend /></Card>
    </div>
  );
}

function Tile({ icon, label, value, suffix, decimals }: { icon: React.ReactNode; label: string; value: number; suffix?: string; decimals?: boolean }) {
  return (
    <Card className="p-4 sm:p-5">
      <span className="grid size-9 place-items-center rounded-xl bg-accent/15 text-accent-fg">{icon}</span>
      <div className="mt-4 font-display text-[28px] leading-none font-bold tabular">
        {decimals ? value.toFixed(1) : <AnimatedNumber value={value} from={0} />}<span className="text-base font-medium text-ink-3">{suffix}</span>
      </div>
      <div className="mt-1.5 text-xs text-ink-3">{label}</div>
    </Card>
  );
}

const LEVELS = [0.001, 0.34, 0.67, 1];
const heatColor = (f: number | null) =>
  f === null ? 'var(--surface-2)' : f === 0 ? 'var(--line)' : `color-mix(in oklab, var(--accent) ${f < LEVELS[1] ? 30 : f < LEVELS[2] ? 55 : f < 1 ? 78 : 100}%, transparent)`;

function Legend() {
  return (
    <span className="flex items-center gap-1 text-[11px] text-ink-3">
      Less {[0, 0.2, 0.5, 0.8, 1].map((f) => <span key={f} className="size-2.5 rounded-[3px]" style={{ background: heatColor(f) }} />)} More
    </span>
  );
}

function Heatmap() {
  const store = useStore();
  const today = store.today();
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<string | null>(null);
  const weeks = 53;
  const start = addDays(today, -(weeks - 1) * 7 - parseKey(today).getDay());
  const cols = useMemo(() => Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d))), [start]);
  useEffect(() => { ref.current?.scrollTo({ left: ref.current.scrollWidth }); }, []);
  const hf = hover ? dayFrac(store, hover) : null;

  return (
    <div>
      <div ref={ref} className="no-scrollbar overflow-x-auto">
        <div className="grid min-w-[640px] grid-flow-col grid-rows-7 gap-[3px]" style={{ gridAutoColumns: 'minmax(9px, 1fr)' }}>
          {cols.flatMap((col, w) =>
            col.map((d, i) => {
              const future = d > today;
              const f = future ? null : dayFrac(store, d);
              return (
                <motion.span key={d}
                  initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: future ? 0 : 1, scale: 1 }} transition={{ delay: Math.min(1, (w * 7 + i) * 0.0025), duration: 0.25 }}
                  onMouseEnter={() => setHover(d)} onMouseLeave={() => setHover(null)} onClick={() => setHover(d)}
                  className={cx('aspect-square w-full rounded-[3px]', d === today && 'ring-1 ring-ink-2')}
                  style={{ background: heatColor(f) }} />
              );
            }),
          )}
        </div>
      </div>
      <div className="mt-3 h-5 text-xs text-ink-3">
        {hover ? <>{fmt(hover, { weekday: 'short', month: 'short', day: 'numeric' })} · {hf === null ? 'nothing scheduled' : `${Math.round(hf * 100)}% done`}</> : 'Hover or tap a square for details'}
      </div>
    </div>
  );
}

function WeekBars() {
  const store = useStore();
  const today = store.today();
  const [range, setRange] = useState<'7' | '30'>('7');
  const n = Number(range);
  const days = Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
  const avg = (() => { const f = days.map((d) => dayFrac(store, d)).filter((x): x is number => x !== null); return f.length ? f.reduce((a, b) => a + b, 0) / f.length : 0; })();
  return (
    <div>
      <SectionTitle action={<Segmented size="sm" value={range} onChange={setRange} options={[{ value: '7', label: '7d' }, { value: '30', label: '30d' }]} />}>
        Completion <span className="ml-1 text-sm font-normal text-ink-3">avg {Math.round(avg * 100)}%</span>
      </SectionTitle>
      <div className="flex h-44 items-end gap-[3px] sm:gap-1.5">
        {days.map((d, i) => {
          const f = dayFrac(store, d) ?? 0;
          return (
            <div key={d + range} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-2">
              <div className="relative flex w-full flex-1 items-end overflow-hidden rounded-lg bg-surface-2">
                <motion.div className="w-full rounded-lg" style={{ background: f === 1 ? 'var(--accent)' : 'color-mix(in oklab, var(--accent) 55%, transparent)' }}
                  initial={{ height: 0 }} animate={{ height: `${f * 100}%` }} transition={{ type: 'spring', stiffness: 160, damping: 22, delay: i * (n > 7 ? 0.012 : 0.04) }} />
              </div>
              {n === 7 && <span className={cx('text-[11px]', d === today ? 'font-semibold text-ink' : 'text-ink-3')}>{WEEKDAYS_SHORT[parseKey(d).getDay()]}</span>}
              <span className="pointer-events-none absolute -top-6 rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-semibold text-bg opacity-0 transition group-hover:opacity-100">{Math.round(f * 100)}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AreaRadar() {
  const store = useStore();
  const xpBy = useMemo(() => {
    const byId = new Map(store.habits.map((h) => [h.id, h.category]));
    const out = Object.fromEntries(CATEGORY_KEYS.map((c) => [c, 0])) as Record<Category, number>;
    for (const day of Object.values(store.awarded)) for (const [id, xp] of Object.entries(day)) { const c = byId.get(id); if (c) out[c] += xp; }
    return out;
  }, [store.habits, store.awarded]);
  const max = Math.max(1, ...Object.values(xpBy));
  const N = CATEGORY_KEYS.length;
  const pt = (i: number, r: number) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / N; return [100 + r * Math.cos(a), 100 + r * Math.sin(a)]; };
  const poly = CATEGORY_KEYS.map((c, i) => pt(i, 12 + (xpBy[c] / max) * 66).join(',')).join(' ');
  return (
    <div>
      <SectionTitle>XP by area</SectionTitle>
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <svg viewBox="0 0 200 200" className="w-full max-w-[240px]">
          {[0.33, 0.66, 1].map((k) => <polygon key={k} points={CATEGORY_KEYS.map((_, i) => pt(i, 78 * k).join(',')).join(' ')} fill="none" stroke="var(--line)" />)}
          {CATEGORY_KEYS.map((_, i) => { const [x, y] = pt(i, 78); return <line key={i} x1="100" y1="100" x2={x} y2={y} stroke="var(--line)" />; })}
          <motion.polygon points={poly} fill="color-mix(in oklab, var(--accent) 25%, transparent)" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round"
            initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ originX: '100px', originY: '100px', transformBox: 'view-box' }} transition={{ type: 'spring', stiffness: 120, damping: 16 }} />
          {CATEGORY_KEYS.map((c, i) => { const [x, y] = pt(i, 12 + (xpBy[c] / max) * 66); return <circle key={c} cx={x} cy={y} r="3.5" fill={CATEGORIES[c].color} />; })}
        </svg>
        <ul className="grid w-full grid-cols-2 gap-x-4 gap-y-2 text-sm">
          {CATEGORY_KEYS.map((c) => (
            <li key={c} className="flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: CATEGORIES[c].color }} />
              <span className="flex-1 text-ink-2">{CATEGORIES[c].label}</span>
              <span className="font-semibold tabular">{xpBy[c].toLocaleString()}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function MoodTrend() {
  const store = useStore();
  const today = store.today();
  const days = Array.from({ length: 30 }, (_, i) => addDays(today, i - 29));
  const pts = days.map((d, i) => ({ i, d, m: store.moods[d]?.value, f: dayFrac(store, d) }));
  const withMood = pts.filter((p) => p.m);
  const W = 600, H = 140;
  const x = (i: number) => (i / 29) * (W - 20) + 10;
  const y = (m: number) => H - 14 - ((m - 1) / 4) * (H - 28);
  const path = withMood.map((p, k) => `${k ? 'L' : 'M'}${x(p.i)},${y(p.m!)}`).join(' ');
  return (
    <div>
      <SectionTitle action={<span className="text-xs text-ink-3">{withMood.length} check-ins</span>}>Mood · last 30 days</SectionTitle>
      {withMood.length < 2 ? (
        <p className="py-8 text-center text-sm text-ink-3">Check in your mood on the Today screen to see a trend here.</p>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-36 w-full" preserveAspectRatio="none">
          {pts.map((p) => p.f !== null && <rect key={p.d} x={x(p.i) - 6} y={H - 14 - (p.f ?? 0) * (H - 28)} width="12" height={(p.f ?? 0) * (H - 28)} rx="3" fill="var(--line)" />)}
          <motion.path d={path} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: 'easeInOut' }} />
        </svg>
      )}
      {withMood.length >= 2 && <p className="mt-2 text-xs text-ink-3">Line: mood. Bars: share of habits done that day.</p>}
    </div>
  );
}
