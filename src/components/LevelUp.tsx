import { AnimatePresence, motion } from 'motion/react';
import { ITEMS, rankFor } from '../lib/game';
import { useEvents } from '../store';
import { Button, Emblem } from './ui';

export function LevelUp() {
  const { levelUp, setLevelUp } = useEvents();
  const rank = levelUp ? rankFor(levelUp.level) : null;
  return (
    <AnimatePresence>
      {levelUp && rank && (
        <div className="fixed inset-0 z-[75] grid place-items-center p-6" role="dialog" aria-modal="true" aria-label={`Level ${levelUp.level}`}>
          <motion.div className="absolute inset-0 bg-black/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setLevelUp(null)} />
          <motion.div
            className="relative w-full max-w-sm overflow-hidden rounded-[32px] border border-line bg-surface px-6 pt-10 pb-6 text-center shadow-2xl"
            initial={{ scale: 0.7, opacity: 0, y: 40 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
          >
            {/* slow rotating rays */}
            <motion.div
              aria-hidden
              className="absolute top-[-60%] left-1/2 size-[170%] -translate-x-1/2 opacity-25"
              style={{ background: 'repeating-conic-gradient(from 0deg, var(--accent) 0deg 6deg, transparent 6deg 24deg)', maskImage: 'radial-gradient(circle, black 15%, transparent 55%)' }}
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
            />
            <motion.div className="relative mx-auto w-fit" initial={{ rotate: -120, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 14, delay: 0.1 }}>
              <Emblem sides={rank.sides} level={levelUp.level} size={128} />
            </motion.div>
            <motion.div className="relative" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
              <div className="mt-6 text-sm font-medium text-accent-fg">{levelUp.rankUp ? 'New rank reached' : 'Level up'}</div>
              <div className="mt-1 font-display text-4xl font-bold tracking-tight">{levelUp.rankUp ? rank.name : `Level ${levelUp.level}`}</div>
              <p className="mt-2 text-sm text-ink-2">{levelUp.rankUp ? `You are now level ${levelUp.level}.` : `Keep going — ${rank.name} suits you.`}</p>
            </motion.div>
            {levelUp.items.length > 0 && (
              <motion.div className="relative mt-5 space-y-2" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.12, delayChildren: 0.55 } } }}>
                {levelUp.items.map((i, n) => (
                  <motion.div key={n} variants={{ h: { opacity: 0, x: -16 }, s: { opacity: 1, x: 0 } }} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3 text-left">
                    <span className="grid size-9 place-items-center rounded-xl bg-accent font-display text-sm font-bold text-accent-ink">+1</span>
                    <div>
                      <div className="text-sm font-semibold">{ITEMS[i].label}</div>
                      <div className="text-xs text-ink-3">{ITEMS[i].desc}</div>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
            <Button variant="primary" size="lg" className="relative mt-6 w-full" onClick={() => setLevelUp(null)}>Continue</Button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
