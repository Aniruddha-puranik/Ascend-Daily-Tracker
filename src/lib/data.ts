import { Brain, BookOpen, Coins, Dumbbell, Palette, Users, type LucideIcon } from 'lucide-react';
import type { Accent, Category, Difficulty, HabitDraft } from './types';

export const CATEGORIES: Record<Category, { label: string; color: string; icon: LucideIcon }> = {
  body:     { label: 'Body',     color: '#ff7a59', icon: Dumbbell },
  mind:     { label: 'Mind',     color: '#5ab8ff', icon: Brain },
  wealth:   { label: 'Wealth',   color: '#f5c24c', icon: Coins },
  craft:    { label: 'Craft',    color: '#f77fbe', icon: Palette },
  social:   { label: 'Social',   color: '#3fd6c2', icon: Users },
  learning: { label: 'Learning', color: '#8ee06a', icon: BookOpen },
};
export const CATEGORY_KEYS = Object.keys(CATEGORIES) as Category[];

export const DIFFICULTY: Record<Difficulty, { label: string; xp: number; pips: number }> = {
  easy:   { label: 'Easy',   xp: 10, pips: 1 },
  medium: { label: 'Medium', xp: 20, pips: 2 },
  hard:   { label: 'Hard',   xp: 35, pips: 3 },
  epic:   { label: 'Epic',   xp: 60, pips: 4 },
};
export const DIFFICULTY_KEYS = Object.keys(DIFFICULTY) as Difficulty[];

export const ACCENTS: { id: Accent; label: string; hex: string }[] = [
  { id: 'lime',  label: 'Lime',  hex: '#c6f135' },
  { id: 'amber', label: 'Amber', hex: '#ffb340' },
  { id: 'coral', label: 'Coral', hex: '#ff7a59' },
  { id: 'sky',   label: 'Sky',   hex: '#5ab8ff' },
  { id: 'mint',  label: 'Mint',  hex: '#3fe0a8' },
  { id: 'rose',  label: 'Rose',  hex: '#ff6b9a' },
];

/** Small make-up tasks handed out when a habit is missed. */
export const RECOVERY_POOL: { text: string; category: Category }[] = [
  { text: '20 push-ups or 5 minutes of movement', category: 'body' },
  { text: 'Take a 10-minute walk outside', category: 'body' },
  { text: '10 minutes of stretching', category: 'body' },
  { text: 'No social media for the next hour', category: 'mind' },
  { text: '5 minutes of quiet breathing', category: 'mind' },
  { text: "Write tomorrow's top 3 priorities", category: 'mind' },
  { text: 'Log every expense from today', category: 'wealth' },
  { text: 'Cancel or review one subscription', category: 'wealth' },
  { text: 'Sketch or draft for 10 minutes', category: 'craft' },
  { text: 'Tidy your workspace for 5 minutes', category: 'craft' },
  { text: 'Message someone you have not talked to in a while', category: 'social' },
  { text: 'Write 3 things you are grateful for', category: 'social' },
  { text: 'Read 10 pages of any book', category: 'learning' },
  { text: 'Watch one short lesson and note one takeaway', category: 'learning' },
];

type PackHabit = Omit<HabitDraft, 'schedule'> & { schedule?: HabitDraft['schedule'] };
export interface Pack { id: string; name: string; blurb: string; category: Category; habits: PackHabit[] }

export const PACKS: Pack[] = [
  {
    id: 'morning', name: 'Strong Mornings', blurb: 'A calm, repeatable start to the day', category: 'mind',
    habits: [
      { name: 'Up on the first alarm', category: 'mind', difficulty: 'medium', tracking: { kind: 'check' } },
      { name: 'Drink water', category: 'body', difficulty: 'easy', tracking: { kind: 'count', target: 2, unit: 'glasses' } },
      { name: 'Meditate', category: 'mind', difficulty: 'easy', tracking: { kind: 'timer', minutes: 10 } },
      { name: 'Morning movement', category: 'body', difficulty: 'medium', tracking: { kind: 'timer', minutes: 20 } },
    ],
  },
  {
    id: 'study', name: 'Deep Study', blurb: 'Protect focus, learn every day', category: 'learning',
    habits: [
      { name: 'Deep study block', category: 'learning', difficulty: 'hard', tracking: { kind: 'timer', minutes: 50 } },
      { name: "Review yesterday's notes", category: 'learning', difficulty: 'easy', tracking: { kind: 'check' } },
      { name: 'Practice problems', category: 'mind', difficulty: 'medium', tracking: { kind: 'count', target: 5, unit: 'problems' } },
      { name: 'No phone until noon', category: 'mind', difficulty: 'hard', tracking: { kind: 'check' } },
    ],
  },
  {
    id: 'fitness', name: 'Body Builder', blurb: 'Train, recover, repeat', category: 'body',
    habits: [
      { name: 'Workout', category: 'body', difficulty: 'hard', tracking: { kind: 'timer', minutes: 45 }, schedule: { kind: 'weekdays', days: [1, 3, 5] } },
      { name: 'Steps', category: 'body', difficulty: 'medium', tracking: { kind: 'count', target: 8000, unit: 'steps' } },
      { name: 'Asleep by 11pm', category: 'body', difficulty: 'medium', tracking: { kind: 'check' } },
      { name: 'Protein with every meal', category: 'body', difficulty: 'easy', tracking: { kind: 'count', target: 3, unit: 'meals' } },
    ],
  },
  {
    id: 'money', name: 'Money Habits', blurb: 'Small daily moves that compound', category: 'wealth',
    habits: [
      { name: 'Track expenses', category: 'wealth', difficulty: 'easy', tracking: { kind: 'check' } },
      { name: 'No impulse buys', category: 'wealth', difficulty: 'medium', tracking: { kind: 'check' } },
      { name: 'Read about money', category: 'learning', difficulty: 'easy', tracking: { kind: 'timer', minutes: 15 } },
      { name: 'Weekly budget review', category: 'wealth', difficulty: 'medium', tracking: { kind: 'check' }, schedule: { kind: 'weekdays', days: [0] } },
    ],
  },
  {
    id: 'maker', name: 'Daily Maker', blurb: 'Ship something small every day', category: 'craft',
    habits: [
      { name: 'Work on the project', category: 'craft', difficulty: 'hard', tracking: { kind: 'timer', minutes: 60 } },
      { name: 'Write', category: 'craft', difficulty: 'medium', tracking: { kind: 'count', target: 300, unit: 'words' } },
      { name: 'Learn one new technique', category: 'learning', difficulty: 'medium', tracking: { kind: 'check' } },
      { name: 'Share progress publicly', category: 'social', difficulty: 'epic', tracking: { kind: 'check' }, schedule: { kind: 'weekdays', days: [5] } },
    ],
  },
];
