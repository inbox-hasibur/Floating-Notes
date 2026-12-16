'use client';

import { useEffect } from 'react';
import { ThemeProvider as NextThemesProvider, useTheme } from 'next-themes';
import { getAndroidBridge, subscribeSyncEvents } from '@/lib/floating';

function ThemeSyncObserver() {
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (theme === 'dark' || theme === 'light') {
      getAndroidBridge()?.setThemeMode?.(theme === 'dark');
    }
  }, [theme]);

  useEffect(() => {
    const onNativeThemeSync = (event: Event) => {
      const next = (event as CustomEvent<{ theme?: string }>).detail?.theme;
      if ((next === 'dark' || next === 'light') && next !== theme) {
        setTheme(next);
      }
    };

    window.addEventListener('floatnote-theme-sync', onNativeThemeSync);
    const unsubscribe = subscribeSyncEvents((msg) => {
      if (msg.type === 'theme-changed' && msg.theme && msg.theme !== theme) {
        setTheme(msg.theme);
      }
    });

    return () => {
      window.removeEventListener('floatnote-theme-sync', onNativeThemeSync);
      unsubscribe();
    };
  }, [theme, setTheme]);

  return null;
}

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="light" enableSystem={false}>
      <ThemeSyncObserver />
      {children}
    </NextThemesProvider>
  );
}
