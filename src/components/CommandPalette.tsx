import { AnimatePresence, motion } from 'motion/react';
import { ChartNoAxesColumn, Check, House, ListChecks, Moon, Plus, Search, Sun, Timer, UserRound, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CATEGORIES } from '../lib/data';
import { isDone, isScheduled } from '../lib/game';
import { useStore } from '../store';
import { useUI } from '../uiStore';
import { cx, spring } from './ui';

interface Cmd { id: string; label: string; hint?: string; icon: ReactNode; run: () => void; group: string }

export function CommandPalette() {
  const { palette, setPalette, go, openEditor, openFocus } = useUI();
  const store = useStore();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /input|textarea|select/i.test((e.target as HTMLElement)?.tagName ?? '');
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setPalette(!useUI.getState().palette);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setPalette]);

  useEffect(() => { if (palette) { setQ(''); setSel(0); } }, [palette]);

  const today = store.today();
  const cmds = useMemo<Cmd[]>(() => {
    const dark = document.documentElement.classList.contains('dark');
    const list: Cmd[] = [
      ...store.habits.filter((h) => isScheduled(h, today)).map((h) => {
        const done = isDone(h, store.logs[today]?.[h.id]);
        return { id: 'h' + h.id, group: 'Today', label: done ? `Undo “${h.name}”` : `Complete “${h.name}”`, hint: CATEGORIES[h.category].label,
          icon: <Check size={16} style={{ color: CATEGORIES[h.category].color }} />, run: () => store.toggle(h.id) };
      }),
      { id: 'new', group: 'Actions', label: 'New habit', icon: <Plus size={16} />, hint: 'N', run: () => openEditor() },
      { id: 'focus', group: 'Actions', label: 'Start focus session', icon: <Timer size={16} />, hint: 'F', run: () => openFocus() },
      { id: 'theme', group: 'Actions', label: dark ? 'Switch to light theme' : 'Switch to dark theme', icon: dark ? <Sun size={16} /> : <Moon size={16} />, run: () => store.setSettings({ theme: dark ? 'light' : 'dark' }) },
      ...(store.inventory.boost > 0 && store.boostDay !== today ? [{ id: 'boost', group: 'Actions', label: 'Activate XP Boost', icon: <Zap size={16} />, run: store.useBoost }] : []),
      { id: 'g-today', group: 'Go to', label: 'Today', icon: <House size={16} />, hint: '1', run: () => go('today') },
      { id: 'g-habits', group: 'Go to', label: 'Habits', icon: <ListChecks size={16} />, hint: '2', run: () => go('habits') },
      { id: 'g-stats', group: 'Go to', label: 'Stats', icon: <ChartNoAxesColumn size={16} />, hint: '3', run: () => go('stats') },
      { id: 'g-profile', group: 'Go to', label: 'Profile', icon: <UserRound size={16} />, hint: '4', run: () => go('profile') },
    ];
    const term = q.trim().toLowerCase();
    return term ? list.filter((c) => c.label.toLowerCase().includes(term) || c.group.toLowerCase().includes(term)) : list;
  }, [store, today, q, go, openEditor, openFocus]);

  useEffect(() => setSel(0), [q]);
  useEffect(() => { listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: 'nearest' }); }, [sel]);

  const run = (c?: Cmd) => { if (!c) return; setPalette(false); setTimeout(c.run, 120); };

  let lastGroup = '';
  return (
    <AnimatePresence>
      {palette && (
        <div className="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-[12vh]">
          <motion.div className="absolute inset-0 bg-black/50 backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPalette(false)} />
          <motion.div
            role="dialog" aria-label="Command palette"
            className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-line bg-surface shadow-2xl"
            initial={{ opacity: 0, scale: 0.96, y: -12 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: -8 }} transition={spring}
          >
            <div className="flex items-center gap-3 border-b border-line px-5">
              <Search size={18} className="text-ink-3" />
              <input
                autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search actions and habits…" aria-label="Search commands"
                className="h-14 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-3"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(cmds.length - 1, s + 1)); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
                  if (e.key === 'Enter') run(cmds[sel]);
                  if (e.key === 'Escape') setPalette(false);
                }}
              />
              <kbd className="rounded-lg border border-line px-1.5 py-0.5 text-[11px] text-ink-3">esc</kbd>
            </div>
            <div ref={listRef} className="max-h-[50vh] overflow-y-auto p-2">
              {cmds.length === 0 && <div className="px-4 py-8 text-center text-sm text-ink-3">Nothing matches “{q}”</div>}
              {cmds.map((c, i) => {
                const header = c.group !== lastGroup ? (lastGroup = c.group) : null;
                return (
                  <div key={c.id}>
                    {header && <div className="px-3 pt-3 pb-1.5 text-xs font-medium text-ink-3">{header}</div>}
                    <button data-i={i} onMouseMove={() => setSel(i)} onClick={() => run(c)}
                      className={cx('relative flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm', sel === i ? 'text-ink' : 'text-ink-2')}>
                      {sel === i && <motion.span layoutId="cmd-sel" transition={spring} className="absolute inset-0 rounded-2xl bg-surface-2" />}
                      <span className="relative grid size-8 place-items-center rounded-xl bg-surface-2 ring-1 ring-line">{c.icon}</span>
                      <span className="relative flex-1 truncate">{c.label}</span>
                      {c.hint && <span className="relative text-xs text-ink-3">{c.hint}</span>}
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
