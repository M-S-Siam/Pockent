import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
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
  const { profile, refreshProfile, signOut } = useAuth();
  const { t, lang, toggleLang, theme, toggleTheme } = usePreferences();
  const location = useLocation();
  const navigate = useNavigate();
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddMode, setQuickAddMode] = useState<QuickAddMode>('expense');
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  const touchStartY = useRef<number | null>(null);
  const [pullDist, setPullDist] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const onOpenQuickAdd = (e: Event) => {
      const mode = (e as CustomEvent<QuickAddMode>).detail || 'expense';
      setQuickAddMode(mode);
      setQuickAddOpen(true);
    };
    window.addEventListener('pockent:open-quick-add', onOpenQuickAdd);
    return () => window.removeEventListener('pockent:open-quick-add', onOpenQuickAdd);
  }, []);

  const activeTabIndex = (() => {
    if (quickAddOpen) return 2;
    if (location.pathname === '/') return 0;
    if (location.pathname.startsWith('/transactions')) return 1;
    if (location.pathname.startsWith('/university')) return 3;
    return 4;
  })();

  const notchTranslatePct = ((activeTabIndex + 0.5) * 20 - 150) / 3;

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

      {/* Mobile Top Header — Solid Rounded Bottom, Zero Border Lines */}
      <header
        className={`lg:hidden sticky top-0 z-30 h-14 px-4 rounded-b-3xl flex items-center justify-between shadow-md ${
          theme === 'dark' ? 'bg-[#0d1526]' : 'bg-white'
        }`}
      >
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

      {/* Main Content with Seamless In-Place Pull-to-Refresh */}
      <main
        className="flex-1 lg:pl-64 pb-24 lg:pb-10"
        onTouchStart={(e) => {
          if (window.scrollY <= 0 && !quickAddOpen && !refreshing) {
            touchStartY.current = e.touches[0].clientY;
          }
        }}
        onTouchMove={(e) => {
          if (touchStartY.current === null) return;
          const delta = e.touches[0].clientY - touchStartY.current;
          if (delta > 0 && window.scrollY <= 0) {
            setPullDist(Math.min(delta * 0.45, 72));
          } else {
            touchStartY.current = null;
            setPullDist(0);
          }
        }}
        onTouchEnd={async () => {
          if (pullDist >= 52 && !refreshing) {
            setRefreshing(true);
            setPullDist(44);
            window.dispatchEvent(new CustomEvent('pockent:refresh'));
            await refreshProfile();
            onDataChanged?.();
            setTimeout(() => {
              setRefreshing(false);
              setPullDist(0);
            }, 400);
          } else {
            setPullDist(0);
          }
          touchStartY.current = null;
        }}
      >
        {(pullDist > 12 || refreshing) && (
          <div
            className="fixed top-14 inset-x-0 lg:pl-64 z-40 flex justify-center pointer-events-none transition-transform duration-150"
            style={{
              transform: `translateY(${refreshing ? 12 : Math.min(pullDist - 28, 16)}px) scale(${
                refreshing ? 1 : Math.min(Math.max(pullDist / 48, 0.6), 1)
              })`,
            }}
          >
            <div className="w-10 h-10 rounded-full bg-[#1e293b] border border-white/10 shadow-xl flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                className={`w-5 h-5 text-slate-100 ${refreshing ? 'animate-spin' : ''}`}
                style={
                  !refreshing
                    ? { transform: `rotate(${Math.round(pullDist * 4)}deg)` }
                    : undefined
                }
                fill="none"
              >
                <path
                  d="M12 3a9 9 0 1 1-6.36 2.64"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        )}
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5">{children}</div>
      </main>

      {/* Mobile 5-Slot Liquid-Notch Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-[76px] pb-safe select-none">
        {/* Sliding Liquid Notch SVG Backdrop */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <svg
            viewBox="0 0 3000 80"
            preserveAspectRatio="none"
            style={{
              width: '300%',
              height: '100%',
              transform: `translateX(${notchTranslatePct}%)`,
              transition: 'transform 380ms cubic-bezier(0.34, 1.35, 0.64, 1)',
            }}
          >
            <path
              d="M 0,10 L 1385,10 C 1422,10 1434,64 1500,64 C 1566,64 1578,10 1615,10 L 3000,10 L 3000,80 L 0,80 Z"
              fill={theme === 'dark' ? '#0d1526' : '#ffffff'}
              stroke="none"
            />
          </svg>
        </div>

        {/* Floating Glowing Orb Flush With Bar Top */}
        <div
          className="absolute top-[9px] left-0 w-1/5 flex justify-center pointer-events-none"
          style={{
            transform: `translateX(${activeTabIndex * 100}%)`,
            transition: 'transform 380ms cubic-bezier(0.34, 1.35, 0.64, 1)',
          }}
        >
          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-500 shadow-[0_4px_18px_rgba(56,189,248,0.45)] border border-white/20" />
        </div>

        {/* 5 Interactive Tab Buttons */}
        <div className="relative z-10 grid grid-cols-5 h-full items-center pt-[10px]">
          {[
            { idx: 0, label: t('navHome'), icon: Home, onClick: () => navigate('/') },
            { idx: 1, label: t('navHistory'), icon: ArrowLeftRight, onClick: () => navigate('/transactions') },
            { idx: 2, label: t('quickAdd'), icon: Plus, onClick: () => openQuickAdd('expense') },
            { idx: 3, label: t('navUniversity'), icon: GraduationCap, onClick: () => navigate('/university') },
            { idx: 4, label: t('navMore'), icon: LayoutGrid, onClick: () => navigate('/more') },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTabIndex === tab.idx;
            return (
              <button
                key={tab.idx}
                type="button"
                onClick={tab.onClick}
                aria-label={tab.label}
                className="relative flex flex-col items-center justify-center h-full cursor-pointer"
              >
                <Icon
                  className={`w-5 h-5 transition-all duration-300 ${
                    isActive
                      ? '-translate-y-[12px] text-white scale-105 drop-shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                />
                <span
                  className={`text-[10px] font-medium transition-opacity duration-200 ${
                    isActive ? 'opacity-0 h-0 overflow-hidden' : 'opacity-100 mt-0.5 text-[var(--text-muted)]'
                  }`}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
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
