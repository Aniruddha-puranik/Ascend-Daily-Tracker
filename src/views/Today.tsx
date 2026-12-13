import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Annoyed, Command, Flame, Frown, Heart, Laugh, Meh, Shield, Smile, Snowflake, Sparkles, Timer, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { HabitCard } from '../components/HabitCard';
import { QuickAdd } from '../components/QuickAdd';
import { AnimatedNumber, Bar, Button, Card, IconButton, Ring, SectionTitle, cx, spring } from '../components/ui';
import { buildBrief } from '../lib/brief';
import { CATEGORIES } from '../lib/data';
import { WEEKDAYS_LETTER, addDays, fmt, parseKey } from '../lib/dates';
import { ITEMS, isDone, isScheduled, levelInfo, rankFor } from '../lib/game';
import { useSettled } from '../lib/hooks';
import type { Mood } from '../lib/types';
import { useStore } from '../store';
import { useUI } from '../uiStore';

export function Today() {
  const store = useStore();
  const { openFocus, setPalette, go } = useUI();
  const today = store.today();
  const [day, setDay] = useState(today);
  const isToday = day === today;

  const scheduled = store.habits.filter((h) => isScheduled(h, day));
  const values = store.logs[day] ?? {};
  const doneIds = scheduled.filter((h) => isDone(h, values[h.id])).map((h) => h.id).join(',');
  // wait for the check animation before moving a habit into the "done" group
  const settled = useSettled(doneIds, 650);
  const settledSet = useMemo(() => new Set(settled.split(',').filter(Boolean)), [settled]);
  const todo = scheduled.filter((h) => !settledSet.has(h.id));
  const done = scheduled.filter((h) => settledSet.has(h.id));
  const doneCount = scheduled.filter((h) => isDone(h, values[h.id])).length;
  const frac = scheduled.length ? doneCount / scheduled.length : 0;

  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Late night' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      <header className="mb-6 flex items-start justify-between gap-4">
        <div>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-sm font-medium text-ink-3">
            {fmt(today, { weekday: 'long', month: 'long', day: 'numeric' })}
          </motion.p>
          <h1 className="mt-1 font-display text-[32px] leading-tight font-bold tracking-tight sm:text-4xl">
            {greeting}{store.name ? `, ${store.name}` : ''}
          </h1>
        </div>
        <div className="flex gap-1 md:hidden">
          <IconButton label="Start focus" onClick={() => openFocus()}><Timer size={20} /></IconButton>
          <IconButton label="Commands" onClick={() => setPalette(true)}><Command size={19} /></IconButton>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:gap-8">
        <div className="min-w-0 space-y-6">
          <WeekStrip day={day} setDay={setDay} />
          <Hero frac={frac} done={doneCount} total={scheduled.length} isToday={isToday} day={day} />
          {isToday && <QuickAdd />}
          {isToday && <Recovery />}

          {scheduled.length === 0 ? (
            <Card className="p-8 text-center">
              <Sparkles className="mx-auto text-accent-fg" />
              <p className="mt-3 font-medium">{store.habits.length ? 'Nothing scheduled for this day.' : 'No habits yet.'}</p>
              <p className="mt-1 text-sm text-ink-3">{store.habits.length ? 'Enjoy the breather.' : 'Type one above, or start from a ready-made set.'}</p>
              {!store.habits.length && <Button className="mt-5" onClick={() => go('habits')}>Browse starter sets</Button>}
            </Card>
          ) : (
            <LayoutGroup>
              <section>
                <SectionTitle action={<span className="text-xs text-ink-3">{isToday ? 'Swipe right to complete' : 'Read only'}</span>}>
                  {isToday ? 'Up next' : fmt(day, { weekday: 'long' })}
                </SectionTitle>
                <motion.div layout className="space-y-2.5">
                  <AnimatePresence initial={false} mode="popLayout">
                    {todo.map((h) => (
                      <motion.div key={h.id} layout="position" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={spring}>
                        <HabitCard habit={h} value={values[h.id] ?? 0} readOnly={!isToday} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  {todo.length === 0 && (
                    <motion.div layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-3xl border border-dashed border-line p-6 text-center text-sm text-ink-2">
                      All clear. {isToday ? 'Nice work today.' : ''}
                    </motion.div>
                  )}
                </motion.div>
              </section>
              {done.length > 0 && (
                <motion.section layout>
                  <SectionTitle><span className="text-ink-2">Done · {done.length}</span></SectionTitle>
                  <div className="space-y-2.5">
                    <AnimatePresence initial={false} mode="popLayout">
                      {done.map((h) => (
                        <motion.div key={h.id} layout="position" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={spring}>
                          <HabitCard habit={h} value={values[h.id] ?? 0} readOnly={!isToday} />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </motion.section>
              )}
            </LayoutGroup>
          )}
        </div>

        <aside className="space-y-6">
          <MoodCard />
          <BriefCard />
          <ItemsCard />
        </aside>
      </div>
    </div>
  );
}

function WeekStrip({ day, setDay }: { day: string; setDay: (d: string) => void }) {
  const store = useStore();
  const today = store.today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
      {days.map((d) => {
        const sch = store.habits.filter((h) => isScheduled(h, d));
        const f = sch.length ? sch.filter((h) => isDone(h, store.logs[d]?.[h.id])).length / sch.length : 0;
        const on = d === day;
        return (
          <button key={d} onClick={() => setDay(d)} aria-pressed={on} aria-label={fmt(d, { weekday: 'long', month: 'short', day: 'numeric' })}
            className={cx('relative flex flex-col items-center gap-1.5 rounded-2xl py-2.5 transition-colors', on ? 'text-ink' : 'text-ink-3 hover:text-ink-2')}>
            {on && <motion.span layoutId="week-pill" transition={spring} className="absolute inset-0 rounded-2xl border border-line bg-surface" />}
            <span className="relative text-[11px] font-medium">{WEEKDAYS_LETTER[parseKey(d).getDay()]}</span>
            <Ring value={f} size={34} stroke={3} color={f === 1 ? 'var(--accent)' : 'var(--ink-3)'} className="relative">
              <span className={cx('text-[13px] font-semibold tabular', d === today && 'text-accent-fg')}>{parseKey(d).getDate()}</span>
            </Ring>
          </button>
        );
      })}
    </div>
  );
}

function Hero({ frac, done, total, isToday, day }: { frac: number; done: number; total: number; isToday: boolean; day: string }) {
  const store = useStore();
  const lv = levelInfo(store.xp);
  const rank = rankFor(lv.level);
  const perfectToday = isToday && total > 0 && done === total;
  const streak = store.streak.current + (perfectToday ? 1 : 0);
  const boosted = store.boostDay === store.today();

  return (
    <Card className="relative overflow-hidden p-5 sm:p-6">
      <motion.div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-accent blur-3xl" animate={{ opacity: 0.06 + frac * 0.12 }} />
      <div className="relative flex items-center gap-5 sm:gap-7">
        <Ring value={frac} size={112} stroke={10} className="sm:hidden">
          <HeroCount done={done} total={total} />
        </Ring>
        <Ring value={frac} size={136} stroke={11} className="hidden sm:grid">
          <HeroCount done={done} total={total} />
        </Ring>

        <div className="min-w-0 flex-1 space-y-4">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-lg font-semibold whitespace-nowrap">Level <AnimatedNumber value={lv.level} /> <span className="hidden text-sm font-medium text-ink-3 sm:inline">· {rank.name}</span></span>
              <span className="text-xs whitespace-nowrap text-ink-3 tabular"><AnimatedNumber value={lv.into} /> / {lv.need} XP</span>
            </div>
            <Bar value={lv.pct} className="mt-2" />
          </div>
          <div>
            <div className="flex items-baseline justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium"><Heart size={14} className="fill-hp text-hp" /> Health</span>
              <span className="text-xs whitespace-nowrap text-ink-3 tabular"><AnimatedNumber value={store.hp} /> / 100</span>
            </div>
            <Bar value={store.hp / 100} color="var(--hp)" className="mt-2" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Pill><Flame size={14} className={cx(streak > 0 ? 'fill-[#ff9a3c] text-[#ff9a3c]' : 'text-ink-3')} /> <AnimatedNumber value={streak} /> day streak</Pill>
            <span className="sm:hidden"><Pill>{rank.name}</Pill></span>
            {!isToday && <Pill>{fmt(day, { month: 'short', day: 'numeric' })}</Pill>}
            <AnimatePresence>
              {boosted && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Pill accent><Zap size={14} className="fill-current" /> 2× XP</Pill></motion.span>}
              {store.hp < 30 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><Pill danger>Low HP · −25% XP</Pill></motion.span>}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Card>
  );
}

function HeroCount({ done, total }: { done: number; total: number }) {
  return (
    <div className="text-center">
      <div className="font-display text-3xl leading-none font-bold tabular sm:text-4xl"><AnimatedNumber value={done} /><span className="text-ink-3">/{total}</span></div>
      <div className="mt-1 text-[11px] font-medium text-ink-3">done</div>
    </div>
  );
}

function Pill({ children, accent, danger }: { children: React.ReactNode; accent?: boolean; danger?: boolean }) {
  return (
    <span className={cx('inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium', accent ? 'bg-accent text-accent-ink' : danger ? 'bg-hp/15 text-hp' : 'bg-surface-2 text-ink-2')}>
      {children}
    </span>
  );
}

function Recovery() {
  const { recovery, completeRecovery, skipRecovery } = useStore();
  return (
    <AnimatePresence initial={false}>
      {recovery.length > 0 && (
        <motion.section initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
          <SectionTitle action={<span className="text-xs text-ink-3">+10 HP each</span>}>
            <span className="inline-flex items-center gap-2"><Heart size={15} className="text-hp" /> Recovery quests</span>
          </SectionTitle>
          <div className="space-y-2.5">
            <AnimatePresence initial={false} mode="popLayout">
              {recovery.map((r) => (
                <motion.div key={r.id} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }} transition={spring}
                  className="flex items-center gap-3 rounded-3xl border border-hp/25 bg-hp/[0.06] p-3.5">
                  <span className="h-8 w-1 rounded-full" style={{ background: CATEGORIES[r.category].color }} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium">{r.text}</div>
                    <div className="mt-0.5 text-xs text-ink-3">Missed “{r.from}” · {fmt(r.day, { weekday: 'short' })}</div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => skipRecovery(r.id)} title="Skip (−5 HP)">Skip</Button>
                  <Button size="sm" variant="primary" onClick={() => completeRecovery(r.id)}>Done</Button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}

const MOODS: { v: Mood['value']; label: string; icon: typeof Smile }[] = [
  { v: 1, label: 'Rough', icon: Frown },
  { v: 2, label: 'Low', icon: Annoyed },
  { v: 3, label: 'Okay', icon: Meh },
  { v: 4, label: 'Good', icon: Smile },
  { v: 5, label: 'Great', icon: Laugh },
];

function MoodCard() {
  const store = useStore();
  const today = store.today();
  const mood = store.moods[today];
  const [note, setNote] = useState(mood?.note ?? '');
  return (
    <Card className="p-5">
      <SectionTitle>How are you feeling?</SectionTitle>
      <div className="flex justify-between gap-1">
        {MOODS.map((m) => {
          const on = mood?.value === m.v;
          return (
            <motion.button key={m.v} whileTap={{ scale: 0.85 }} whileHover={{ y: -2 }} onClick={() => store.setMood({ value: m.v, note: note || undefined })} aria-pressed={on}
              className={cx('relative flex flex-1 flex-col items-center gap-1.5 rounded-2xl py-2.5 text-[11px] font-medium transition-colors', on ? 'text-accent-ink' : 'text-ink-3 hover:text-ink-2')}>
              {on && <motion.span layoutId="mood-pill" transition={spring} className="absolute inset-0 rounded-2xl bg-accent" />}
              <m.icon size={24} className="relative" strokeWidth={on ? 2.2 : 1.8} />
              <span className="relative">{m.label}</span>
            </motion.button>
          );
        })}
      </div>
      <AnimatePresence>
        {mood && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => store.setMood({ ...mood, note: note || undefined })} rows={2}
              placeholder="One line about today (optional)" className="mt-3 w-full resize-none rounded-2xl border border-line bg-surface-2 px-3.5 py-2.5 text-sm outline-none placeholder:text-ink-3 focus:border-accent" />
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

function BriefCard() {
  const store = useStore();
  const lines = buildBrief(store, store.today());
  return (
    <Card className="p-5">
      <SectionTitle><span className="inline-flex items-center gap-2"><Sparkles size={15} className="text-accent-fg" /> Daily brief</span></SectionTitle>
      <motion.ul className="space-y-2.5" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.09 } } }}>
        {lines.map((l) => (
          <motion.li key={l} variants={{ h: { opacity: 0, y: 6 }, s: { opacity: 1, y: 0 } }} className="flex gap-2.5 text-sm leading-relaxed text-ink-2">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
            {l}
          </motion.li>
        ))}
      </motion.ul>
    </Card>
  );
}

function ItemsCard() {
  const { inventory, boostDay, useBoost, today } = useStore();
  const boosted = boostDay === today();
  const items = [
    { k: 'freeze' as const, icon: Snowflake, color: '#5ab8ff' },
    { k: 'shield' as const, icon: Shield, color: '#3fe0a8' },
    { k: 'boost' as const, icon: Zap, color: '#ffb340' },
  ];
  return (
    <Card className="p-5">
      <SectionTitle>Items</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        {items.map(({ k, icon: I, color }) => (
          <div key={k} className="rounded-2xl bg-surface-2 p-3 text-center" title={ITEMS[k].desc}>
            <I size={20} className="mx-auto" style={{ color }} />
            <div className="mt-1.5 font-display text-xl font-bold tabular"><AnimatedNumber value={inventory[k]} /></div>
            <div className="text-[11px] text-ink-3">{ITEMS[k].label}</div>
          </div>
        ))}
      </div>
      <Button className="mt-3 w-full" variant={boosted ? 'soft' : 'primary'} disabled={boosted || inventory.boost < 1} onClick={useBoost}>
        <Zap size={16} /> {boosted ? 'Boost active today' : 'Activate XP Boost'}
      </Button>
      <p className="mt-3 text-xs leading-relaxed text-ink-3">Freezes and shields are used automatically when you miss a day. Earn more by levelling up.</p>
    </Card>
  );
}
