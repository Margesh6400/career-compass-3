import { create } from 'zustand';
import { persist } from 'zustand/middleware';

type Theme = 'light' | 'dark' | 'system';

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  initializeTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set, get) => ({
      theme: 'system',
      
      setTheme: (theme: Theme) => {
        set({ theme });
        get().initializeTheme();
      },

      initializeTheme: () => {
        const { theme } = get();
        const root = window.document.documentElement;
        
        root.classList.remove('light', 'dark');

        if (prevThemeListener) {
            prevThemeListener.removeEventListener('change', themeHandler);
        }

        if (theme === 'system') {
          const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
          root.classList.add(systemTheme);
          
          // Listen for system changes
          const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
          mediaQuery.addEventListener('change', themeHandler);
          prevThemeListener = mediaQuery;
        } else {
          root.classList.add(theme);
        }
      },
    }),
    {
      name: 'theme-storage',
    }
  )
);

// Helper for system theme listening
let prevThemeListener: MediaQueryList | null = null;
const themeHandler = (e: MediaQueryListEvent) => {
    const root = window.document.documentElement;
    if (useThemeStore.getState().theme === 'system') {
        root.classList.remove('light', 'dark');
        root.classList.add(e.matches ? 'dark' : 'light');
    }
};
