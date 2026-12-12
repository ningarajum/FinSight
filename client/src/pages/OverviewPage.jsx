import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { TrendingUp, TrendingDown, Wallet, Activity, ArrowRight } from "lucide-react";
import Card3D from "../components/Card3D";
import FinancialStage3D from "../components/FinancialStage3D";
import FinSightLoader from "../components/FinSightLoader";
import AnimatedNumber from "../components/AnimatedNumber";
import { analyticsApi } from "../services/api";
import {
  formatCurrency,
  formatCompactCurrency,
  formatMonthLabel,
  formatDateShort
} from "../utils/formatters";

const PIE_COLORS = ["#10b981", "#6366f1", "#06b6d4", "#f59e0b", "#ec4899", "#8b5cf6"];

export default function OverviewPage({ user }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const currency = user.currency || "INR";

  useEffect(() => {
    let active = true;
    analyticsApi
      .overview()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.startingCash]);

  if (loading) return <FinSightLoader label="Loading 3D financial overview..." />;
  if (error) return <div className="fs-alert fs-alert-error">{error}</div>;
  if (!data) return null;

  const { totals, currentMonth, monthlySeries, categoryBreakdown, budgetStatus, forecastSummary, recentTransactions } = data;
  const chartMonths = monthlySeries.map((m) => ({
    ...m,
    label: formatMonthLabel(m.month)
  }));

  const expenseSlices = (categoryBreakdown?.expense || []).slice(0, 6);

  const stageItems = [
    {
      label: "This Month In",
      value: currentMonth?.income || forecastSummary.avgMonthlyIncome,
      color: "#10b981",
      darkColor: "#047857",
      topColor: "#6ee7b7"
    },
    {
      label: "This Month Out",
      value: currentMonth?.expense || forecastSummary.avgMonthlyExpense,
      color: "#f43f5e",
      darkColor: "#be123c",
      topColor: "#fda4af"
    },
    {
      label: "Net Profit",
      value: currentMonth?.netCashFlow ?? forecastSummary.avgMonthlyNet,
      color: "#6366f1",
      darkColor: "#3730a3",
      topColor: "#a5b4fc"
    },
    {
      label: "6M Forecast",
      value: forecastSummary.projectedEndingCash,
      color: "#06b6d4",
      darkColor: "#0e7490",
      topColor: "#67e8f9"
    }
  ];

  return (
    <>
      <section className="fs-kpi-grid">
        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top">
              <span>Total Income (6M)</span>
              <div
                className="fs-kpi-icon"
                style={{ background: "linear-gradient(135deg, #10b981, #047857)", color: "#ffffff" }}
              >
                <TrendingUp size={18} />
              </div>
            </div>
            <div className="fs-kpi-value" style={{ color: "#34d399" }}>
              <AnimatedNumber value={totals.totalIncome} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">
              Avg {formatCurrency(forecastSummary.avgMonthlyIncome, currency)} / month
            </div>
          </div>
        </Card3D>

        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top">
              <span>Total Expenses (6M)</span>
              <div
                className="fs-kpi-icon"
                style={{ background: "linear-gradient(135deg, #f43f5e, #be123c)", color: "#ffffff" }}
              >
                <TrendingDown size={18} />
              </div>
            </div>
            <div className="fs-kpi-value" style={{ color: "#fb7185" }}>
              <AnimatedNumber value={totals.totalExpense} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">
              Avg {formatCurrency(forecastSummary.avgMonthlyExpense, currency)} / month
            </div>
          </div>
        </Card3D>

        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top">
              <span>Net Cash Flow</span>
              <div
                className="fs-kpi-icon"
                style={{ background: "linear-gradient(135deg, #6366f1, #3730a3)", color: "#ffffff" }}
              >
                <Wallet size={18} />
              </div>
            </div>
            <div
              className="fs-kpi-value"
              style={{ color: totals.netCashFlow >= 0 ? "#a5b4fc" : "#fb7185" }}
            >
              <AnimatedNumber value={totals.netCashFlow} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">Profit Margin: {totals.profitMarginPct}%</div>
          </div>
        </Card3D>

        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top">
              <span>Projected 6M Cash</span>
              <div
                className="fs-kpi-icon"
                style={{ background: "linear-gradient(135deg, #06b6d4, #0e7490)", color: "#ffffff" }}
              >
                <Activity size={18} />
              </div>
            </div>
            <div className="fs-kpi-value" style={{ color: "#67e8f9" }}>
              <AnimatedNumber value={forecastSummary.projectedEndingCash} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">
              {forecastSummary.estimatedRunwayMonths
                ? `Runway: ${forecastSummary.estimatedRunwayMonths} months`
                : "Cash-flow positive trajectory"}
            </div>
          </div>
        </Card3D>
      </section>

      <section className="fs-grid-2">
        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3>Monthly Income vs. Expenses (3D Shaded)</h3>
              <p>Historical cash flow performance across recorded months</p>
            </div>
            <Link to="/analytics" className="fs-btn fs-btn-secondary" style={{ textDecoration: "none" }}>
              Forecast View <ArrowRight size={15} />
            </Link>
          </div>
          <div style={{ width: "100%", height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={chartMonths}>
                <defs>
                  <linearGradient id="incomeGrad3d" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
                    <stop offset="100%" stopColor="#047857" stopOpacity={0.85} />
                  </linearGradient>
                  <linearGradient id="expenseGrad3d" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" stopOpacity={1} />
                    <stop offset="100%" stopColor="#be123c" stopOpacity={0.85} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#cbd5e1" }} />
                <YAxis
                  tickFormatter={(v) => formatCompactCurrency(v, currency)}
                  tick={{ fontSize: 12, fill: "#cbd5e1" }}
                />
                <Tooltip formatter={(value) => formatCurrency(value, currency)} />
                <Legend />
                <Bar dataKey="income" name="Income" fill="url(#incomeGrad3d)" radius={[8, 8, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill="url(#expenseGrad3d)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fs-card">
          <FinancialStage3D
            title="3D Cash-Flow Pillars"
            subtitle="Drag anywhere on the stage to inspect 3D bars"
            items={stageItems}
            currency={currency}
            height={285}
          />
        </div>
      </section>

      <section className="fs-grid-2">
        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3>Recent Transactions</h3>
              <p>Latest entries across income &amp; expenses</p>
            </div>
            <Link to="/transactions" className="fs-btn fs-btn-secondary" style={{ textDecoration: "none" }}>
              View Ledger
            </Link>
          </div>

          <div className="fs-table-wrap">
            <table className="fs-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: "#94a3b8" }}>
                      No transactions yet. Add your first transaction!
                    </td>
                  </tr>
                ) : (
                  recentTransactions.map((tx) => (
                    <tr key={tx._id}>
                      <td>{formatDateShort(tx.date)}</td>
                      <td>
                        <span className={`fs-badge fs-badge-${tx.type}`}>{tx.category}</span>
                      </td>
                      <td>{tx.description || "—"}</td>
                      <td
                        style={{
                          textAlign: "right",
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                          color: tx.type === "income" ? "#34d399" : "#fb7185"
                        }}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3>Expense Breakdown</h3>
              <p>Top spending categories</p>
            </div>
            <Link to="/budgets" className="fs-btn fs-btn-secondary" style={{ textDecoration: "none" }}>
              Budgets
            </Link>
          </div>
          {expenseSlices.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "0.9rem" }}>No expenses recorded yet.</p>
          ) : (
            <div style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={expenseSlices}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={94}
                    paddingAngle={4}
                    stroke="rgba(15,23,42,0.9)"
                    strokeWidth={2}
                  >
                    {expenseSlices.map((entry, idx) => (
                      <Cell key={entry.category} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value, currency)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      <section className="fs-card">
        <div className="fs-card-header">
          <div>
            <h3>Current Month Budget Health</h3>
            <p>3D cylinder meters trigger alerts at your configured threshold (default 80%)</p>
          </div>
          <Link to="/budgets" className="fs-btn fs-btn-secondary" style={{ textDecoration: "none" }}>
            Edit Limits
          </Link>
        </div>

        <div className="fs-budget-grid">
          {budgetStatus.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: "0.88rem" }}>No category budgets configured yet.</p>
          ) : (
            budgetStatus.slice(0, 6).map((b) => {
              const fill =
                b.status === "exceeded" ? "#f43f5e" : b.status === "warning" ? "#f59e0b" : "#10b981";
              return (
                <div
                  key={b._id || b.category}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    padding: "12px",
                    borderRadius: "12px",
                    background: "rgba(2, 6, 23, 0.45)",
                    border: "1px solid rgba(148, 163, 184, 0.14)"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.86rem" }}>
                    <strong>{b.category}</strong>
                    <span className={`fs-badge fs-badge-${b.status}`}>{b.utilizationPct}%</span>
                  </div>
                  <div className="fs-progress-track">
                    <div
                      className="fs-progress-fill"
                      style={{ width: `${Math.min(100, b.utilizationPct)}%`, background: fill, color: fill }}
                    />
                  </div>
                  <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
                    {formatCurrency(b.spent, currency)} / {formatCurrency(b.monthlyLimit, currency)}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </>
  );
}
