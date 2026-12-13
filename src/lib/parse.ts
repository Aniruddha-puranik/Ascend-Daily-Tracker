import { addDays, type DayKey } from './dates';
import type { Category, Difficulty, HabitDraft, Schedule, Tracking } from './types';

const CAT_ALIASES: [RegExp, Category][] = [
  [/^(body|fit|gym|health|run|workout|sport)/, 'body'],
  [/^(mind|mental|calm|medit|focus)/, 'mind'],
  [/^(wealth|money|fin|budget|save)/, 'wealth'],
  [/^(craft|creat|art|make|build|write|design|code)/, 'craft'],
  [/^(social|friend|family|people)/, 'social'],
  [/^(learn|study|read|school|book)/, 'learning'],
];
const DAY_NAMES: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

export interface Parsed {
  name: string;
  category?: Category;
  difficulty?: Difficulty;
  schedule?: Schedule;
  tracking?: Tracking;
}

/**
 * Turns "Read 20 pages every mon wed fri #learning !hard" into a habit draft.
 * Every token is optional; whatever is recognised is pulled out of the name.
 */
export function parseQuick(input: string, today: DayKey): Parsed {
  let text = ` ${input} `;
  const out: Parsed = { name: '' };
  const take = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = text.match(re);
    if (m) { fn(m); text = text.replace(m[0], ' '); }
  };

  take(/\s#(\w+)/i, (m) => {
    const tag = m[1].toLowerCase();
    out.category = CAT_ALIASES.find(([re]) => re.test(tag))?.[1];
  });
  take(/\s!(easy|medium|med|hard|epic|[1-4])\b/i, (m) => {
    const v = m[1].toLowerCase();
    const map: Record<string, Difficulty> = { '1': 'easy', '2': 'medium', '3': 'hard', '4': 'epic', med: 'medium' };
    out.difficulty = (map[v] ?? v) as Difficulty;
  });
  take(/\s(every ?day|daily)\b/i, () => (out.schedule = { kind: 'daily' }));
  take(/\s(on )?weekdays\b/i, () => (out.schedule = { kind: 'weekdays', days: [1, 2, 3, 4, 5] }));
  take(/\s(on )?weekends?\b/i, () => (out.schedule = { kind: 'weekdays', days: [0, 6] }));
  take(/\s(?:every|on)\s+((?:(?:sun|mon|tue|wed|thu|fri|sat)\w*[\s,&and]*)+)/i, (m) => {
    const days = [...m[1].toLowerCase().matchAll(/(sun|mon|tue|wed|thu|fri|sat)/g)].map((x) => DAY_NAMES[x[1]]);
    if (days.length) out.schedule = { kind: 'weekdays', days: [...new Set(days)].sort() };
  });
  take(/\s(today)\b/i, () => (out.schedule = { kind: 'once', date: today }));
  take(/\s(tomorrow|tmrw)\b/i, () => (out.schedule = { kind: 'once', date: addDays(today, 1) }));
  take(/\s(\d+(?:\.\d+)?)\s?(h|hr|hrs|hours?)\b/i, (m) => (out.tracking = { kind: 'timer', minutes: Math.round(parseFloat(m[1]) * 60) }));
  if (!out.tracking) take(/\s(\d+)\s?(m|min|mins|minutes?)\b/i, (m) => (out.tracking = { kind: 'timer', minutes: parseInt(m[1]) }));
  if (!out.tracking)
    take(/\s(\d[\d,]*)\s?(x|times|pages?|reps?|glasses|cups|steps|km|miles|words|problems|sets|chapters?|lessons?)\b/i, (m) => {
      const unit = m[2].toLowerCase();
      out.tracking = { kind: 'count', target: parseInt(m[1].replace(/,/g, '')), unit: unit === 'x' || unit === 'times' ? 'times' : unit };
    });

  const name = text.replace(/\s+/g, ' ').trim();
  out.name = name.charAt(0).toUpperCase() + name.slice(1);
  return out;
}

export function draftFromParsed(p: Parsed, base?: Partial<HabitDraft>): HabitDraft {
  return {
    name: p.name,
    category: p.category ?? base?.category ?? 'mind',
    difficulty: p.difficulty ?? base?.difficulty ?? 'medium',
    schedule: p.schedule ?? base?.schedule ?? { kind: 'daily' },
    tracking: p.tracking ?? base?.tracking ?? { kind: 'check' },
    note: base?.note,
  };
}
