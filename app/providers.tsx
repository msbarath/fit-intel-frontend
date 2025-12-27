'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { initializeDatabase } from '@/lib/init-db';
import { useServiceWorker } from '@/hooks/useServiceWorker';

export function Providers({ children }: { children: React.ReactNode }) {
  const { theme, setTheme } = useAppStore();
  useServiceWorker();

  useEffect(() => {
    initializeDatabase();
    
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
    }
    
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme, setTheme]);

  return <>{children}</>;
}
