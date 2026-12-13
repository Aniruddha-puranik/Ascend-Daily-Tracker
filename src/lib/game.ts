import { addDays, daysBetween, weekdayOf, type DayKey } from './dates';
import { CATEGORY_KEYS, DIFFICULTY } from './data';
import type { Habit, ItemKind, PersistedState } from './types';

/* ── Levels ─────────────────────────────────────────── */
export const xpToNext = (level: number) => 100 + level * 50;

export function levelInfo(xp: number) {
  let level = 0;
  let floor = 0;
  while (xp >= floor + xpToNext(level)) {
    floor += xpToNext(level);
    level++;
  }
  const need = xpToNext(level);
  return { level, into: xp - floor, need, pct: (xp - floor) / need };
}

/* ── Ranks ──────────────────────────────────────────── */
export interface Rank { level: number; name: string; sides: number; reward?: ItemKind }
export const RANKS: Rank[] = [
  { level: 0,  name: 'Recruit',  sides: 3 },
  { level: 3,  name: 'Scout',    sides: 4, reward: 'freeze' },
  { level: 6,  name: 'Ranger',   sides: 5, reward: 'shield' },
  { level: 10, name: 'Vanguard', sides: 6, reward: 'boost' },
  { level: 15, name: 'Warden',   sides: 7, reward: 'freeze' },
  { level: 22, name: 'Champion', sides: 8, reward: 'shield' },
  { level: 30, name: 'Paragon',  sides: 10, reward: 'boost' },
  { level: 40, name: 'Mythic',   sides: 12, reward: 'freeze' },
];
export function rankFor(level: number): Rank {
  let r = RANKS[0];
  for (const x of RANKS) if (level >= x.level) r = x;
  return r;
}
export function nextRank(level: number): Rank | undefined {
  return RANKS.find((r) => r.level > level);
}

export const ITEMS: Record<ItemKind, { label: string; desc: string }> = {
  freeze: { label: 'Streak Freeze', desc: 'Used automatically to keep your streak alive on a missed day.' },
  shield: { label: 'Shield', desc: 'Used automatically to block all HP damage from one missed day.' },
  boost:  { label: 'XP Boost', desc: 'Activate to earn double XP for the rest of today.' },
};

/* ── Scheduling & completion ────────────────────────── */
export function isScheduled(h: Habit, day: DayKey): boolean {
  if (h.archived && h.schedule.kind !== 'once') return false;
  if (daysBetween(h.createdAt, day) < 0) return false;
  switch (h.schedule.kind) {
    case 'daily': return true;
    case 'weekdays': return h.schedule.days.includes(weekdayOf(day));
    case 'once': return h.schedule.date === day;
  }
}

export function goalOf(h: Habit): number {
  if (h.tracking.kind === 'count') return h.tracking.target;
  if (h.tracking.kind === 'timer') return h.tracking.minutes;
  return 1;
}
export const isDone = (h: Habit, v = 0) => v >= goalOf(h);
export const fracOf = (h: Habit, v = 0) => Math.min(1, v / goalOf(h));

export function habitStreak(h: Habit, logs: PersistedState['logs'], today: DayKey): number {
  let n = 0;
  let day = today;
  // today only counts once completed; it never breaks the chain
  if (isScheduled(h, day) && isDone(h, logs[day]?.[h.id])) n++;
  for (let i = 0; i < 400; i++) {
    day = addDays(day, -1);
    if (daysBetween(h.createdAt, day) < 0) break;
    if (!isScheduled(h, day)) continue;
    if (isDone(h, logs[day]?.[h.id])) n++;
    else break;
  }
  return n;
}

export function baseXp(h: Habit) {
  return DIFFICULTY[h.difficulty].xp;
}

export function xpFor(h: Habit, s: Pick<PersistedState, 'logs' | 'hp' | 'boostDay'>, today: DayKey) {
  const streak = habitStreak(h, s.logs, addDays(today, -1));
  let xp = baseXp(h) * (1 + Math.min(streak, 10) * 0.05); // up to +50% for a 10-day habit streak
  if (s.boostDay === today) xp *= 2;
  if (s.hp < 30) xp *= 0.75;
  return Math.round(xp);
}

export const PERFECT_DAY_XP = 25;
export const SCHEDULE_LABEL = (h: Habit): string => {
  const s = h.schedule;
  if (s.kind === 'daily') return 'Every day';
  if (s.kind === 'once') return 'One-off';
  const d = [...s.days].sort();
  if (d.join() === '1,2,3,4,5') return 'Weekdays';
  if (d.join() === '0,6') return 'Weekends';
  return d.map((x) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x]).join(' · ');
};
export function trackingLabel(h: Habit): string {
  const t = h.tracking;
  if (t.kind === 'count') return `${t.target.toLocaleString()} ${t.unit ?? ''}`.trim();
  if (t.kind === 'timer') return `${t.minutes} min`;
  return '';
}

/* ── Achievements ───────────────────────────────────── */
export interface Achievement { id: string; name: string; desc: string; test: (s: PersistedState) => boolean }
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-step',  name: 'First Step',     desc: 'Complete your first habit',         test: (s) => s.stats.completions >= 1 },
  { id: 'perfect-1',   name: 'Clean Sweep',    desc: 'Finish every habit in a day',       test: (s) => s.stats.perfectDays >= 1 },
  { id: 'streak-3',    name: 'Warming Up',     desc: 'Reach a 3-day streak',              test: (s) => s.streak.best >= 3 },
  { id: 'streak-7',    name: 'One Week Strong', desc: 'Reach a 7-day streak',             test: (s) => s.streak.best >= 7 },
  { id: 'streak-30',   name: 'Unbroken',       desc: 'Reach a 30-day streak',             test: (s) => s.streak.best >= 30 },
  { id: 'done-50',     name: 'Fifty',          desc: 'Complete 50 habits',                test: (s) => s.stats.completions >= 50 },
  { id: 'done-250',    name: 'Relentless',     desc: 'Complete 250 habits',               test: (s) => s.stats.completions >= 250 },
  { id: 'level-5',     name: 'Rising',         desc: 'Reach level 5',                     test: (s) => levelInfo(s.xp).level >= 5 },
  { id: 'level-15',    name: 'Seasoned',       desc: 'Reach level 15',                    test: (s) => levelInfo(s.xp).level >= 15 },
  { id: 'focus-60',    name: 'In the Zone',    desc: 'Focus for 60 minutes in total',     test: (s) => s.focus.minutes >= 60 },
  { id: 'focus-600',   name: 'Deep Worker',    desc: 'Focus for 10 hours in total',       test: (s) => s.focus.minutes >= 600 },
  { id: 'recover-5',   name: 'Bounce Back',    desc: 'Finish 5 recovery quests',          test: (s) => s.stats.recoveries >= 5 },
  { id: 'mood-7',      name: 'Self-Aware',     desc: 'Check in your mood on 7 days',      test: (s) => Object.keys(s.moods).length >= 7 },
  { id: 'all-rounder', name: 'All-Rounder',    desc: 'Have an active habit in all 6 areas', test: (s) => CATEGORY_KEYS.every((c) => s.habits.some((h) => !h.archived && h.category === c)) },
];
