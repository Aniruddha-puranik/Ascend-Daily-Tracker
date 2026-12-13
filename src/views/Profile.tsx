import { motion } from 'motion/react';
import { Download, Lock, Monitor, Moon, Smartphone, Sun, Trophy, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AnimatedNumber, Bar, Button, Card, Emblem, SectionTitle, Segmented, Sheet, Switch, cx, spring } from '../components/ui';
import { ACCENTS } from '../lib/data';
import { fmt } from '../lib/dates';
import { ACHIEVEMENTS, ITEMS, RANKS, levelInfo, nextRank, rankFor } from '../lib/game';
import { exportData, useEvents, useStore } from '../store';

type InstallEvent = Event & { prompt: () => Promise<void> };
let deferredInstall: InstallEvent | null = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e as InstallEvent; });

export function Profile() {
  const store = useStore();
  const toast = useEvents((s) => s.toast);
  const lv = levelInfo(store.xp);
  const rank = rankFor(lv.level);
  const next = nextRank(lv.level);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const roadRef = useRef<HTMLDivElement>(null);
  const [canInstall, setCanInstall] = useState(!!deferredInstall);
  const unlocked = Object.keys(store.achievements).length;

  useEffect(() => {
    const on = () => setCanInstall(true);
    window.addEventListener('beforeinstallprompt', on);
    roadRef.current?.querySelector('[data-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);

  const download = () => {
    const blob = new Blob([exportData()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ascend-backup-${store.today()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const upload = async (f?: File) => {
    if (!f) return;
    const ok = store.importData(await f.text());
    toast(ok ? { title: 'Backup restored', tone: 'success', kind: 'info' } : { title: 'That file is not an Ascend backup', tone: 'danger', kind: 'info' });
  };

  return (
    <div>
      {/* identity */}
      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-32 -left-20 size-80 rounded-full bg-accent opacity-[0.08] blur-3xl" />
        <div className="relative flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <Emblem sides={rank.sides} level={lv.level} size={112} />
          <div className="w-full min-w-0 flex-1">
            <input value={store.name} onChange={(e) => store.setName(e.target.value)} placeholder="Your name" aria-label="Your name"
              className="w-full bg-transparent text-center font-display text-3xl font-bold tracking-tight outline-none placeholder:text-ink-3 sm:text-left" />
            <div className="mt-1 text-sm text-ink-2">{rank.name} · Level {lv.level} · {store.xp.toLocaleString()} total XP</div>
            <Bar value={lv.pct} className="mt-4" />
            <div className="mt-2 flex justify-between text-xs text-ink-3">
              <span><AnimatedNumber value={lv.need - lv.into} /> XP to level {lv.level + 1}</span>
              {next && <span>{next.name} at level {next.level}</span>}
            </div>
          </div>
        </div>
      </Card>

      {/* rank road */}
      <section className="mt-8">
        <SectionTitle>Rank path</SectionTitle>
        <div ref={roadRef} className="no-scrollbar -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="flex w-max gap-3 pb-1">
            {RANKS.map((r, i) => {
              const reached = lv.level >= r.level;
              const current = r === rank;
              return (
                <motion.div key={r.name} data-current={current || undefined} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.04 }}
                  className={cx('w-32 shrink-0 rounded-3xl border p-4 text-center', current ? 'border-accent bg-accent/8' : 'border-line bg-surface', !reached && 'opacity-50')}>
                  <div className="mx-auto w-fit">{reached ? <Emblem sides={r.sides} level={r.level} size={52} /> : <div className="grid size-[52px] place-items-center rounded-full bg-surface-2"><Lock size={18} className="text-ink-3" /></div>}</div>
                  <div className="mt-3 text-sm font-semibold">{r.name}</div>
                  <div className="text-xs text-ink-3">Level {r.level}</div>
                  {r.reward && <div className="mt-2 text-[11px] text-ink-2">+ {ITEMS[r.reward].label}</div>}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* achievements */}
      <section className="mt-8">
        <SectionTitle action={<span className="text-xs text-ink-3">{unlocked}/{ACHIEVEMENTS.length}</span>}>Achievements</SectionTitle>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {ACHIEVEMENTS.map((a, i) => {
            const at = store.achievements[a.id];
            return (
              <motion.div key={a.id} initial={{ opacity: 0, scale: 0.94 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ ...spring, delay: (i % 8) * 0.03 }}
                className={cx('rounded-3xl border p-4', at ? 'border-line bg-surface' : 'border-dashed border-line')}>
                <span className={cx('grid size-9 place-items-center rounded-xl', at ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink-3')}>
                  {at ? <Trophy size={17} /> : <Lock size={15} />}
                </span>
                <div className={cx('mt-3 text-sm font-semibold', !at && 'text-ink-2')}>{a.name}</div>
                <div className="mt-0.5 text-xs text-ink-3">{a.desc}</div>
                {at && <div className="mt-2 text-[11px] text-accent-fg">{fmt(at, { month: 'short', day: 'numeric' })}</div>}
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* settings */}
      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card className="divide-y divide-line">
          <Row title="Theme">
            <Segmented size="sm" value={store.settings.theme} onChange={(theme) => store.setSettings({ theme })}
              options={[{ value: 'light', label: <Sun size={14} /> }, { value: 'dark', label: <Moon size={14} /> }, { value: 'system', label: <Monitor size={14} /> }]} className="w-36" />
          </Row>
          <Row title="Accent">
            <div className="flex gap-2">
              {ACCENTS.map((a) => (
                <motion.button key={a.id} whileTap={{ scale: 0.85 }} onClick={() => store.setSettings({ accent: a.id })} aria-label={a.label} aria-pressed={store.settings.accent === a.id}
                  className="relative grid size-8 place-items-center rounded-full" style={{ background: a.hex }}>
                  {store.settings.accent === a.id && <motion.span layoutId="accent-ring" transition={spring} className="absolute -inset-1 rounded-full border-2 border-ink" />}
                </motion.button>
              ))}
            </div>
          </Row>
          <Row title="New day starts at" desc="Late nights count toward the previous day">
            <select value={store.settings.dayStartHour} onChange={(e) => store.setSettings({ dayStartHour: Number(e.target.value) })}
              className="h-9 rounded-xl border border-line bg-surface-2 px-3 text-sm outline-none">
              {[0, 2, 3, 4, 5, 6].map((h) => <option key={h} value={h}>{h === 0 ? 'Midnight' : `${h}:00 AM`}</option>)}
            </select>
          </Row>
          <Row title="Sound effects"><Switch label="Sound effects" checked={store.settings.sound} onChange={(sound) => store.setSettings({ sound })} /></Row>
          <Row title="Haptics" desc="Vibration on supported phones"><Switch label="Haptics" checked={store.settings.haptics} onChange={(haptics) => store.setSettings({ haptics })} /></Row>
        </Card>

        <Card className="divide-y divide-line">
          <Row title="Back up your data" desc="Everything is stored on this device only">
            <Button size="sm" onClick={download}><Download size={15} /> Export</Button>
          </Row>
          <Row title="Restore a backup">
            <Button size="sm" onClick={() => fileRef.current?.click()}><Upload size={15} /> Import</Button>
            <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
          </Row>
          {canInstall && (
            <Row title="Install the app" desc="Add Ascend to your home screen">
              <Button size="sm" variant="primary" onClick={async () => { await deferredInstall?.prompt(); deferredInstall = null; setCanInstall(false); }}><Smartphone size={15} /> Install</Button>
            </Row>
          )}
          <Row title="Keyboard" desc="Ctrl K or / opens commands">
            <kbd className="rounded-lg border border-line px-2 py-1 text-xs text-ink-3">Ctrl K</kbd>
          </Row>
          <Row title="Reset everything" desc="Deletes all habits and progress">
            <Button size="sm" variant="danger" onClick={() => setConfirmReset(true)}>Reset</Button>
          </Row>
        </Card>
      </section>

      <Sheet open={confirmReset} onClose={() => setConfirmReset(false)} title="Reset all progress?"
        footer={<div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setConfirmReset(false)}>Cancel</Button><Button variant="danger" onClick={() => { store.reset(); setConfirmReset(false); }}>Delete everything</Button></div>}>
        <p className="text-sm text-ink-2">This removes every habit, log, level and achievement on this device. It can't be undone. Export a backup first if you might want it back.</p>
      </Sheet>
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <div className="text-sm font-medium">{title}</div>
        {desc && <div className="mt-0.5 text-xs text-ink-3">{desc}</div>}
      </div>
      {children}
    </div>
  );
}
