import { AnimatePresence, motion } from 'motion/react';
import { ChartNoAxesColumn, Command, House, ListChecks, Plus, Timer, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { levelInfo, rankFor } from '../lib/game';
import { useStore } from '../store';
import { useUI, type View } from '../uiStore';
import { AnimatedNumber, Bar, Emblem, cx, spring } from './ui';

const NAV: { id: View; label: string; icon: typeof House }[] = [
  { id: 'today', label: 'Today', icon: House },
  { id: 'habits', label: 'Habits', icon: ListChecks },
  { id: 'stats', label: 'Stats', icon: ChartNoAxesColumn },
  { id: 'profile', label: 'Profile', icon: UserRound },
];

export function Shell({ children }: { children: ReactNode }) {
  const { view, go, openEditor, openFocus, setPalette } = useUI();
  const xp = useStore((s) => s.xp);
  const name = useStore((s) => s.name);
  const lv = levelInfo(xp);
  const rank = rankFor(lv.level);

  return (
    <div className="min-h-dvh md:pl-[84px] lg:pl-[260px]">
      {/* Sidebar: icons on tablets, full on desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[84px] flex-col border-r border-line bg-bg/80 px-3 py-6 backdrop-blur-xl md:flex lg:w-[260px] lg:px-5">
        <div className="flex items-center gap-2.5 px-2 lg:px-3">
          <Logo />
          <span className="hidden font-display text-xl font-bold tracking-tight lg:block">Ascend</span>
        </div>

        <nav className="mt-10 flex flex-col gap-1" aria-label="Main">
          {NAV.map((n) => {
            const on = view === n.id;
            return (
              <button key={n.id} onClick={() => go(n.id)} aria-current={on ? 'page' : undefined} title={n.label}
                className={cx('relative flex h-12 items-center justify-center gap-3 rounded-2xl px-3 text-[15px] font-medium transition-colors lg:justify-start', on ? 'text-ink' : 'text-ink-3 hover:text-ink-2')}>
                {on && <motion.span layoutId="side-pill" transition={spring} className="absolute inset-0 rounded-2xl bg-surface-2" />}
                <n.icon size={20} className="relative" strokeWidth={on ? 2.4 : 2} />
                <span className="relative hidden lg:inline">{n.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-6 flex flex-col gap-2">
          <SideAction icon={<Plus size={20} />} label="New habit" onClick={() => openEditor()} primary />
          <SideAction icon={<Timer size={20} />} label="Focus" onClick={() => openFocus()} />
          <SideAction icon={<Command size={18} />} label="Commands" hint="Ctrl K" onClick={() => setPalette(true)} />
        </div>

        <button onClick={() => go('profile')} className="mt-auto flex items-center gap-3 rounded-3xl p-2 text-left transition-colors hover:bg-surface-2 lg:border lg:border-line lg:p-3">
          <Emblem sides={rank.sides} level={lv.level} size={44} />
          <div className="hidden min-w-0 flex-1 lg:block">
            <div className="truncate text-sm font-semibold">{name || 'Adventurer'}</div>
            <div className="text-xs text-ink-3">{rank.name} · <AnimatedNumber value={lv.into} />/{lv.need} XP</div>
            <Bar value={lv.pct} className="mt-2 h-1.5" />
          </div>
        </button>
      </aside>

      <main className="mx-auto w-full max-w-[1280px] px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-32 sm:px-6 md:pb-12 lg:px-10 lg:pt-10">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={view} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
            {children}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Mobile: floating add button + bottom bar */}
      <motion.button
        onClick={() => openEditor()}
        whileTap={{ scale: 0.9 }}
        aria-label="New habit"
        className="fixed right-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-2xl bg-accent text-accent-ink shadow-lg shadow-black/30 md:hidden"
      >
        <Plus size={24} strokeWidth={2.5} />
      </motion.button>
      <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/85 backdrop-blur-xl md:hidden">
        <div className="mx-auto flex max-w-md items-stretch justify-around px-2 pt-1.5 pb-1.5">
          {NAV.map((n) => {
            const on = view === n.id;
            return (
              <button key={n.id} onClick={() => go(n.id)} aria-current={on ? 'page' : undefined}
                className={cx('relative flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium', on ? 'text-ink' : 'text-ink-3')}>
                {on && <motion.span layoutId="bottom-pill" transition={spring} className="absolute top-1 h-8 w-14 rounded-full bg-surface-2" />}
                <motion.span className="relative" animate={{ y: on ? -1 : 0, scale: on ? 1.08 : 1 }} transition={spring}>
                  <n.icon size={21} strokeWidth={on ? 2.4 : 2} />
                </motion.span>
                <span className="relative">{n.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function SideAction({ icon, label, hint, onClick, primary }: { icon: ReactNode; label: string; hint?: string; onClick: () => void; primary?: boolean }) {
  return (
    <motion.button whileTap={{ scale: 0.96 }} onClick={onClick} title={label}
      className={cx('flex h-12 items-center justify-center gap-3 rounded-2xl px-3 text-[15px] font-medium transition-colors lg:justify-start',
        primary ? 'bg-accent text-accent-ink hover:brightness-105' : 'text-ink-2 hover:bg-surface-2 hover:text-ink')}>
      {icon}
      <span className="hidden flex-1 text-left lg:inline">{label}</span>
      {hint && <kbd className="hidden rounded-md border border-line px-1.5 text-[10px] text-ink-3 lg:inline">{hint}</kbd>}
    </motion.button>
  );
}

export function Logo({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
      <rect width="512" height="512" rx="120" fill="var(--surface-2)" />
      <path d="M256 112 400 376H112Z" fill="none" stroke="var(--accent)" strokeWidth="40" strokeLinejoin="round" />
      <path d="M256 236 310 336H202Z" fill="var(--accent)" />
    </svg>
  );
}
