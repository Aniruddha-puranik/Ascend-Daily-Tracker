import { AnimatePresence, Reorder, motion, useDragControls } from 'motion/react';
import { Check, Flame, GripVertical, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button, Card, Segmented, SectionTitle, cx, spring } from '../components/ui';
import { CATEGORIES, PACKS } from '../lib/data';
import { SCHEDULE_LABEL, habitStreak, trackingLabel } from '../lib/game';
import type { Habit } from '../lib/types';
import { useEvents, useStore } from '../store';
import { useUI } from '../uiStore';

export function Habits() {
  const store = useStore();
  const openEditor = useUI((s) => s.openEditor);
  const toast = useEvents((s) => s.toast);
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const active = store.habits.filter((h) => !h.archived);
  const archived = store.habits.filter((h) => h.archived);
  const list = tab === 'active' ? active : archived;
  const names = new Set(store.habits.map((h) => h.name.toLowerCase()));

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[32px] leading-tight font-bold tracking-tight sm:text-4xl">Habits</h1>
          <p className="mt-1 text-sm text-ink-3">{active.length} active · drag to reorder</p>
        </div>
        <div className="flex items-center gap-2">
          <Segmented size="sm" value={tab} onChange={setTab} options={[{ value: 'active', label: `Active` }, { value: 'archived', label: `Archived · ${archived.length}` }]} />
          <Button variant="primary" size="sm" className="hidden md:inline-flex" onClick={() => openEditor()}><Plus size={16} /> New</Button>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, x: tab === 'active' ? -12 : 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          {list.length === 0 ? (
            <Card className="p-8 text-center text-sm text-ink-3">{tab === 'active' ? 'No active habits. Add one or pick a starter set below.' : 'Nothing archived.'}</Card>
          ) : (
            <Reorder.Group axis="y" values={list.map((h) => h.id)} onReorder={(ids: string[]) => store.reorderHabits(tab === 'active' ? [...ids, ...archived.map((h) => h.id)] : [...active.map((h) => h.id), ...ids])} className="space-y-2.5">
              {list.map((h) => <Row key={h.id} habit={h} />)}
            </Reorder.Group>
          )}
        </motion.div>
      </AnimatePresence>

      <section className="mt-12">
        <SectionTitle>Starter sets</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {PACKS.map((p, i) => {
            const C = CATEGORIES[p.category];
            const missing = p.habits.filter((h) => !names.has(h.name.toLowerCase())).length;
            return (
              <motion.div key={p.id} initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ ...spring, delay: i * 0.04 }}>
                <Card className="flex h-full flex-col p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-2xl" style={{ background: `${C.color}22`, color: C.color }}><C.icon size={19} /></span>
                    <div>
                      <div className="font-semibold">{p.name}</div>
                      <div className="text-xs text-ink-3">{p.blurb}</div>
                    </div>
                  </div>
                  <ul className="mt-4 flex-1 space-y-1.5 text-sm text-ink-2">
                    {p.habits.map((h) => (
                      <li key={h.name} className="flex items-center gap-2">
                        <span className="size-1.5 rounded-full" style={{ background: CATEGORIES[h.category].color }} />
                        <span className={cx(names.has(h.name.toLowerCase()) && 'text-ink-3 line-through')}>{h.name}</span>
                      </li>
                    ))}
                  </ul>
                  <Button className="mt-4 w-full" disabled={!missing}
                    onClick={() => { const n = store.addPack(p.id); toast({ title: `${p.name} added`, body: `${n} new habit${n === 1 ? '' : 's'}`, tone: 'success', kind: 'info' }); }}>
                    {missing ? <><Plus size={16} /> Add {missing} habit{missing > 1 ? 's' : ''}</> : <><Check size={16} /> Added</>}
                  </Button>
                </Card>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Row({ habit }: { habit: Habit }) {
  const controls = useDragControls();
  const store = useStore();
  const openEditor = useUI((s) => s.openEditor);
  const C = CATEGORIES[habit.category];
  const streak = habitStreak(habit, store.logs, store.today());
  return (
    <Reorder.Item value={habit.id} dragListener={false} dragControls={controls} layout transition={spring}
      whileDrag={{ scale: 1.02, boxShadow: '0 16px 40px rgb(0 0 0 / 0.25)', zIndex: 10 }}
      className="relative flex items-center gap-3 rounded-3xl border border-line bg-surface p-3 pr-2 sm:p-4">
      <button onPointerDown={(e) => controls.start(e)} aria-label={`Reorder ${habit.name}`} className="grid size-8 cursor-grab touch-none place-items-center rounded-xl text-ink-3 hover:text-ink active:cursor-grabbing">
        <GripVertical size={18} />
      </button>
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl" style={{ background: `${C.color}1f`, color: C.color }}><C.icon size={18} /></span>
      <button className="min-w-0 flex-1 text-left" onClick={() => openEditor(habit.id)}>
        <div className="truncate text-[15px] font-medium">{habit.name}</div>
        <div className="mt-0.5 flex flex-wrap gap-x-2.5 text-xs text-ink-3">
          <span>{SCHEDULE_LABEL(habit)}</span>
          {trackingLabel(habit) && <span>{trackingLabel(habit)}</span>}
          {streak > 0 && <span className="inline-flex items-center gap-0.5 text-[#ff9a3c]"><Flame size={12} className="fill-current" />{streak}</span>}
        </div>
      </button>
      <button onClick={() => openEditor(habit.id)} aria-label={`Edit ${habit.name}`} className="grid size-10 place-items-center rounded-2xl text-ink-3 hover:bg-surface-2 hover:text-ink">
        <Pencil size={16} />
      </button>
    </Reorder.Item>
  );
}
