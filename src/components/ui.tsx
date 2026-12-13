import { AnimatePresence, motion, useDragControls, useSpring, useTransform } from 'motion/react';
import { X } from 'lucide-react';
import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useMedia } from '../lib/hooks';

export const spring = { type: 'spring', stiffness: 420, damping: 34 } as const;
export const softSpring = { type: 'spring', stiffness: 220, damping: 28 } as const;

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

/* ── Card ── */
export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx('rounded-3xl border border-line bg-surface', className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3 px-1">
      <h2 className="font-display text-[15px] font-semibold tracking-tight text-ink">{children}</h2>
      {action}
    </div>
  );
}

/* ── Button ── */
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'soft' | 'danger'; size?: 'sm' | 'md' | 'lg' };
export function Button({ variant = 'soft', size = 'md', className, children, ...rest }: BtnProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      transition={spring}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-2xl font-medium transition-colors disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' && 'h-9 px-3 text-[13px]',
        size === 'md' && 'h-11 px-4 text-sm',
        size === 'lg' && 'h-13 px-6 text-[15px]',
        variant === 'primary' && 'bg-accent text-accent-ink hover:brightness-105',
        variant === 'soft' && 'bg-surface-2 text-ink hover:bg-line',
        variant === 'ghost' && 'text-ink-2 hover:bg-surface-2 hover:text-ink',
        variant === 'danger' && 'bg-hp/12 text-hp hover:bg-hp/20',
        className,
      )}
      {...(rest as object)}
    >
      {children}
    </motion.button>
  );
}

export function IconButton({ label, className, children, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <motion.button
      whileTap={{ scale: 0.9 }}
      transition={spring}
      aria-label={label}
      title={label}
      className={cx('grid size-10 place-items-center rounded-2xl text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink', className)}
      {...(rest as object)}
    >
      {children}
    </motion.button>
  );
}

/* ── Segmented control with sliding highlight ── */
export function Segmented<T extends string>({ value, onChange, options, className, size = 'md' }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string; size?: 'sm' | 'md';
}) {
  const id = useId();
  return (
    <div role="radiogroup" className={cx('flex rounded-2xl bg-surface-2 p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx('relative flex-1 rounded-xl px-3 font-medium transition-colors', size === 'sm' ? 'h-8 text-xs' : 'h-9 text-[13px]', value === o.value ? 'text-ink' : 'text-ink-3 hover:text-ink-2')}
        >
          {value === o.value && <motion.span layoutId={id} transition={spring} className="absolute inset-0 rounded-xl bg-surface shadow-sm ring-1 ring-line" />}
          <span className="relative z-10 inline-flex items-center justify-center gap-1.5">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ── Switch ── */
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-surface-2 ring-1 ring-line')}
    >
      <motion.span layout transition={spring} className={cx('absolute top-1 size-5 rounded-full shadow', checked ? 'right-1 bg-accent-ink' : 'left-1 bg-ink-3')} />
    </button>
  );
}

/* ── Animated number ── */
export function AnimatedNumber({ value, className, from }: { value: number; className?: string; from?: number }) {
  const mv = useSpring(from ?? value, { stiffness: 90, damping: 20 });
  const text = useTransform(mv, (v) => Math.round(v).toLocaleString());
  useEffect(() => mv.set(value), [mv, value]);
  return <motion.span className={cx('tabular', className)}>{text}</motion.span>;
}

/* ── Progress ring ── */
export function Ring({ value, size = 44, stroke = 4, color = 'var(--accent)', track = 'var(--line)', children, className }: {
  value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode; className?: string;
}) {
  const r = (size - stroke) / 2;
  return (
    <div className={cx('relative grid shrink-0 place-items-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: Math.max(0.0001, Math.min(1, value)), opacity: value > 0 ? 1 : 0 }}
          transition={softSpring}
        />
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}

/* ── Linear bar ── */
export function Bar({ value, color = 'var(--accent)', className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={cx('h-2 overflow-hidden rounded-full bg-line', className)}>
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} transition={softSpring} />
    </div>
  );
}

/* ── Rank emblem: polygon gains sides as you rank up ── */
export function Emblem({ sides, level, size = 64, className }: { sides: number; level: number; size?: number; className?: string }) {
  const pts = (n: number, r: number, rot = -Math.PI / 2) =>
    Array.from({ length: n }, (_, i) => {
      const a = rot + (i * 2 * Math.PI) / n;
      return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
    }).join(' ');
  return (
    <motion.div className={cx('relative grid shrink-0 place-items-center', className)} style={{ width: size, height: size }} whileHover={{ rotate: 8 }} transition={softSpring}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
        <polygon points={pts(sides, 46)} fill="var(--accent)" opacity={0.14} />
        <polygon points={pts(sides, 46)} fill="none" stroke="var(--accent)" strokeWidth={3} strokeLinejoin="round" />
        <polygon points={pts(sides, 34, -Math.PI / 2 + Math.PI / sides)} fill="none" stroke="var(--accent)" strokeWidth={1.5} opacity={0.45} strokeLinejoin="round" />
      </svg>
      <span className="relative font-display font-bold tabular text-ink" style={{ fontSize: size * 0.3 }}>{level}</span>
    </motion.div>
  );
}

/* ── Sheet: bottom sheet on phones, dialog on larger screens ── */
export function Sheet({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const desktop = useMedia('(min-width: 640px)');
  const controls = useDragControls();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <motion.div className="absolute inset-0 bg-black/55 backdrop-blur-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-line bg-surface shadow-2xl sm:max-w-lg sm:rounded-[28px]"
            initial={desktop ? { opacity: 0, scale: 0.95, y: 16 } : { y: '100%' }}
            animate={desktop ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={desktop ? { opacity: 0, scale: 0.96, y: 10 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            drag={desktop ? false : 'y'}
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, i) => (i.offset.y > 110 || i.velocity.y > 600) && onClose()}
          >
            <div className="touch-none pt-3 sm:hidden" onPointerDown={(e) => controls.start(e)}>
              <div className="mx-auto h-1.5 w-10 rounded-full bg-line" />
            </div>
            <div className="flex items-center justify-between px-5 pt-3 pb-2 sm:pt-5" onPointerDown={(e) => !desktop && controls.start(e)}>
              <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
              <IconButton label="Close" onClick={onClose} className="-mr-2">
                <X size={18} />
              </IconButton>
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
            {footer && <div className="border-t border-line px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
