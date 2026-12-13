import { keyOf, logicalToday } from './dates';
import type { Category, Difficulty, Habit, PersistedState } from './types';

const CAT: Record<string, Category> = { physical: 'body', mental: 'mind', financial: 'wealth', creative: 'craft', social: 'social', learning: 'learning' };
const DIFF: Record<string, Difficulty> = { easy: 'easy', medium: 'medium', hard: 'hard', epic: 'epic', legendary: 'epic' };

/** Reads data saved by the original "Solo Level Up" app (localStorage key sluState_v3). */
export function migrateLegacy(base: PersistedState): PersistedState | null {
  let raw: any;
  try {
    raw = JSON.parse(localStorage.getItem('sluState_v3') ?? 'null');
  } catch {
    return null;
  }
  if (!raw || typeof raw !== 'object') return null;

  const today = logicalToday(raw.settings?.dayResetTime ?? 4);
  const toHabit = (t: any, schedule: Habit['schedule']): Habit => ({
    id: 'h_' + Math.random().toString(36).slice(2, 10),
    name: String(t.name ?? 'Habit').slice(0, 80),
    note: t.desc || undefined,
    category: CAT[t.category] ?? 'mind',
    difficulty: DIFF[t.difficulty] ?? 'medium',
    schedule,
    tracking: t.tracking === 'counter' ? { kind: 'count', target: Math.max(1, Number(t.counterGoal) || 10) } : { kind: 'check' },
    createdAt: today,
  });

  const habits: Habit[] = [];
  for (const t of raw.recurringTemplates ?? []) {
    habits.push(toHabit(t, t.recur === 'weekly' ? { kind: 'weekdays', days: [new Date().getDay()] } : { kind: 'daily' }));
  }
  for (const t of raw.tasks ?? []) {
    if (t.recur === 'none' && !t.completed && t.date === raw.todayDate) habits.push(toHabit(t, { kind: 'once', date: today }));
  }

  return {
    ...base,
    name: raw.playerName && raw.playerName !== 'PLAYER' ? String(raw.playerName) : '',
    onboarded: Boolean(raw.onboardingDone || habits.length),
    startedAt: keyOf(new Date()),
    habits,
    xp: Math.max(0, Number(raw.totalXp) || 0),
    hp: Math.min(100, Math.max(1, Number(raw.hp) || 100)),
    streak: { current: Number(raw.streak) || 0, best: Number(raw.lifetimeStats?.streakBest) || Number(raw.streak) || 0 },
    stats: { ...base.stats, completions: Number(raw.lifetimeStats?.tasksCompleted) || 0, xpEarned: Number(raw.lifetimeStats?.totalXpEarned) || 0 },
    settings: {
      ...base.settings,
      theme: raw.settings?.darkMode === false ? 'light' : 'dark',
      sound: raw.settings?.sounds ?? true,
      haptics: raw.settings?.haptics ?? true,
    },
  };
}
