import { create } from 'zustand';
import type { HabitDraft } from './lib/types';

export type View = 'today' | 'habits' | 'stats' | 'profile';
const VIEWS: View[] = ['today', 'habits', 'stats', 'profile'];
const fromHash = (): View => {
  const h = location.hash.replace('#/', '') as View;
  return VIEWS.includes(h) ? h : 'today';
};

interface UIState {
  view: View;
  editor: { open: boolean; habitId?: string; draft?: Partial<HabitDraft> };
  focus: { open: boolean; habitId?: string };
  palette: boolean;
  go: (v: View) => void;
  openEditor: (habitId?: string, draft?: Partial<HabitDraft>) => void;
  closeEditor: () => void;
  openFocus: (habitId?: string) => void;
  closeFocus: () => void;
  setPalette: (open: boolean) => void;
}

export const useUI = create<UIState>((set) => ({
  view: fromHash(),
  editor: { open: false },
  focus: { open: false },
  palette: false,
  go: (view) => {
    if (location.hash !== `#/${view}`) history.pushState(null, '', `#/${view}`);
    set({ view });
    window.scrollTo({ top: 0 });
  },
  openEditor: (habitId, draft) => set({ editor: { open: true, habitId, draft } }),
  closeEditor: () => set((s) => ({ editor: { ...s.editor, open: false } })),
  openFocus: (habitId) => set({ focus: { open: true, habitId } }),
  closeFocus: () => set({ focus: { open: false } }),
  setPalette: (palette) => set({ palette }),
}));

window.addEventListener('popstate', () => useUI.setState({ view: fromHash() }));
