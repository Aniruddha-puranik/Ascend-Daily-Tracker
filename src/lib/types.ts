import type { DayKey } from './dates';

export type Category = 'body' | 'mind' | 'wealth' | 'craft' | 'social' | 'learning';
export type Difficulty = 'easy' | 'medium' | 'hard' | 'epic';

export type Schedule =
  | { kind: 'daily' }
  | { kind: 'weekdays'; days: number[] } // 0 = Sunday
  | { kind: 'once'; date: DayKey };

export type Tracking =
  | { kind: 'check' }
  | { kind: 'count'; target: number; unit?: string }
  | { kind: 'timer'; minutes: number };

export interface Habit {
  id: string;
  name: string;
  note?: string;
  category: Category;
  difficulty: Difficulty;
  schedule: Schedule;
  tracking: Tracking;
  createdAt: DayKey;
  archived?: boolean;
}

export type HabitDraft = Omit<Habit, 'id' | 'createdAt'>;

export interface RecoveryQuest {
  id: string;
  text: string;
  category: Category;
  xp: number;
  from: string; // name of the missed habit
  day: DayKey;
}

export type ItemKind = 'freeze' | 'shield' | 'boost';

export interface Mood {
  value: 1 | 2 | 3 | 4 | 5;
  note?: string;
}

export interface Settings {
  theme: 'dark' | 'light' | 'system';
  accent: Accent;
  dayStartHour: number;
  sound: boolean;
  haptics: boolean;
}

export type Accent = 'lime' | 'amber' | 'coral' | 'sky' | 'mint' | 'rose';

export interface PersistedState {
  version: 2;
  name: string;
  onboarded: boolean;
  startedAt: DayKey | null;
  habits: Habit[];
  /** progress value per day per habit: check 0/1, count n, timer minutes */
  logs: Record<DayKey, Record<string, number>>;
  /** XP granted per day per habit (so un-checking can revoke exactly) */
  awarded: Record<DayKey, Record<string, number>>;
  xp: number;
  hp: number;
  streak: { current: number; best: number };
  lastEvaluated: DayKey | null;
  recovery: RecoveryQuest[];
  inventory: Record<ItemKind, number>;
  boostDay: DayKey | null;
  moods: Record<DayKey, Mood>;
  achievements: Record<string, DayKey>;
  focus: { minutes: number; sessions: number };
  stats: { completions: number; perfectDays: number; recoveries: number; xpEarned: number };
  settings: Settings;
}
