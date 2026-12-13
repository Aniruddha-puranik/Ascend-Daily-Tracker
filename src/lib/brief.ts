import { addDays } from './dates';
import { CATEGORIES } from './data';
import { habitStreak, isDone, isScheduled, levelInfo } from './game';
import type { PersistedState } from './types';

/** A short, rule-based coaching note built from the user's own data. */
export function buildBrief(s: PersistedState, today: string): string[] {
  const hour = new Date().getHours();
  const name = s.name || 'there';
  const scheduled = s.habits.filter((h) => isScheduled(h, today));
  const done = scheduled.filter((h) => isDone(h, s.logs[today]?.[h.id]));
  const left = scheduled.length - done.length;
  const lines: string[] = [];

  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  if (!scheduled.length) lines.push(`${greet}, ${name}. Nothing is scheduled today. Add something small to keep the momentum.`);
  else if (!left) lines.push(`${greet}, ${name}. Every habit is done today. Enjoy the rest of it.`);
  else if (!done.length) lines.push(`${greet}, ${name}. ${scheduled.length} habit${scheduled.length > 1 ? 's' : ''} on the list today. Start with the easiest one.`);
  else lines.push(`${greet}, ${name}. ${done.length} down, ${left} to go.`);

  // habit most at risk: the longest streak that is not done yet
  const atRisk = scheduled
    .filter((h) => !isDone(h, s.logs[today]?.[h.id]))
    .map((h) => ({ h, st: habitStreak(h, s.logs, addDays(today, -1)) }))
    .sort((a, b) => b.st - a.st)[0];
  if (atRisk && atRisk.st >= 3) lines.push(`Your ${atRisk.st}-day run on “${atRisk.h.name}” is on the line today.`);

  // weakest area over the last 14 days
  const byCat: Record<string, { due: number; done: number }> = {};
  for (let i = 1; i <= 14; i++) {
    const d = addDays(today, -i);
    for (const h of s.habits) {
      if (!isScheduled(h, d)) continue;
      const c = (byCat[h.category] ??= { due: 0, done: 0 });
      c.due++;
      if (isDone(h, s.logs[d]?.[h.id])) c.done++;
    }
  }
  const ranked = Object.entries(byCat).filter(([, v]) => v.due >= 4).map(([k, v]) => ({ k, r: v.done / v.due })).sort((a, b) => a.r - b.r);
  if (ranked.length >= 2 && ranked[0].r < 0.6)
    lines.push(`${CATEGORIES[ranked[0].k as keyof typeof CATEGORIES].label} is slipping (${Math.round(ranked[0].r * 100)}% over two weeks). Make one of those habits easier.`);
  else if (ranked.length && ranked[ranked.length - 1].r >= 0.9)
    lines.push(`${CATEGORIES[ranked[ranked.length - 1].k as keyof typeof CATEGORIES].label} is your strongest area at ${Math.round(ranked[ranked.length - 1].r * 100)}%.`);

  if (s.recovery.length) lines.push(`${s.recovery.length} recovery quest${s.recovery.length > 1 ? 's' : ''} waiting. Each one restores 10 HP.`);
  else if (s.hp < 40) lines.push('HP is low and XP gains drop below 30 HP. A perfect day restores 5.');

  const lv = levelInfo(s.xp);
  const toGo = lv.need - lv.into;
  if (toGo <= 60) lines.push(`Only ${toGo} XP from level ${lv.level + 1}.`);

  const mood = s.moods[addDays(today, -1)];
  if (mood && mood.value <= 2 && !s.moods[today]) lines.push('Yesterday was rough. Go easy on yourself today.');

  return lines.slice(0, 4);
}
