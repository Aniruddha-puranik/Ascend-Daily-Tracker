import { AnimatePresence, motion } from 'motion/react';
import { CornerDownLeft, Plus, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CATEGORIES, DIFFICULTY } from '../lib/data';
import { SCHEDULE_LABEL, trackingLabel } from '../lib/game';
import { draftFromParsed, parseQuick } from '../lib/parse';
import { useEvents, useStore } from '../store';
import { useUI } from '../uiStore';
import { cx } from './ui';

export function QuickAdd({ autoFocus, className }: { autoFocus?: boolean; className?: string }) {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const addHabit = useStore((s) => s.addHabit);
  const today = useStore((s) => s.today());
  const openEditor = useUI((s) => s.openEditor);
  const toast = useEvents((s) => s.toast);

  const parsed = useMemo(() => parseQuick(text, today), [text, today]);
  const draft = draftFromParsed(parsed);
  const chips: { label: string; color?: string }[] = [];
  if (parsed.category) chips.push({ label: CATEGORIES[parsed.category].label, color: CATEGORIES[parsed.category].color });
  if (parsed.schedule) chips.push({ label: parsed.schedule.kind === 'once' ? (parsed.schedule.date === today ? 'Today' : 'Tomorrow') : SCHEDULE_LABEL(draft as never) });
  if (parsed.tracking) chips.push({ label: trackingLabel(draft as never) });
  if (parsed.difficulty) chips.push({ label: DIFFICULTY[parsed.difficulty].label });

  const submit = () => {
    if (!draft.name) return;
    addHabit(draft);
    toast({ title: 'Habit added', body: draft.name, tone: 'success', kind: 'info' });
    setText('');
  };

  return (
    <div className={className}>
      <div className={cx('flex items-center gap-2 rounded-3xl border bg-surface p-2 pl-4 transition-colors', focused ? 'border-accent/60' : 'border-line')}>
        <Plus size={18} className="shrink-0 text-ink-3" />
        <input
          autoFocus={autoFocus}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="Add a habit… try “Read 20 pages every mon wed #learn”"
          aria-label="Quick add habit"
          className="h-10 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3"
        />
        <AnimatePresence initial={false} mode="popLayout">
          {draft.name ? (
            <motion.button key="go" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}
              onClick={submit} aria-label="Add habit" className="grid size-10 place-items-center rounded-2xl bg-accent text-accent-ink">
              <CornerDownLeft size={17} />
            </motion.button>
          ) : (
            <motion.button key="more" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }}
              onClick={() => openEditor()} aria-label="Open full habit form" title="More options" className="grid size-10 place-items-center rounded-2xl text-ink-2 hover:bg-surface-2">
              <SlidersHorizontal size={17} />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {text && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-1.5 px-3 pt-2.5 text-xs">
              <AnimatePresence mode="popLayout">
                {chips.map((c) => (
                  <motion.span layout key={c.label} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.7, opacity: 0 }}
                    className="rounded-full bg-surface-2 px-2.5 py-1 font-medium text-ink-2" style={c.color ? { color: c.color, background: `${c.color}1f` } : undefined}>
                    {c.label}
                  </motion.span>
                ))}
              </AnimatePresence>
              <button onClick={() => { openEditor(undefined, draft); setText(''); }} className="ml-auto rounded-full px-2 py-1 font-medium text-ink-3 hover:text-ink">
                More options →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
