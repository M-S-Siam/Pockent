import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  GraduationCap,
  Home,
  LayoutGrid,
  LogOut,
  Moon,
  PiggyBank,
  Plus,
  Receipt,
  Settings,
  Sun,
  TrendingUp,
  Wallet,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { usePreferences } from '../../contexts/LanguageContext';
import { QuickAddSheet, type QuickAddMode } from '../QuickAddSheet';

interface AppShellProps {
  children: ReactNode;
  onDataChanged?: () => void;
}

export function AppShell({ children, onDataChanged }: AppShellProps) {
  const { profile, signOut } = useAuth();
  const { t, lang, toggleLang, theme, toggleTheme } = usePreferences();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddMode, setQuickAddMode] = useState<QuickAddMode>('expense');
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const openQuickAdd = (mode: QuickAddMode = 'expense') => {
    setQuickAddMode(mode);
    setQuickAddOpen(true);
  };

  const desktopNav = [
    { to: '/', label: t('navHome'), icon: Home },
    { to: '/transactions', label: t('navHistory'), icon: ArrowLeftRight },
    { to: '/income', label: t('navIncome'), icon: TrendingUp },
    { to: '/expenses', label: t('navExpenses'), icon: Receipt },
    { to: '/savings', label: t('navSavings'), icon: PiggyBank },
    { to: '/university', label: t('navUniversity'), icon: GraduationCap },
    { to: '/analytics', label: t('navAnalytics'), icon: BarChart3 },
    { to: '/settings', label: t('navSettings'), icon: Settings },
  ];

  return (
    <div className="pockent-ambient min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Midnight Glass Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 glass-card rounded-none border-y-0 border-l-0 z-20">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--border-glass)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-sky-500 text-slate-950 flex items-center justify-center shadow-md shadow-sky-500/25">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight text-[var(--text-main)]">Pockent</span>
              <span className="block text-[10px] text-[var(--text-muted)] leading-none">
                Student Finance
              </span>
            </div>
          </div>

          <button
            onClick={() => openQuickAdd('expense')}
            title={t('quickAdd')}
            className="p-2 rounded-xl bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {desktopNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-sky-500/15 text-sky-400 border border-sky-400/30 shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[var(--border-glass)] space-y-2">
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <button
              onClick={toggleLang}
              className="flex-1 py-2 rounded-xl text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              {lang === 'en' ? 'বাংলা' : 'English'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-main)] truncate">
                {profile?.full_name || 'Student'}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">{profile?.currency || 'BDT'} (৳)</p>
            </div>
            <button
              onClick={signOut}
              title="Log out"
              className="p-2 text-[var(--text-muted)] hover:text-rose-400 rounded-lg cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 h-14 px-4 glass-card rounded-none border-x-0 border-t-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-sky-500 text-slate-950 flex items-center justify-center">
            <Wallet className="w-3.5 h-3.5" />
          </div>
          <span className="font-bold text-sm tracking-tight text-[var(--text-main)]">Pockent</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleLang}
            className="px-2.5 py-1 rounded-lg text-xs font-medium border border-[var(--border-glass)] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          >
            {lang === 'en' ? 'বাংলা' : 'EN'}
          </button>
          <button
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Offline Banner */}
      {!isOnline && (
        <div className="lg:pl-64 bg-amber-500/15 border-b border-amber-500/30 text-amber-300 px-4 py-2 text-xs flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>{t('offlineBanner')}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5">{children}</div>
      </main>

      {/* Mobile 5-Slot Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 glass-card rounded-none border-x-0 border-b-0 px-2 pb-safe flex items-center justify-around h-16">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
              isActive ? 'text-sky-400' : 'text-[var(--text-muted)]'
            }`
          }
        >
          <Home className="w-5 h-5" />
          <span>{t('navHome')}</span>
        </NavLink>

        <NavLink
          to="/transactions"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
              isActive ? 'text-sky-400' : 'text-[var(--text-muted)]'
            }`
          }
        >
          <ArrowLeftRight className="w-5 h-5" />
          <span>{t('navHistory')}</span>
        </NavLink>

        <button
          onClick={() => openQuickAdd('expense')}
          aria-label={t('quickAdd')}
          className="w-12 h-12 -mt-5 rounded-full bg-sky-500 text-slate-950 shadow-lg shadow-sky-500/30 flex items-center justify-center hover:bg-sky-400 active:scale-95 transition-transform cursor-pointer"
        >
          <Plus className="w-6 h-6" />
        </button>

        <NavLink
          to="/university"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
              isActive ? 'text-sky-400' : 'text-[var(--text-muted)]'
            }`
          }
        >
          <GraduationCap className="w-5 h-5" />
          <span>{t('navUniversity')}</span>
        </NavLink>

        <NavLink
          to="/more"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
              isActive ? 'text-sky-400' : 'text-[var(--text-muted)]'
            }`
          }
        >
          <LayoutGrid className="w-5 h-5" />
          <span>{t('navMore')}</span>
        </NavLink>
      </nav>

      <QuickAddSheet
        open={quickAddOpen}
        initialMode={quickAddMode}
        onClose={() => setQuickAddOpen(false)}
        onSuccess={() => {
          window.dispatchEvent(new CustomEvent('pockent:refresh'));
          onDataChanged?.();
        }}
      />
    </div>
  );
}
