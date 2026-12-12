import { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { Trash2, PlusCircle } from "lucide-react";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import { budgetApi } from "../services/api";
import {
  EXPENSE_CATEGORIES,
  formatCompactCurrency,
  formatCurrency,
  getCurrentMonthKey
} from "../utils/formatters";

export default function BudgetsPage({ user }) {
  const currency = user.currency || "INR";
  const [month, setMonth] = useState(getCurrentMonthKey());
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [monthlyLimit, setMonthlyLimit] = useState("25000");
  const [alertThreshold, setAlertThreshold] = useState("80");
  const [saving, setSaving] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerReload = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    budgetApi
      .list(month)
      .then((res) => {
        if (active) {
          setBudgets(res.budgets || []);
          setError("");
        }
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
  }, [month, refreshTick]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await budgetApi.upsert({
        category,
        monthlyLimit: Number(monthlyLimit),
        alertThreshold: Number(alertThreshold)
      });
      setNotice(`Saved monthly budget for ${category}.`);
      triggerReload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBudget = async (id) => {
    try {
      await budgetApi.remove(id);
      setBudgets((prev) => prev.filter((b) => b._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const totalBudgeted = budgets.reduce((s, b) => s + b.monthlyLimit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);

  if (loading && budgets.length === 0) {
    return <FinSightLoader label="Loading budget telemetry..." />;
  }

  return (
    <>
      <section className="fs-grid-2">
        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3>Budget vs. Actual Spend ({month})</h3>
              <p>
                Total Allocated: {formatCurrency(totalBudgeted, currency)} • Spent:{" "}
                {formatCurrency(totalSpent, currency)}
              </p>
            </div>
            <input
              type="month"
              className="fs-input"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>

          {budgets.length === 0 ? (
            <p style={{ color: "#94a3b8" }}>Create a category budget to view comparisons.</p>
          ) : (
            <div style={{ width: "100%", height: 295 }}>
              <ResponsiveContainer>
                <BarChart data={budgets}>
                  <defs>
                    <linearGradient id="capGrad3d" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#94a3b8" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#475569" stopOpacity={0.75} />
                    </linearGradient>
                    <linearGradient id="spentGrad3d" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity={1} />
                      <stop offset="100%" stopColor="#4f46e5" stopOpacity={0.85} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
                  <XAxis
                    dataKey="category"
                    interval={0}
                    tick={{ fontSize: 10.5, fill: "#cbd5e1" }}
                  />
                  <YAxis
                    tickFormatter={(v) => formatCompactCurrency(v, currency)}
                    tick={{ fontSize: 12, fill: "#cbd5e1" }}
                  />
                  <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                  <Legend />
                  <Bar dataKey="monthlyLimit" name="Monthly Cap" fill="url(#capGrad3d)" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="spent" name="Actual Spent" fill="url(#spentGrad3d)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <Card3D intensity={4}>
          <div className="fs-card-header">
            <div>
              <h3>Set or Update Category Budget</h3>
              <p>Configure monthly limit &amp; early alert percentage</p>
            </div>
          </div>

          {notice && <div className="fs-alert fs-alert-success" style={{ marginBottom: "12px" }}>{notice}</div>}
          {error && <div className="fs-alert fs-alert-error" style={{ marginBottom: "12px" }}>{error}</div>}

          <form onSubmit={handleSaveBudget} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div className="fs-form-group">
              <label htmlFor="b-cat">Expense Category</label>
              <select
                id="b-cat"
                className="fs-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="fs-form-group">
              <label htmlFor="b-limit">Monthly Limit ({currency})</label>
              <input
                id="b-limit"
                className="fs-input"
                type="number"
                min="1"
                required
                value={monthlyLimit}
                onChange={(e) => setMonthlyLimit(e.target.value)}
              />
            </div>

            <div className="fs-form-group">
              <label htmlFor="b-thresh">Alert Threshold (%)</label>
              <input
                id="b-thresh"
                className="fs-input"
                type="number"
                min="10"
                max="100"
                required
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(e.target.value)}
              />
            </div>

            <button type="submit" className="fs-btn fs-btn-primary" disabled={saving}>
              <PlusCircle size={16} />
              {saving ? "Saving..." : "Save Category Budget"}
            </button>
          </form>
        </Card3D>
      </section>

      <section className="fs-budget-grid">
        {budgets.map((b) => {
          const fill =
            b.status === "exceeded" ? "#f43f5e" : b.status === "warning" ? "#f59e0b" : "#10b981";
          const statusText =
            b.status === "exceeded"
              ? "Over Budget"
              : b.status === "warning"
                ? "Near Limit"
                : "On Track";

          return (
            <Card3D key={b._id} intensity={6}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <h4 style={{ margin: 0, fontSize: "1rem", color: "#f8fafc" }}>{b.category}</h4>
                  <span style={{ fontSize: "0.78rem", color: "#94a3b8" }}>
                    Alert at {b.alertThreshold}%
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span className={`fs-badge fs-badge-${b.status}`}>{statusText}</span>
                  <button
                    type="button"
                    className="fs-btn fs-btn-danger"
                    style={{ padding: "5px 8px" }}
                    onClick={() => handleDeleteBudget(b._id)}
                    title="Delete budget"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div style={{ margin: "14px 0 8px", display: "flex", justifyContent: "space-between", fontSize: "0.86rem", color: "#cbd5e1" }}>
                <span>Spent: <strong style={{ color: "#ffffff" }}>{formatCurrency(b.spent, currency)}</strong></span>
                <span>Cap: <strong style={{ color: "#ffffff" }}>{formatCurrency(b.monthlyLimit, currency)}</strong></span>
              </div>

              <div className="fs-progress-track">
                <div
                  className="fs-progress-fill"
                  style={{ width: `${Math.min(100, b.utilizationPct)}%`, background: fill, color: fill }}
                />
              </div>

              <div style={{ marginTop: "10px", display: "flex", justifyContent: "space-between", fontSize: "0.8rem", color: "#94a3b8" }}>
                <span>{b.utilizationPct}% used</span>
                <span style={{ color: b.remaining < 0 ? "#fb7185" : "#34d399", fontWeight: 700 }}>
                  {b.remaining >= 0
                    ? `${formatCurrency(b.remaining, currency)} left`
                    : `${formatCurrency(Math.abs(b.remaining), currency)} over`}
                </span>
              </div>
            </Card3D>
          );
        })}
      </section>
    </>
  );
}
