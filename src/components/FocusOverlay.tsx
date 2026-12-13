import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, RotateCcw, Square, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CATEGORIES } from '../lib/data';
import { goalOf, isScheduled } from '../lib/game';
import { buzz, celebrate, play } from '../lib/fx';
import { useStore } from '../store';
import { useUI } from '../uiStore';
import { Button, cx } from './ui';

type Phase = 'setup' | 'running' | 'paused' | 'done';
const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function FocusOverlay() {
  const { focus, closeFocus } = useUI();
  const store = useStore();
  const today = store.today();
  const timerHabits = store.habits.filter((h) => h.tracking.kind === 'timer' && isScheduled(h, today));
  const [habitId, setHabitId] = useState<string | undefined>();
  const [minutes, setMinutes] = useState(25);
  const [phase, setPhase] = useState<Phase>('setup');
  const [remaining, setRemaining] = useState(25 * 60);
  const endAt = useRef(0);
  const logged = useRef(false);

  // reset whenever the overlay opens
  useEffect(() => {
    if (!focus.open) return;
    const h = store.habits.find((x) => x.id === focus.habitId);
    const done = h ? store.logs[today]?.[h.id] ?? 0 : 0;
    const m = h ? Math.max(1, Math.round(goalOf(h) - done)) : 25;
    setHabitId(h?.id);
    setMinutes(m);
    setRemaining(m * 60);
    setPhase('setup');
    logged.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus.open, focus.habitId]);

  // tick based on wall-clock so background tabs stay accurate
  useEffect(() => {
    if (phase !== 'running') return;
    const id = setInterval(() => {
      const left = Math.max(0, (endAt.current - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0) finish(minutes);
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    if (!focus.open || phase === 'setup') return;
    const prev = document.title;
    document.title = phase === 'done' ? 'Done · Ascend' : `${fmtClock(remaining)} · Focus`;
    return () => { document.title = prev; };
  }, [remaining, phase, focus.open]);

  const start = () => {
    endAt.current = Date.now() + remaining * 1000;
    setPhase('running');
    buzz(10);
  };
  const pause = () => setPhase('paused');
  const finish = (mins: number) => {
    if (logged.current) return;
    logged.current = true;
    setPhase('done');
    if (mins >= 1) {
      store.logFocus(mins, habitId);
      play('done');
      buzz([40, 60, 40]);
      celebrate();
    }
  };
  const elapsedMin = minutes - remaining / 60;
  const progress = phase === 'setup' ? 0 : 1 - remaining / (minutes * 60);
  const habit = store.habits.find((h) => h.id === habitId);
  const color = habit ? CATEGORIES[habit.category].color : 'var(--accent)';

  const close = () => {
    if (phase === 'running' || phase === 'paused') {
      if (elapsedMin >= 1) finish(Math.floor(elapsedMin));
    }
    closeFocus();
  };

  const R = 140;
  const C = 2 * Math.PI * R;

  return (
    <AnimatePresence>
      {focus.open && (
        <motion.div
          className="fixed inset-0 z-[60] flex flex-col bg-bg"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
        >
          {/* breathing backdrop */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 size-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
            style={{ background: color, opacity: 0.12 }}
            animate={phase === 'running' ? { scale: [1, 1.18, 1] } : { scale: 1 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          />

          <div className="pt-safe relative flex items-center justify-between p-4">
            <span className="text-sm font-medium text-ink-2">{habit ? habit.name : 'Free focus'}</span>
            <button onClick={close} aria-label="Close focus" className="grid size-11 place-items-center rounded-2xl text-ink-2 hover:bg-surface-2">
              <X size={20} />
            </button>
          </div>

          <div className="relative flex flex-1 flex-col items-center justify-center gap-10 px-6">
            <motion.div layout className="relative grid size-[min(78vw,340px)] place-items-center">
              <svg viewBox="0 0 320 320" className="absolute inset-0 -rotate-90">
                <circle cx="160" cy="160" r={R} fill="none" stroke="var(--line)" strokeWidth="6" />
                <motion.circle cx="160" cy="160" r={R} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
                  strokeDasharray={C} animate={{ strokeDashoffset: C * (1 - progress) }} transition={{ duration: 0.3, ease: 'linear' }} />
              </svg>
              <div className="text-center">
                <AnimatePresence mode="wait">
                  {phase === 'done' ? (
                    <motion.div key="done" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
                      <div className="font-display text-5xl font-bold">Done</div>
                      <div className="mt-2 text-sm text-ink-2">{Math.max(1, Math.round(minutes - remaining / 60))} minutes logged</div>
                    </motion.div>
                  ) : (
                    <motion.div key="clock" exit={{ opacity: 0, scale: 0.9 }}>
                      <div className="font-display text-[clamp(56px,16vw,84px)] leading-none font-semibold tabular tracking-tight">{fmtClock(Math.ceil(remaining))}</div>
                      <div className="mt-3 text-sm text-ink-3">{phase === 'paused' ? 'Paused' : phase === 'running' ? 'Stay with it' : 'Ready when you are'}</div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>

            <AnimatePresence mode="wait">
              {phase === 'setup' && (
                <motion.div key="setup" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="flex w-full max-w-md flex-col gap-4">
                  <div className="flex justify-center gap-2">
                    {[5, 15, 25, 45, 60].map((m) => (
                      <button key={m} onClick={() => { setMinutes(m); setRemaining(m * 60); }}
                        className={cx('h-11 w-14 rounded-2xl text-sm font-semibold transition-colors', minutes === m ? 'bg-ink text-bg' : 'bg-surface-2 text-ink-2')}>
                        {m}
                      </button>
                    ))}
                  </div>
                  {timerHabits.length > 0 && (
                    <div className="no-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6">
                      <Chip on={!habitId} onClick={() => setHabitId(undefined)}>Free focus</Chip>
                      {timerHabits.map((h) => (
                        <Chip key={h.id} on={habitId === h.id} onClick={() => setHabitId(h.id)} color={CATEGORIES[h.category].color}>{h.name}</Chip>
                      ))}
                    </div>
                  )}
                  <Button variant="primary" size="lg" onClick={start} className="mx-auto mt-2 w-48"><Play size={18} className="fill-current" /> Start</Button>
                </motion.div>
              )}
              {(phase === 'running' || phase === 'paused') && (
                <motion.div key="run" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="flex items-center gap-4">
                  <RoundBtn label="Reset" onClick={() => { setPhase('setup'); setRemaining(minutes * 60); }}><RotateCcw size={20} /></RoundBtn>
                  <motion.button whileTap={{ scale: 0.92 }} onClick={phase === 'running' ? pause : start} aria-label={phase === 'running' ? 'Pause' : 'Resume'}
                    className="grid size-20 place-items-center rounded-full bg-accent text-accent-ink shadow-lg">
                    {phase === 'running' ? <Pause size={28} className="fill-current" /> : <Play size={28} className="ml-1 fill-current" />}
                  </motion.button>
                  <RoundBtn label="Finish now" onClick={() => finish(Math.floor(elapsedMin))}><Square size={18} className="fill-current" /></RoundBtn>
                </motion.div>
              )}
              {phase === 'done' && (
                <motion.div key="fin" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
                  <Button onClick={() => { setPhase('setup'); setRemaining(minutes * 60); logged.current = false; }}>Go again</Button>
                  <Button variant="primary" onClick={closeFocus}>Back to today</Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Chip({ on, onClick, color, children }: { on: boolean; onClick: () => void; color?: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cx('h-9 shrink-0 rounded-full border px-4 text-[13px] font-medium whitespace-nowrap transition-colors', on ? 'border-transparent bg-ink text-bg' : 'border-line text-ink-2')}
      style={on && color ? { background: color, color: '#111' } : undefined}>
      {children}
    </button>
  );
}
function RoundBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <motion.button whileTap={{ scale: 0.9 }} onClick={onClick} aria-label={label} title={label} className="grid size-14 place-items-center rounded-full bg-surface-2 text-ink-2 hover:text-ink">
      {children}
    </motion.button>
  );
}
