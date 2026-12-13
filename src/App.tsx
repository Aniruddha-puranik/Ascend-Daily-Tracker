import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { CommandPalette } from './components/CommandPalette';
import { FocusOverlay } from './components/FocusOverlay';
import { HabitEditor } from './components/HabitEditor';
import { LevelUp } from './components/LevelUp';
import { Onboarding } from './components/Onboarding';
import { Shell } from './components/Shell';
import { Toaster } from './components/Toaster';
import { configureFx } from './lib/fx';
import { useMedia, useTick } from './lib/hooks';
import { useStore } from './store';
import { useUI } from './uiStore';
import { Habits } from './views/Habits';
import { Profile } from './views/Profile';
import { Stats } from './views/Stats';
import { Today } from './views/Today';

export default function App() {
  const settings = useStore((s) => s.settings);
  const onboarded = useStore((s) => s.onboarded);
  const evaluate = useStore((s) => s.evaluate);
  const view = useUI((s) => s.view);
  const systemDark = useMedia('(prefers-color-scheme: dark)');
  useTick(30000);

  // theme + accent
  useEffect(() => {
    const dark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark);
    const root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.dataset.accent = settings.accent;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b0c0f' : '#f4f3ef');
  }, [settings.theme, settings.accent, systemDark]);

  useEffect(() => configureFx(settings), [settings]);

  // close out past days on load, on return to the tab, and periodically
  useEffect(() => {
    evaluate();
    const id = setInterval(evaluate, 60000);
    const onVis = () => document.visibilityState === 'visible' && evaluate();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [evaluate, onboarded]);

  // single-key shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/input|textarea|select/i.test((e.target as HTMLElement).tagName) || document.querySelector('[role="dialog"]')) return;
      const ui = useUI.getState();
      if (e.key === 'n') { e.preventDefault(); ui.openEditor(); }
      if (e.key === 'f') ui.openFocus();
      const views = ['today', 'habits', 'stats', 'profile'] as const;
      if (/^[1-4]$/.test(e.key)) ui.go(views[Number(e.key) - 1]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      {!onboarded ? (
        <Onboarding />
      ) : (
        <>
          <Shell>
            {view === 'today' && <Today />}
            {view === 'habits' && <Habits />}
            {view === 'stats' && <Stats />}
            {view === 'profile' && <Profile />}
          </Shell>
          <HabitEditor />
          <FocusOverlay />
          <CommandPalette />
          <LevelUp />
        </>
      )}
      <Toaster />
    </MotionConfig>
  );
}
