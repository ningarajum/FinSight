import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import HomePage from "./pages/HomePage";
import AuthPage from "./pages/AuthPage";
import OverviewPage from "./pages/OverviewPage";
import TransactionsPage from "./pages/TransactionsPage";
import BudgetsPage from "./pages/BudgetsPage";
import ForecastPage from "./pages/ForecastPage";
import SimulatorPage from "./pages/SimulatorPage";
import ReportsPage from "./pages/ReportsPage";
import NotificationsPage from "./pages/NotificationsPage";
import RecurringPage from "./pages/RecurringPage";
import GoalsPage from "./pages/GoalsPage";
import TeamPage from "./pages/TeamPage";
import ActivityPage from "./pages/ActivityPage";
import BusinessProfilePage from "./pages/BusinessProfilePage";
import SettingsPage from "./pages/SettingsPage";
import HelpPage from "./pages/HelpPage";
import {
  authApi,
  clearSession,
  getStoredSession,
  notificationApi,
  saveSession
} from "./services/api";

function ProtectedRoute({ session, children }) {
  if (!session) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  const [session, setSession] = useState(() => getStoredSession());
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!session?.token) return undefined;
    let active = true;
    notificationApi
      .list()
      .then((res) => {
        if (active) setUnreadCount(res.unreadCount || 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [session?.token]);

  const handleAuthSuccess = (token, user) => {
    saveSession(token, user);
    setSession({ token, user });
  };

  const handleUserUpdated = (updatedUser) => {
    if (!session?.token) return;
    saveSession(session.token, updatedUser);
    setSession({ token: session.token, user: updatedUser });
  };

  const handleLogout = () => {
    clearSession();
    setSession(null);
    setUnreadCount(0);
  };

  const handleUpdateSettings = async (updates) => {
    try {
      const res = await authApi.updateSettings(updates);
      if (res.user) handleUserUpdated(res.user);
    } catch {
      // Ignore transient settings errors
    }
  };

  const wrapLayout = (element) => (
    <ProtectedRoute session={session}>
      <Layout
        user={session?.user || {}}
        unreadCount={unreadCount}
        onUpdateSettings={handleUpdateSettings}
        onLogout={handleLogout}
      >
        {element}
      </Layout>
    </ProtectedRoute>
  );

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Homepage & Auth Routes */}
        <Route
          path="/"
          element={
            <HomePage
              session={session}
              onAuthSuccess={handleAuthSuccess}
              onLogout={handleLogout}
            />
          }
        />
        <Route
          path="/home"
          element={<Navigate to="/" replace />}
        />
        <Route
          path="/login"
          element={
            session ? (
              <Navigate to="/overview" replace />
            ) : (
              <AuthPage key="login" initialMode="login" onAuthSuccess={handleAuthSuccess} />
            )
          }
        />
        <Route
          path="/register"
          element={
            session ? (
              <Navigate to="/overview" replace />
            ) : (
              <AuthPage key="register" initialMode="register" onAuthSuccess={handleAuthSuccess} />
            )
          }
        />

        {/* MAIN MENU */}
        <Route path="/overview" element={wrapLayout(<OverviewPage user={session?.user || {}} />)} />
        <Route path="/transactions" element={wrapLayout(<TransactionsPage user={session?.user || {}} />)} />
        <Route path="/budgets" element={wrapLayout(<BudgetsPage user={session?.user || {}} />)} />
        <Route path="/analytics" element={wrapLayout(<ForecastPage user={session?.user || {}} />)} />
        <Route path="/simulator" element={wrapLayout(<SimulatorPage user={session?.user || {}} />)} />

        {/* FINANCIAL MANAGEMENT */}
        <Route path="/reports" element={wrapLayout(<ReportsPage user={session?.user || {}} />)} />
        <Route
          path="/notifications"
          element={wrapLayout(<NotificationsPage onUnreadChange={setUnreadCount} />)}
        />
        <Route path="/recurring" element={wrapLayout(<RecurringPage user={session?.user || {}} />)} />
        <Route path="/goals" element={wrapLayout(<GoalsPage user={session?.user || {}} />)} />

        {/* BUSINESS MANAGEMENT */}
        <Route path="/team" element={wrapLayout(<TeamPage user={session?.user || {}} />)} />
        <Route path="/activity" element={wrapLayout(<ActivityPage />)} />
        <Route
          path="/business"
          element={wrapLayout(
            <BusinessProfilePage user={session?.user || {}} onUserUpdated={handleUserUpdated} />
          )}
        />

        {/* PREFERENCES */}
        <Route
          path="/settings"
          element={wrapLayout(
            <SettingsPage
              user={session?.user || {}}
              onUserUpdated={handleUserUpdated}
              onLogout={handleLogout}
            />
          )}
        />
        <Route path="/help" element={wrapLayout(<HelpPage />)} />

        <Route path="*" element={<Navigate to={session ? "/overview" : "/"} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
