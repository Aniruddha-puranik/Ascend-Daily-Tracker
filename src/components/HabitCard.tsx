import { AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react';
import { Check, Flame, Minus, Pencil, Play, Plus } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, DIFFICULTY } from '../lib/data';
import { SCHEDULE_LABEL, fracOf, goalOf, habitStreak, isDone, trackingLabel, xpFor } from '../lib/game';
import type { Habit } from '../lib/types';
import { useStore } from '../store';
import { useUI } from '../uiStore';
import { cx, spring } from './ui';

const stepFor = (target: number) => (target <= 20 ? 1 : target <= 200 ? Math.max(1, Math.round(target / 10)) : Math.round(target / 10 / 50) * 50 || 50);

export function HabitCard({ habit, value, readOnly }: { habit: Habit; value: number; readOnly?: boolean }) {
  const store = useStore();
  const openEditor = useUI((s) => s.openEditor);
  const openFocus = useUI((s) => s.openFocus);
  const day = store.today();
  const done = isDone(habit, value);
  const frac = fracOf(habit, value);
  const cat = CATEGORIES[habit.category];
  const CatIcon = cat.icon;
  const streak = habitStreak(habit, store.logs, day);
  const [bursts, setBursts] = useState<{ id: number; xp: number }[]>([]);
  const [editingValue, setEditingValue] = useState(false);

  const x = useMotionValue(0);
  const completeOpacity = useTransform(x, [0, 90], [0, 1]);
  const editOpacity = useTransform(x, [-90, 0], [1, 0]);

  const fire = (delta: number) => {
    if (delta > 0) {
      const id = Date.now();
      setBursts((b) => [...b, { id, xp: delta }]);
      setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1100);
    }
  };
  const toggle = () => !readOnly && fire(store.toggle(habit.id));
  const bump = (dir: 1 | -1) => {
    if (readOnly || habit.tracking.kind !== 'count') return;
    fire(store.setProgress(habit.id, Math.max(0, value + dir * stepFor(habit.tracking.target))));
  };
  const onRing = () => (habit.tracking.kind === 'count' && !done ? bump(1) : toggle());

  return (
    <div className="relative">
      {/* swipe reveal layers */}
      {!readOnly && (
        <>
          <motion.div style={{ opacity: completeOpacity }} className="absolute inset-0 flex items-center rounded-3xl bg-accent pl-6 text-accent-ink">
            <Check size={20} strokeWidth={3} /> <span className="ml-2 text-sm font-semibold">{done ? 'Undo' : 'Complete'}</span>
          </motion.div>
          <motion.div style={{ opacity: editOpacity }} className="absolute inset-0 flex items-center justify-end rounded-3xl bg-surface-2 pr-6 text-ink">
            <span className="mr-2 text-sm font-semibold">Edit</span> <Pencil size={18} />
          </motion.div>
        </>
      )}

      <motion.div
        drag={readOnly ? false : 'x'}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.35, right: 0.5 }}
        dragSnapToOrigin
        style={{ x }}
        onDragEnd={(_, i) => {
          if (i.offset.x > 90) toggle();
          else if (i.offset.x < -90) openEditor(habit.id);
        }}
        className={cx('group relative flex items-center gap-3.5 rounded-3xl border border-line bg-surface p-3.5 pr-3 transition-colors sm:p-4', done && 'bg-surface/70')}
      >
        {/* category stripe */}
        <span className="absolute top-4 bottom-4 left-0 w-[3px] rounded-r-full" style={{ background: cat.color, opacity: done ? 0.35 : 0.9 }} />

        {/* check / progress ring */}
        <button
          onClick={onRing}
          disabled={readOnly}
          aria-label={done ? `Mark ${habit.name} not done` : habit.tracking.kind === 'count' ? `Add progress to ${habit.name}` : `Complete ${habit.name}`}
          className="relative grid size-11 shrink-0 place-items-center"
        >
          <svg viewBox="0 0 44 44" className="absolute inset-0 -rotate-90">
            <circle cx="22" cy="22" r="19" fill="none" stroke="var(--line)" strokeWidth="3" />
            <motion.circle cx="22" cy="22" r="19" fill="none" stroke={done ? 'var(--accent)' : cat.color} strokeWidth="3" strokeLinecap="round"
              animate={{ pathLength: Math.max(0.0001, frac), opacity: frac > 0 ? 1 : 0 }} transition={spring} />
          </svg>
          <motion.span
            className="absolute inset-[5px] rounded-full bg-accent"
            initial={false}
            animate={{ scale: done ? 1 : 0, opacity: done ? 1 : 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
          />
          <svg viewBox="0 0 24 24" className="relative size-5" fill="none" stroke="var(--accent-ink)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: done ? 1 : 0 }} transition={{ duration: 0.28, delay: done ? 0.08 : 0 }} />
          </svg>
          {!done && frac === 0 && <CatIcon size={16} className="relative text-ink-3 transition-colors group-hover:text-ink-2" />}
          {!done && frac > 0 && <span className="relative text-[10px] font-semibold tabular text-ink-2">{Math.round(frac * 100)}%</span>}

          {/* completion burst */}
          <AnimatePresence>
            {bursts.map((b) => (
              <span key={b.id} className="pointer-events-none absolute inset-0">
                {Array.from({ length: 8 }).map((_, i) => {
                  const a = (i / 8) * Math.PI * 2;
                  return (
                    <motion.span key={i} className="absolute top-1/2 left-1/2 size-1.5 rounded-full bg-accent"
                      initial={{ x: -3, y: -3, opacity: 1, scale: 1 }}
                      animate={{ x: Math.cos(a) * 30 - 3, y: Math.sin(a) * 30 - 3, opacity: 0, scale: 0.4 }}
                      transition={{ duration: 0.6, ease: 'easeOut' }} />
                  );
                })}
                <motion.span className="absolute -top-2 left-1/2 -translate-x-1/2 text-xs font-bold whitespace-nowrap text-accent-fg"
                  initial={{ y: 0, opacity: 0 }} animate={{ y: -26, opacity: [0, 1, 1, 0] }} transition={{ duration: 1, ease: 'easeOut' }}>
                  +{b.xp} XP
                </motion.span>
              </span>
            ))}
          </AnimatePresence>
        </button>

        {/* text */}
        <div className="min-w-0 flex-1 select-none" onDoubleClick={() => !readOnly && openEditor(habit.id)}>
          <div className={cx('truncate text-[15px] font-medium transition-colors', done ? 'text-ink-3' : 'text-ink')}>
            {habit.name}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-3">
            <span className="inline-flex items-center gap-1" style={{ color: done ? undefined : cat.color }}>
              {cat.label}
            </span>
            <span>{trackingLabel(habit) || SCHEDULE_LABEL(habit)}</span>
            {streak > 1 && (
              <span className="inline-flex items-center gap-0.5 text-[#ff9a3c]">
                <Flame size={12} className="fill-current" /> {streak}
              </span>
            )}
            <span className="inline-flex items-center gap-0.5" aria-label={`${DIFFICULTY[habit.difficulty].label} difficulty`}>
              {Array.from({ length: DIFFICULTY[habit.difficulty].pips }).map((_, i) => (
                <span key={i} className="h-1.5 w-1.5 rounded-full bg-ink-3/60" />
              ))}
            </span>
            {!done && !readOnly && <span className="font-medium text-ink-2">+{xpFor(habit, store, day)} XP</span>}
          </div>
        </div>

        {/* right-side controls */}
        {!readOnly && habit.tracking.kind === 'count' && (
          <div className="flex items-center gap-1 rounded-2xl bg-surface-2 p-1">
            <motion.button whileTap={{ scale: 0.85 }} onClick={() => bump(-1)} aria-label="Decrease" className="grid size-8 place-items-center rounded-xl text-ink-2 hover:bg-surface hover:text-ink">
              <Minus size={15} />
            </motion.button>
            {editingValue ? (
              <input
                autoFocus type="number" inputMode="numeric" defaultValue={value}
                className="w-14 bg-transparent text-center text-sm font-semibold tabular outline-none"
                onBlur={(e) => { fire(store.setProgress(habit.id, Number(e.target.value) || 0)); setEditingValue(false); }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              />
            ) : (
              <button onClick={() => setEditingValue(true)} className="min-w-12 px-1 text-center text-[13px] font-semibold tabular" title="Set exact value">
                <motion.span key={value} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block">
                  {value.toLocaleString()}
                </motion.span>
                <span className="text-ink-3">/{goalOf(habit).toLocaleString()}</span>
              </button>
            )}
            <motion.button whileTap={{ scale: 0.85 }} onClick={() => bump(1)} aria-label="Increase" className="grid size-8 place-items-center rounded-xl text-ink-2 hover:bg-surface hover:text-ink">
              <Plus size={15} />
            </motion.button>
          </div>
        )}
        {!readOnly && habit.tracking.kind === 'timer' && !done && (
          <motion.button whileTap={{ scale: 0.9 }} onClick={() => openFocus(habit.id)} aria-label={`Start focus timer for ${habit.name}`}
            className="flex h-10 items-center gap-1.5 rounded-2xl bg-surface-2 px-3 text-[13px] font-medium text-ink hover:bg-line">
            <Play size={14} className="fill-current" /> {value > 0 ? `${Math.round(value)}/${goalOf(habit)}m` : `${goalOf(habit)}m`}
          </motion.button>
        )}
        {!readOnly && (
          <button onClick={() => openEditor(habit.id)} aria-label={`Edit ${habit.name}`}
            className="hidden size-9 place-items-center rounded-xl text-ink-3 opacity-0 transition hover:bg-surface-2 hover:text-ink group-hover:opacity-100 focus-visible:opacity-100 sm:grid">
            <Pencil size={15} />
          </button>
        )}
      </motion.div>
    </div>
  );
}
