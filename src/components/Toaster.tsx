import { AnimatePresence, motion } from 'motion/react';
import { Flame, Heart, Info, Shield, Trophy, Zap } from 'lucide-react';
import { useEvents, type Toast } from '../store';
import { cx } from './ui';

const ICONS = { xp: Zap, hp: Heart, item: Shield, trophy: Trophy, streak: Flame, info: Info };
const TONES: Record<Toast['tone'], string> = {
  default: 'text-ink-2 bg-surface-2',
  success: 'text-accent-ink bg-accent',
  danger: 'text-white bg-hp',
  accent: 'text-accent-ink bg-accent',
};

export function Toaster() {
  const { toasts, dismiss } = useEvents();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-0 z-[80] flex flex-col items-center gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:inset-x-auto sm:top-auto sm:right-0 sm:bottom-0 sm:items-end sm:p-6">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon = ICONS[t.kind ?? 'info'];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.6}
              onDragEnd={(_, i) => Math.abs(i.offset.x) > 80 && dismiss(t.id)}
              className="pointer-events-auto flex w-full max-w-sm cursor-grab items-center gap-3 rounded-2xl border border-line bg-surface/95 p-3 pr-4 shadow-xl backdrop-blur-xl"
            >
              <span className={cx('grid size-9 shrink-0 place-items-center rounded-xl', TONES[t.tone])}>
                <Icon size={17} />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold">{t.title}</div>
                {t.body && <div className="truncate text-xs text-ink-2">{t.body}</div>}
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
