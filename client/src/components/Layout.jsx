import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Home,
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  TrendingUp,
  SlidersHorizontal,
  FileBarChart2,
  Bell,
  Repeat,
  Target,
  Users,
  History,
  Building2,
  Settings,
  HelpCircle,
  LogOut,
  Wallet,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X
} from "lucide-react";

const NAV_GROUPS = [
  {
    label: "MAIN MENU",
    items: [
      { to: "/", label: "Home", icon: Home },
      { to: "/overview", label: "Overview", icon: LayoutDashboard },
      { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
      { to: "/budgets", label: "Budgets", icon: PieChart },
      { to: "/analytics", label: "Cash Flow & Forecast", icon: TrendingUp },
      { to: "/simulator", label: "What-If Simulator", icon: SlidersHorizontal }
    ]
  },
  {
    label: "FINANCIAL MANAGEMENT",
    items: [
      { to: "/reports", label: "Reports & Statements", icon: FileBarChart2 },
      { to: "/notifications", label: "Notifications", icon: Bell, showUnread: true },
      { to: "/recurring", label: "Recurring Transactions", icon: Repeat },
      { to: "/goals", label: "Financial Goals", icon: Target }
    ]
  },
  {
    label: "BUSINESS MANAGEMENT",
    items: [
      { to: "/team", label: "Team Management", icon: Users },
      { to: "/activity", label: "Activity History", icon: History },
      { to: "/business", label: "Business Profile", icon: Building2 }
    ]
  },
  {
    label: "PREFERENCES",
    items: [
      { to: "/settings", label: "Settings", icon: Settings },
      { to: "/help", label: "Help & Support", icon: HelpCircle }
    ]
  }
];

const TITLES = {
  "/overview": { title: "Financial Overview", subtitle: "Live cash position, profit margins, and budget health" },
  "/transactions": { title: "Transaction Ledger", subtitle: "Record, filter, and export income & expense entries" },
  "/budgets": { title: "Budget Management", subtitle: "Monthly spending caps and real-time category alerts" },
  "/analytics": { title: "Cash Flow Analytics & Forecast", subtitle: "Historical trends and multi-month cash projections" },
  "/simulator": { title: "What-If Financial Simulator", subtitle: "Stress-test revenue drops, expense spikes, and fixed costs" },
  "/reports": { title: "Reports & Statements", subtitle: "Monthly, quarterly, and annual summaries with CSV & PDF export" },
  "/notifications": { title: "Notifications & Alerts", subtitle: "Budget warnings, low cash reserve, and large transaction alerts" },
  "/recurring": { title: "Recurring Transactions", subtitle: "Automate weekly, monthly, quarterly, and yearly schedules" },
  "/goals": { title: "Financial Goals", subtitle: "Track cash-reserve and savings targets from live records" },
  "/team": { title: "Team Management", subtitle: "Invite accountants or owners and enforce role permissions" },
  "/activity": { title: "Activity History", subtitle: "Audit timeline of transactions, budgets, scenarios, and settings" },
  "/business": { title: "Business Profile", subtitle: "Company identity, financial year, currency, and opening cash" },
  "/settings": { title: "Settings", subtitle: "User profile, password security, and notification preferences" },
  "/help": { title: "Help & Support", subtitle: "FinSight usage guide, FAQs, and financial formula reference" }
};

export default function Layout({ user, unreadCount = 0, onUpdateSettings, onLogout, children }) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const meta = TITLES[location.pathname] || TITLES["/overview"];
  const canEditBusiness = user.role === "owner" || user.permissions?.editBusiness;

  return (
    <div className="fs-shell">
      {mobileOpen && (
        <div
          className="fs-mobile-backdrop"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`fs-sidebar ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-mobile-open" : ""}`}>
        <div className="fs-sidebar-top">
          <div className="fs-brand" style={{ justifyContent: collapsed ? "center" : "space-between", paddingBottom: "18px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div className="fs-brand-badge">FS</div>
              {!collapsed && (
                <div>
                  <h1>FinSight</h1>
                  <p>Smart Financial Analytics</p>
                </div>
              )}
            </div>
            <button
              type="button"
              className="fs-icon-btn fs-desktop-only"
              onClick={() => setCollapsed((c) => !c)}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
            <button
              type="button"
              className="fs-icon-btn fs-mobile-only"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={18} />
            </button>
          </div>

          <div className="fs-sidebar-scroll">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="fs-nav-section">
                {!collapsed && <span className="fs-nav-label">{group.label}</span>}
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === "/"}
                      title={collapsed ? item.label : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) => `fs-nav-link ${isActive ? "active" : ""}`}
                    >
                      <Icon size={18} style={{ flexShrink: 0 }} />
                      {!collapsed && <span style={{ flex: 1 }}>{item.label}</span>}
                      {!collapsed && item.showUnread && unreadCount > 0 && (
                        <span className="fs-nav-badge">{unreadCount}</span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="fs-sidebar-footer">
          {!collapsed && (
            <div className="fs-user-card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px" }}>
                <strong>{user.businessName || "My Small Business"}</strong>
                <span className="fs-badge fs-badge-info" style={{ fontSize: "0.66rem", padding: "2px 7px" }}>
                  {(user.role || "owner").toUpperCase()}
                </span>
              </div>
              <span>{user.name} • {user.email}</span>
            </div>
          )}
          <button
            type="button"
            className="fs-btn fs-btn-ghost"
            onClick={onLogout}
            title="Sign Out"
          >
            <LogOut size={16} />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      <div className="fs-main">
        <header className="fs-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button
              type="button"
              className="fs-icon-btn fs-mobile-only"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={19} />
            </button>
            <div className="fs-topbar-title">
              <h2>{meta.title}</h2>
              <span>{meta.subtitle}</span>
            </div>
          </div>

          <div className="fs-topbar-controls">
            <div className="fs-pill-control" title="Cash Reserve used for Runway & Forecasts">
              <Wallet size={15} />
              <span>Cash Reserve:</span>
              <input
                type="number"
                min="0"
                step="5000"
                disabled={!canEditBusiness}
                style={{ width: "92px" }}
                key={user.startingCash}
                defaultValue={user.startingCash ?? 250000}
                onBlur={(e) => {
                  const val = Number(e.target.value);
                  if (canEditBusiness && !Number.isNaN(val) && val >= 0 && val !== user.startingCash) {
                    onUpdateSettings({ startingCash: val });
                  }
                }}
              />
            </div>

            <div className="fs-pill-control">
              <span>Currency:</span>
              <select
                disabled={!canEditBusiness}
                value={user.currency || "INR"}
                onChange={(e) => onUpdateSettings({ currency: e.target.value })}
              >
                <option value="INR">₹ INR</option>
                <option value="USD">$ USD</option>
              </select>
            </div>
          </div>
        </header>

        <main className="fs-content">
          <div key={location.pathname} className="fs-page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
