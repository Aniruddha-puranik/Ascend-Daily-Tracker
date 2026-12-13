import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addDays, daysBetween, logicalToday, type DayKey } from './lib/dates';
import { PACKS, RECOVERY_POOL } from './lib/data';
import {
  ACHIEVEMENTS, PERFECT_DAY_XP, isDone, isScheduled, levelInfo, rankFor, xpFor,
} from './lib/game';
import { migrateLegacy } from './lib/migrate';
import type { Habit, HabitDraft, ItemKind, Mood, PersistedState, RecoveryQuest, Settings } from './lib/types';
import { buzz, celebrate, play } from './lib/fx';

/* ── Transient UI events (not persisted) ────────────── */
export type ToastTone = 'default' | 'success' | 'danger' | 'accent';
export interface Toast { id: number; title: string; body?: string; tone: ToastTone; kind?: 'xp' | 'hp' | 'item' | 'trophy' | 'streak' | 'info' }
export interface LevelUpEvent { level: number; rankName: string; rankUp: boolean; items: ItemKind[] }

interface EventsState {
  toasts: Toast[];
  levelUp: LevelUpEvent | null;
  toast: (t: Omit<Toast, 'id' | 'tone'> & { tone?: ToastTone }) => void;
  dismiss: (id: number) => void;
  setLevelUp: (e: LevelUpEvent | null) => void;
}
let toastId = 1;
export const useEvents = create<EventsState>((set) => ({
  toasts: [],
  levelUp: null,
  toast: (t) => {
    const id = toastId++;
    set((s) => ({ toasts: [...s.toasts.slice(-3), { tone: 'default', ...t, id }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 3800);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
  setLevelUp: (levelUp) => set({ levelUp }),
}));
const toast = (t: Parameters<EventsState['toast']>[0]) => useEvents.getState().toast(t);

/* ── Persisted game state ───────────────────────────── */
const uid = () => (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)) as string;

export const DEFAULT_SETTINGS: Settings = { theme: 'dark', accent: 'lime', dayStartHour: 4, sound: true, haptics: true };

function freshState(): PersistedState {
  return {
    version: 2,
    name: '',
    onboarded: false,
    startedAt: null,
    habits: [],
    logs: {},
    awarded: {},
    xp: 0,
    hp: 100,
    streak: { current: 0, best: 0 },
    lastEvaluated: null,
    recovery: [],
    inventory: { freeze: 1, shield: 0, boost: 0 },
    boostDay: null,
    moods: {},
    achievements: {},
    focus: { minutes: 0, sessions: 0 },
    stats: { completions: 0, perfectDays: 0, recoveries: 0, xpEarned: 0 },
    settings: DEFAULT_SETTINGS,
  };
}

const STORAGE_KEY = 'ascend:v2';
function initialState(): PersistedState {
  const base = freshState();
  if (localStorage.getItem(STORAGE_KEY)) return base; // persist middleware will hydrate
  return migrateLegacy(base) ?? base;
}

interface Actions {
  today: () => DayKey;
  setProgress: (habitId: string, value: number) => number;
  toggle: (habitId: string) => number;
  addHabit: (d: HabitDraft) => string;
  updateHabit: (id: string, patch: Partial<HabitDraft>) => void;
  archiveHabit: (id: string, archived: boolean) => void;
  deleteHabit: (id: string) => void;
  reorderHabits: (ids: string[]) => void;
  addPack: (packId: string) => number;
  finishOnboarding: (name: string, packIds: string[]) => void;
  completeRecovery: (id: string) => void;
  skipRecovery: (id: string) => void;
  useBoost: () => void;
  logFocus: (minutes: number, habitId?: string) => void;
  setMood: (m: Mood) => void;
  setName: (n: string) => void;
  setSettings: (p: Partial<Settings>) => void;
  evaluate: () => void;
  importData: (json: string) => boolean;
  reset: () => void;
}

export type Store = PersistedState & Actions;

export const useStore = create<Store>()(
  persist(
    (set, get) => {
      /** Applies an XP change, handling level-ups and their rewards. */
      const applyXp = (s: PersistedState, delta: number): Partial<PersistedState> => {
        const before = levelInfo(s.xp).level;
        const xp = Math.max(0, s.xp + delta);
        const after = levelInfo(xp).level;
        const patch: Partial<PersistedState> = { xp, stats: { ...s.stats, xpEarned: s.stats.xpEarned + Math.max(0, delta) } };
        if (after > before) {
          const items: ItemKind[] = [];
          let rankUp = false;
          for (let l = before + 1; l <= after; l++) {
            const r = rankFor(l);
            if (r.level === l) {
              rankUp = true;
              if (r.reward) items.push(r.reward);
            } else if (l % 4 === 0) items.push('freeze');
          }
          const inv = { ...s.inventory };
          items.forEach((i) => inv[i]++);
          patch.inventory = inv;
          setTimeout(() => {
            play('levelup');
            buzz([30, 40, 60]);
            celebrate(true);
            useEvents.getState().setLevelUp({ level: after, rankName: rankFor(after).name, rankUp, items });
          }, 350);
        }
        return patch;
      };

      const checkAchievements = () => {
        const s = get();
        const day = get().today();
        const unlocked: Record<string, DayKey> = {};
        for (const a of ACHIEVEMENTS) {
          if (!s.achievements[a.id] && a.test(s)) {
            unlocked[a.id] = day;
            setTimeout(() => toast({ title: a.name, body: `Achievement unlocked: ${a.desc}`, tone: 'accent', kind: 'trophy' }), 600);
          }
        }
        if (Object.keys(unlocked).length) set({ achievements: { ...s.achievements, ...unlocked } });
      };

      return {
        ...initialState(),

        today: () => logicalToday(get().settings.dayStartHour),

        setProgress: (habitId, raw) => {
          const s = get();
          const day = s.today();
          const h = s.habits.find((x) => x.id === habitId);
          if (!h) return 0;
          const value = Math.max(0, Math.round(raw * 100) / 100);
          const old = s.logs[day]?.[habitId] ?? 0;
          const wasDone = isDone(h, old);
          const nowDone = isDone(h, value);

          const logs = { ...s.logs, [day]: { ...s.logs[day], [habitId]: value } };
          const awarded = { ...s.awarded[day] };
          let delta = 0;
          let completions = s.stats.completions;
          let perfectDays = s.stats.perfectDays;
          let hp = s.hp;

          if (!wasDone && nowDone) {
            const gain = xpFor(h, s, day);
            awarded[habitId] = gain;
            delta += gain;
            completions++;
            play('check');
            buzz(14);
          } else if (wasDone && !nowDone) {
            delta -= awarded[habitId] ?? 0;
            delete awarded[habitId];
            completions = Math.max(0, completions - 1);
            play('undo');
          } else if (value > old) {
            play('tick');
          }

          const scheduled = s.habits.filter((x) => isScheduled(x, day));
          const allDone = scheduled.length > 0 && scheduled.every((x) => isDone(x, logs[day]?.[x.id]));
          const hadPerfect = awarded.__perfect != null;
          if (allDone && !hadPerfect) {
            awarded.__perfect = PERFECT_DAY_XP;
            delta += PERFECT_DAY_XP;
            hp = Math.min(100, hp + 5);
            perfectDays++;
            setTimeout(() => {
              play('perfect');
              celebrate();
              toast({ title: 'Perfect day', body: `Everything done. +${PERFECT_DAY_XP} XP bonus, +5 HP`, tone: 'success', kind: 'streak' });
            }, 250);
          } else if (!allDone && hadPerfect) {
            delta -= awarded.__perfect;
            delete awarded.__perfect;
            hp = Math.max(1, hp - 5);
            perfectDays = Math.max(0, perfectDays - 1);
          }

          const base = { ...s, stats: { ...s.stats, completions, perfectDays } };
          set({
            logs,
            awarded: { ...s.awarded, [day]: awarded },
            hp,
            stats: base.stats,
            ...applyXp(base, delta),
          });
          checkAchievements();
          return delta;
        },

        toggle: (habitId) => {
          const s = get();
          const h = s.habits.find((x) => x.id === habitId);
          if (!h) return 0;
          const v = s.logs[s.today()]?.[habitId] ?? 0;
          const goal = h.tracking.kind === 'count' ? h.tracking.target : h.tracking.kind === 'timer' ? h.tracking.minutes : 1;
          return s.setProgress(habitId, isDone(h, v) ? 0 : goal);
        },

        addHabit: (d) => {
          const id = uid();
          const habit: Habit = { ...d, name: d.name.trim().slice(0, 80) || 'New habit', id, createdAt: get().today() };
          set((s) => ({ habits: [...s.habits, habit] }));
          checkAchievements();
          return id;
        },
        updateHabit: (id, patch) => set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)) })),
        archiveHabit: (id, archived) => {
          set((s) => ({ habits: s.habits.map((h) => (h.id === id ? { ...h, archived } : h)) }));
          checkAchievements();
        },
        deleteHabit: (id) => set((s) => ({ habits: s.habits.filter((h) => h.id !== id) })),
        reorderHabits: (ids) =>
          set((s) => {
            const pos = new Map(ids.map((id, i) => [id, i]));
            return { habits: [...s.habits].sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9)) };
          }),

        addPack: (packId) => {
          const pack = PACKS.find((p) => p.id === packId);
          if (!pack) return 0;
          const names = new Set(get().habits.map((h) => h.name.toLowerCase()));
          let n = 0;
          for (const ph of pack.habits) {
            if (names.has(ph.name.toLowerCase())) continue;
            get().addHabit({ ...ph, schedule: ph.schedule ?? { kind: 'daily' } });
            n++;
          }
          return n;
        },

        finishOnboarding: (name, packIds) => {
          packIds.forEach((p) => get().addPack(p));
          set({ name: name.trim().slice(0, 32), onboarded: true, startedAt: get().today(), lastEvaluated: addDays(get().today(), -1) });
        },

        completeRecovery: (id) => {
          const s = get();
          const q = s.recovery.find((r) => r.id === id);
          if (!q) return;
          const base = { ...s, stats: { ...s.stats, recoveries: s.stats.recoveries + 1 } };
          set({ recovery: s.recovery.filter((r) => r.id !== id), hp: Math.min(100, s.hp + 10), stats: base.stats, ...applyXp(base, q.xp) });
          play('check');
          buzz(14);
          toast({ title: 'Recovered', body: `+${q.xp} XP · +10 HP`, tone: 'success', kind: 'hp' });
          checkAchievements();
        },
        skipRecovery: (id) => {
          set((s) => ({ recovery: s.recovery.filter((r) => r.id !== id), hp: Math.max(1, s.hp - 5) }));
          play('damage');
          toast({ title: 'Recovery skipped', body: '-5 HP', tone: 'danger', kind: 'hp' });
        },

        useBoost: () => {
          const s = get();
          const day = s.today();
          if (s.inventory.boost < 1 || s.boostDay === day) return;
          set({ boostDay: day, inventory: { ...s.inventory, boost: s.inventory.boost - 1 } });
          play('perfect');
          toast({ title: 'XP Boost active', body: 'Double XP for the rest of today', tone: 'accent', kind: 'xp' });
        },

        logFocus: (minutes, habitId) => {
          const s = get();
          const m = Math.max(1, Math.round(minutes));
          set({ focus: { minutes: s.focus.minutes + m, sessions: s.focus.sessions + 1 } });
          const h = habitId ? s.habits.find((x) => x.id === habitId) : undefined;
          if (h) {
            const cur = s.logs[s.today()]?.[h.id] ?? 0;
            get().setProgress(h.id, h.tracking.kind === 'timer' ? cur + m : Math.max(cur, 1));
          } else {
            const gain = Math.max(1, Math.round(m * 0.8));
            set(applyXp(get(), gain));
            toast({ title: 'Focus logged', body: `${m} min · +${gain} XP`, tone: 'success', kind: 'xp' });
          }
          checkAchievements();
        },

        setMood: (m) => {
          set((s) => ({ moods: { ...s.moods, [s.today()]: m } }));
          checkAchievements();
        },
        setName: (name) => set({ name: name.slice(0, 32) }),
        setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),

        /** Closes out every finished day since the last visit (at most the last 7). */
        evaluate: () => {
          const s = get();
          const today = s.today();
          if (!s.onboarded) return;
          checkAchievements();
          if (!s.lastEvaluated) return set({ lastEvaluated: addDays(today, -1) });
          if (daysBetween(s.lastEvaluated, today) <= 1) return;

          let day = addDays(s.lastEvaluated, 1);
          if (daysBetween(day, today) > 7) day = addDays(today, -7);

          let { hp } = s;
          const streak = { ...s.streak };
          const inventory = { ...s.inventory };
          const recovery: RecoveryQuest[] = [...s.recovery];
          let missedTotal = 0;
          let damageTotal = 0;
          const used: string[] = [];

          for (; daysBetween(day, today) >= 1; day = addDays(day, 1)) {
            const scheduled = s.habits.filter((h) => isScheduled(h, day));
            if (!scheduled.length) continue;
            const missed = scheduled.filter((h) => !isDone(h, s.logs[day]?.[h.id]));
            if (!missed.length) {
              streak.current++;
              streak.best = Math.max(streak.best, streak.current);
              continue;
            }
            missedTotal += missed.length;
            if (inventory.freeze > 0) { inventory.freeze--; used.push('Streak Freeze'); }
            else streak.current = 0;

            const dmg = Math.min(20, missed.length * 6);
            if (inventory.shield > 0) { inventory.shield--; used.push('Shield'); }
            else { hp -= dmg; damageTotal += dmg; }

            for (const h of missed.slice(0, 2)) {
              if (recovery.length >= 5) break;
              const pool = RECOVERY_POOL.filter((r) => r.category === h.category);
              const pick = (pool.length ? pool : RECOVERY_POOL)[Math.floor(Math.random() * (pool.length || RECOVERY_POOL.length))];
              recovery.push({ id: uid(), text: pick.text, category: pick.category, xp: 15, from: h.name, day });
            }
          }

          let downed = false;
          if (hp <= 0) { hp = 50; streak.current = 0; downed = true; }

          // one-off habits whose date has passed are tidied away
          const habits = s.habits.map((h) => (h.schedule.kind === 'once' && daysBetween(h.schedule.date, today) > 0 && !h.archived ? { ...h, archived: true } : h));

          set({ hp, streak, inventory, recovery, habits, lastEvaluated: addDays(today, -1) });

          if (missedTotal) {
            play('damage');
            buzz([40, 30, 40]);
            toast({
              title: downed ? 'You were knocked down' : `${missedTotal} habit${missedTotal > 1 ? 's' : ''} missed`,
              body: downed ? 'HP hit zero. Streak reset, HP restored to 50.' : damageTotal ? `-${damageTotal} HP. Recovery quests are waiting.` : 'Recovery quests are waiting.',
              tone: 'danger', kind: 'hp',
            });
          }
          used.forEach((u, i) => setTimeout(() => toast({ title: `${u} used`, body: 'Your item protected you.', tone: 'accent', kind: 'item' }), 500 + i * 400));
          checkAchievements();
        },

        importData: (json) => {
          try {
            const d = JSON.parse(json);
            if (d?.version !== 2 || !Array.isArray(d.habits)) return false;
            set({ ...freshState(), ...d, settings: { ...DEFAULT_SETTINGS, ...d.settings } });
            return true;
          } catch {
            return false;
          }
        },
        reset: () => {
          localStorage.removeItem('sluState_v3');
          set({ ...freshState(), settings: get().settings });
        },
      };
    },
    {
      name: STORAGE_KEY,
      version: 2,
      partialize: (s) => {
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(s)) if (typeof v !== 'function') out[k] = v;
        return out as unknown as Store;
      },
    },
  ),
);

/* ── Selectors ──────────────────────────────────────── */
export function exportData(): string {
  const s = useStore.getState();
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(s)) if (typeof v !== 'function') out[k] = v;
  return JSON.stringify(out, null, 2);
}
