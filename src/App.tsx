import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PreferencesProvider } from './contexts/LanguageContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExpensesPage } from './pages/ExpensesPage';
import { IncomePage } from './pages/IncomePage';
import { MorePage } from './pages/MorePage';
import { OnboardingPage } from './pages/OnboardingPage';
import { SavingsPage } from './pages/SavingsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { UniversityPage } from './pages/UniversityPage';

function ProtectedApp({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="pockent-ambient min-h-screen flex items-center justify-center">
        <div className="text-sm font-medium text-[var(--text-muted)]">Loading Pockent...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (profile && !profile.onboarding_completed) {
    return <OnboardingPage />;
  }

  return <AppShell>{children}</AppShell>;
}

function PublicOnlyAuth() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="pockent-ambient min-h-screen flex items-center justify-center">
        <div className="text-sm font-medium text-[var(--text-muted)]">Loading Pockent...</div>
      </div>
    );
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return <AuthPage />;
}

export function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter basename={import.meta.env.BASE_URL}>
          <Routes>
            <Route path="/auth" element={<PublicOnlyAuth />} />
            <Route path="/" element={<ProtectedApp><DashboardPage /></ProtectedApp>} />
            <Route path="/transactions" element={<ProtectedApp><TransactionsPage /></ProtectedApp>} />
            <Route path="/income" element={<ProtectedApp><IncomePage /></ProtectedApp>} />
            <Route path="/expenses" element={<ProtectedApp><ExpensesPage /></ProtectedApp>} />
            <Route path="/savings" element={<ProtectedApp><SavingsPage /></ProtectedApp>} />
            <Route path="/university" element={<ProtectedApp><UniversityPage /></ProtectedApp>} />
            <Route path="/analytics" element={<ProtectedApp><AnalyticsPage /></ProtectedApp>} />
            <Route path="/more" element={<ProtectedApp><MorePage /></ProtectedApp>} />
            <Route path="/settings" element={<ProtectedApp><SettingsPage /></ProtectedApp>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  );
}

export default App;
