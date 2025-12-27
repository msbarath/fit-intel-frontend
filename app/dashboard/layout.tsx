'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { authService } from '@/lib/auth';
import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Home, Dumbbell, Apple, TrendingUp, User, Moon, Sun, LogOut } from 'lucide-react';
import { memo } from 'react';

const NavLink = memo(({ href, icon: Icon, children }: any) => (
  <Link href={href} className="flex items-center gap-2 text-sm hover:text-primary transition">
    <Icon className="h-4 w-4" />
    {children}
  </Link>
));
NavLink.displayName = 'NavLink';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, setUser, theme, toggleTheme } = useAppStore();

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await authService.getCurrentUser();
      if (!currentUser) {
        router.push('/');
      } else {
        setUser(currentUser);
      }
    };
    loadUser();
  }, [router, setUser]);

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    router.push('/');
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      <nav className="border-b bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/dashboard" className="flex items-center gap-2 font-bold text-xl">
              <Dumbbell className="h-6 w-6 text-primary" />
              FitIntel
            </Link>
            <div className="hidden md:flex gap-6">
              <NavLink href="/dashboard" icon={Home}>Dashboard</NavLink>
              <NavLink href="/dashboard/workouts" icon={Dumbbell}>Workouts</NavLink>
              <NavLink href="/dashboard/nutrition" icon={Apple}>Nutrition</NavLink>
              <NavLink href="/dashboard/progress" icon={TrendingUp}>Progress</NavLink>
              <NavLink href="/dashboard/profile" icon={User}>Profile</NavLink>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={toggleTheme}>
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </nav>
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
