# Ascend — Daily Tracker

A habit tracker that turns your days into levels. Build habits, earn XP, climb ranks — miss a day and you take damage, but recovery quests always give you a way back.

Works on phones, tablets and desktops, installs as an app (PWA), and keeps all data on your device.

## Features

- **Three kinds of habits** — simple check-offs, counts (pages, glasses, steps…) and timed habits
- **Flexible schedules** — every day, chosen weekdays, or a one-off for today/tomorrow
- **Quick add** — type `Read 20 pages every mon wed fri #learn !hard` and every field is filled in
- **Focus timer** — full-screen countdown linked to timed habits; minutes count toward the habit
- **XP, levels and ranks** — 8 ranks, harder habits and longer streaks earn more XP, perfect days give a bonus
- **Health and recovery** — missed habits cost HP and create small recovery quests that heal you
- **Items** — Streak Freeze and Shield protect you automatically; XP Boost doubles a day's XP
- **14 achievements**, mood check-ins, and a daily brief that coaches from your own data
- **Stats** — year heatmap, 7/30-day completion, XP by area, per-habit streaks, mood trend
- **Command palette** (`Ctrl K` or `/`) and shortcuts: `N` new habit, `F` focus, `1`–`4` switch screens
- Swipe right to complete, swipe left to edit, drag to reorder
- Light / dark / system theme, 6 accent colours, sound and haptics, respects reduced motion
- Export / import a JSON backup; data from the old *Solo Level Up* version is imported automatically

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

Built with React, TypeScript, Vite, Tailwind CSS, Motion and Zustand.

## Deploying

`.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages on every push to `main`.
In the repository settings, set **Pages → Source** to **GitHub Actions**.
