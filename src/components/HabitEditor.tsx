import { AnimatePresence, motion } from 'motion/react';
import { Archive, ArchiveRestore, CheckSquare, Hash, Timer, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CATEGORIES, CATEGORY_KEYS, DIFFICULTY, DIFFICULTY_KEYS } from '../lib/data';
import { WEEKDAYS_LETTER, WEEKDAYS_SHORT, addDays, fmt } from '../lib/dates';
import type { HabitDraft, Schedule, Tracking } from '../lib/types';
import { useEvents, useStore } from '../store';
import { useUI } from '../uiStore';
import { Button, Segmented, Sheet, cx, spring } from './ui';

const blank: HabitDraft = { name: '', category: 'mind', difficulty: 'medium', schedule: { kind: 'daily' }, tracking: { kind: 'check' } };

export function HabitEditor() {
  const { editor, closeEditor } = useUI();
  const store = useStore();
  const toast = useEvents((s) => s.toast);
  const existing = editor.habitId ? store.habits.find((h) => h.id === editor.habitId) : undefined;
  const [d, setD] = useState<HabitDraft>(blank);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const today = store.today();

  useEffect(() => {
    if (!editor.open) return;
    setConfirmDelete(false);
    setD(existing ? { ...existing } : { ...blank, ...editor.draft });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor.open, editor.habitId]);

  const patch = (p: Partial<HabitDraft>) => setD((x) => ({ ...x, ...p }));
  const setSchedule = (s: Schedule) => patch({ schedule: s });
  const setTracking = (t: Tracking) => patch({ tracking: t });

  const save = () => {
    if (!d.name.trim()) return;
    if (existing) {
      store.updateHabit(existing.id, d);
      toast({ title: 'Habit updated', body: d.name, kind: 'info' });
    } else {
      store.addHabit(d);
      toast({ title: 'Habit added', body: d.name, tone: 'success', kind: 'info' });
    }
    closeEditor();
  };

  const scheduleKind = d.schedule.kind === 'weekdays' ? 'weekdays' : d.schedule.kind;

  return (
    <Sheet
      open={editor.open}
      onClose={closeEditor}
      title={existing ? 'Edit habit' : 'New habit'}
      footer={
        <div className="flex gap-2">
          {existing && (
            <>
              <Button variant="ghost" size="md" onClick={() => { store.archiveHabit(existing.id, !existing.archived); closeEditor(); }} aria-label={existing.archived ? 'Restore' : 'Archive'}>
                {existing.archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                <span className="hidden sm:inline">{existing.archived ? 'Restore' : 'Archive'}</span>
              </Button>
              <Button variant="danger" onClick={() => (confirmDelete ? (store.deleteHabit(existing.id), closeEditor()) : setConfirmDelete(true))}>
                <Trash2 size={16} /> {confirmDelete ? 'Confirm' : <span className="hidden sm:inline">Delete</span>}
              </Button>
            </>
          )}
          <Button variant="primary" className="ml-auto min-w-32" onClick={save} disabled={!d.name.trim()}>
            {existing ? 'Save' : 'Add habit'}
          </Button>
        </div>
      }
    >
      <div className="space-y-6 pt-1">
        <label className="block">
          <span className="sr-only">Name</span>
          <input
            autoFocus={!existing}
            value={d.name}
            onChange={(e) => patch({ name: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && save()}
            placeholder="What do you want to do?"
            className="w-full rounded-2xl border border-line bg-surface-2 px-4 py-3.5 text-[16px] font-medium outline-none placeholder:text-ink-3 focus:border-accent"
          />
        </label>

        <Field label="Area">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {CATEGORY_KEYS.map((c) => {
              const C = CATEGORIES[c];
              const on = d.category === c;
              return (
                <motion.button key={c} whileTap={{ scale: 0.94 }} onClick={() => patch({ category: c })}
                  className={cx('relative flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-xs font-medium transition-colors', on ? 'border-transparent text-ink' : 'border-line text-ink-3 hover:text-ink-2')}>
                  {on && <motion.span layoutId="cat-pick" transition={spring} className="absolute inset-0 rounded-2xl" style={{ background: `${C.color}22`, boxShadow: `inset 0 0 0 1.5px ${C.color}` }} />}
                  <C.icon size={18} className="relative" style={{ color: on ? C.color : undefined }} />
                  <span className="relative">{C.label}</span>
                </motion.button>
              );
            })}
          </div>
        </Field>

        <Field label="How you track it">
          <Segmented
            value={d.tracking.kind}
            onChange={(k) => setTracking(k === 'check' ? { kind: 'check' } : k === 'count' ? { kind: 'count', target: 10, unit: 'times' } : { kind: 'timer', minutes: 25 })}
            options={[
              { value: 'check', label: <><CheckSquare size={14} /> Check</> },
              { value: 'count', label: <><Hash size={14} /> Count</> },
              { value: 'timer', label: <><Timer size={14} /> Timer</> },
            ]}
          />
          <AnimatePresence initial={false} mode="popLayout">
            {d.tracking.kind !== 'check' && (
              <motion.div key={d.tracking.kind} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="mt-3 flex gap-2">
                  {d.tracking.kind === 'count' && (
                    <>
                      <NumberInput label="Goal" value={d.tracking.target} onChange={(n) => setTracking({ ...(d.tracking as Extract<Tracking, { kind: 'count' }>), target: n })} />
                      <input value={d.tracking.unit ?? ''} onChange={(e) => setTracking({ ...(d.tracking as Extract<Tracking, { kind: 'count' }>), unit: e.target.value.slice(0, 16) })}
                        placeholder="unit (pages, reps…)" className="min-w-0 flex-1 rounded-2xl border border-line bg-surface-2 px-4 text-sm outline-none focus:border-accent" />
                    </>
                  )}
                  {d.tracking.kind === 'timer' && (
                    <div className="flex w-full flex-wrap gap-2">
                      {[10, 15, 25, 45, 60].map((m) => (
                        <button key={m} onClick={() => setTracking({ kind: 'timer', minutes: m })}
                          className={cx('h-11 flex-1 rounded-2xl border text-sm font-medium', (d.tracking as { minutes: number }).minutes === m ? 'border-accent bg-accent/12 text-accent-fg' : 'border-line text-ink-2')}>
                          {m}m
                        </button>
                      ))}
                      <NumberInput label="Minutes" value={(d.tracking as { minutes: number }).minutes} onChange={(n) => setTracking({ kind: 'timer', minutes: n })} />
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Field>

        <Field label="When">
          <Segmented
            value={scheduleKind}
            onChange={(k) => setSchedule(k === 'daily' ? { kind: 'daily' } : k === 'weekdays' ? { kind: 'weekdays', days: [1, 3, 5] } : { kind: 'once', date: today })}
            options={[{ value: 'daily', label: 'Every day' }, { value: 'weekdays', label: 'Some days' }, { value: 'once', label: 'Once' }]}
          />
          <AnimatePresence initial={false} mode="popLayout">
            {d.schedule.kind === 'weekdays' && (
              <motion.div key="wd" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="mt-3 flex justify-between gap-1.5">
                  {WEEKDAYS_LETTER.map((l, i) => {
                    const days = (d.schedule as { days: number[] }).days;
                    const on = days.includes(i);
                    return (
                      <motion.button key={i} whileTap={{ scale: 0.88 }} aria-label={WEEKDAYS_SHORT[i]} aria-pressed={on}
                        onClick={() => {
                          const next = on ? days.filter((x) => x !== i) : [...days, i].sort();
                          if (next.length) setSchedule({ kind: 'weekdays', days: next });
                        }}
                        className={cx('aspect-square flex-1 rounded-full text-sm font-semibold transition-colors', on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink-3')}>
                        {l}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
            {d.schedule.kind === 'once' && (
              <motion.div key="once" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                <div className="mt-3 flex gap-2">
                  {[0, 1, 2].map((n) => {
                    const k = addDays(today, n);
                    const on = (d.schedule as { date: string }).date === k;
                    return (
                      <button key={n} onClick={() => setSchedule({ kind: 'once', date: k })}
                        className={cx('h-11 flex-1 rounded-2xl border text-sm font-medium', on ? 'border-accent bg-accent/12 text-accent-fg' : 'border-line text-ink-2')}>
                        {n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmt(k, { weekday: 'short' })}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Field>

        <Field label="Difficulty" hint={`+${DIFFICULTY[d.difficulty].xp} base XP`}>
          <Segmented value={d.difficulty} onChange={(v) => patch({ difficulty: v })} options={DIFFICULTY_KEYS.map((k) => ({ value: k, label: DIFFICULTY[k].label }))} />
        </Field>

        <Field label="Note">
          <textarea value={d.note ?? ''} onChange={(e) => patch({ note: e.target.value || undefined })} rows={2} placeholder="Why does this matter? (optional)"
            className="w-full resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-sm outline-none placeholder:text-ink-3 focus:border-accent" />
        </Field>
      </div>
    </Sheet>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between px-1">
        <span className="text-[13px] font-medium text-ink-2">{label}</span>
        {hint && <span className="text-xs text-ink-3">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

function NumberInput({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <label className="flex h-11 w-32 items-center gap-2 rounded-2xl border border-line bg-surface-2 px-3 focus-within:border-accent">
      <span className="text-xs text-ink-3">{label}</span>
      <input type="number" inputMode="numeric" min={1} value={value} onChange={(e) => onChange(Math.max(1, Math.min(100000, Number(e.target.value) || 1)))}
        className="w-full min-w-0 bg-transparent text-right text-sm font-semibold tabular outline-none" />
    </label>
  );
}
