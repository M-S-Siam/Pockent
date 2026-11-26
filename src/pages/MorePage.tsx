import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  ChevronRight,
  LogOut,
  PiggyBank,
  Receipt,
  Settings,
  TrendingUp,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/LanguageContext';

export function MorePage() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { t } = usePreferences();

  const links = [
    { to: '/income', label: t('navIncome'), desc: 'Add income & Save First', icon: TrendingUp, color: 'text-emerald-400' },
    { to: '/expenses', label: t('navExpenses'), desc: 'Quick & detailed expenses', icon: Receipt, color: 'text-rose-400' },
    { to: '/savings', label: t('navSavings'), desc: 'Save Later, withdraw, goals', icon: PiggyBank, color: 'text-sky-400' },
    { to: '/analytics', label: t('navAnalytics'), desc: 'Monthly charts & breakdowns', icon: BarChart3, color: 'text-indigo-400' },
    { to: '/settings', label: t('navSettings'), desc: 'Profile, backup export, daily cash', icon: Settings, color: 'text-amber-400' },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-[var(--text-main)]">{t('navMore')}</h1>

      <Card className="divide-y divide-[var(--border-glass)]">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.to}
              onClick={() => navigate(item.to)}
              className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--bg-elevated)] flex items-center justify-center">
                  <Icon className={`w-4 h-4 ${item.color}`} />
                </div>
                <div>
                  <div className="text-sm font-medium text-[var(--text-main)]">{item.label}</div>
                  <div className="text-xs text-[var(--text-muted)]">{item.desc}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--text-muted)]" />
            </button>
          );
        })}
      </Card>

      <button
        onClick={signOut}
        className="w-full glass-card rounded-2xl p-4 flex items-center justify-center gap-2 text-sm font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        <span>Log Out</span>
      </button>
    </div>
  );
}
