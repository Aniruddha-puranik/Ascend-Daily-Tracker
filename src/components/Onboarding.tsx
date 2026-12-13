import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { CATEGORIES, PACKS } from '../lib/data';
import { celebrate, play } from '../lib/fx';
import { useStore } from '../store';
import { Button, Emblem, cx, spring } from './ui';

export function Onboarding() {
  const finish = useStore((s) => s.finishOnboarding);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [name, setName] = useState('');
  const [packs, setPacks] = useState<string[]>(['morning']);
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n); };

  const done = () => {
    play('levelup');
    celebrate(true);
    finish(name, packs);
  };

  const steps = [
    <div key="0" className="text-center">
      <motion.div className="mx-auto w-fit" initial={{ rotate: -90, scale: 0.4 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14 }}>
        <Emblem sides={3} level={0} size={120} />
      </motion.div>
      <h1 className="mt-8 font-display text-4xl font-bold tracking-tight sm:text-5xl">Level up your days.</h1>
      <p className="mx-auto mt-4 max-w-sm text-[15px] text-ink-2">
        Build habits, earn XP and climb the ranks. Miss a day and you take damage, but there's always a way back.
      </p>
      <Button variant="primary" size="lg" className="mt-10 w-56" onClick={() => go(1)}>Get started <ArrowRight size={18} /></Button>
    </div>,
    <div key="1" className="w-full max-w-md">
      <h2 className="font-display text-3xl font-bold tracking-tight">What should we call you?</h2>
      <p className="mt-2 text-ink-2">Shown on your profile and daily brief.</p>
      <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go(2)} placeholder="Your name"
        className="mt-8 w-full border-b-2 border-line bg-transparent pb-3 font-display text-3xl font-semibold outline-none placeholder:text-ink-3 focus:border-accent" />
    </div>,
    <div key="2" className="w-full max-w-2xl">
      <h2 className="font-display text-3xl font-bold tracking-tight">Pick a starting set</h2>
      <p className="mt-2 text-ink-2">Choose any number. You can edit or remove everything later.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {PACKS.map((p, i) => {
          const on = packs.includes(p.id);
          const C = CATEGORIES[p.category];
          return (
            <motion.button key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.05 }} whileTap={{ scale: 0.97 }}
              onClick={() => setPacks((x) => (on ? x.filter((y) => y !== p.id) : [...x, p.id]))}
              className={cx('relative flex items-start gap-3 rounded-3xl border p-4 text-left transition-colors', on ? 'border-accent bg-accent/8' : 'border-line bg-surface hover:border-ink-3/40')}>
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl" style={{ background: `${C.color}22`, color: C.color }}><C.icon size={19} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{p.name}</span>
                <span className="mt-0.5 block text-[13px] text-ink-2">{p.blurb}</span>
                <span className="mt-2 block text-xs text-ink-3">{p.habits.map((h) => h.name).join(' · ')}</span>
              </span>
              <span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2 transition-colors', on ? 'border-accent bg-accent text-accent-ink' : 'border-line')}>
                {on && <Check size={14} strokeWidth={3} />}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>,
  ];

  return (
    <div className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-bg">
      <div className="pt-safe flex items-center justify-between p-4">
        {step > 0 ? <Button variant="ghost" size="sm" onClick={() => go(step - 1)}><ArrowLeft size={16} /> Back</Button> : <span />}
        <div className="flex gap-1.5">
          {[0, 1, 2].map((i) => <motion.span key={i} className="h-1.5 rounded-full bg-accent" animate={{ width: i === step ? 24 : 6, opacity: i <= step ? 1 : 0.25 }} transition={spring} />)}
        </div>
        <span className="w-16" />
      </div>
      <div className="relative flex flex-1 items-center justify-center p-6">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={step} custom={dir} className="flex w-full justify-center"
            variants={{ in: (d: number) => ({ opacity: 0, x: d * 40 }), c: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: d * -40 }) }}
            initial="in" animate="c" exit="out" transition={{ type: 'spring', stiffness: 300, damping: 32 }}>
            {steps[step]}
          </motion.div>
        </AnimatePresence>
      </div>
      {step > 0 && (
        <div className="pb-safe flex justify-center p-6">
          {step === 1 ? (
            <Button variant="primary" size="lg" className="w-56" onClick={() => go(2)}>{name.trim() ? 'Continue' : 'Skip'} <ArrowRight size={18} /></Button>
          ) : (
            <Button variant="primary" size="lg" className="w-56" onClick={done}>
              {packs.length ? `Start with ${PACKS.filter((p) => packs.includes(p.id)).reduce((n, p) => n + p.habits.length, 0)} habits` : 'Start empty'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
