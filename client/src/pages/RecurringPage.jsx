import { useCallback, useEffect, useState } from "react";
import { Play, Plus, Pause, Power, Trash2 } from "lucide-react";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import { recurringApi } from "../services/api";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  formatCurrency,
  formatDateShort
} from "../utils/formatters";

const INITIAL_FORM = {
  type: "expense",
  category: "Rent & Utilities",
  amount: "",
  frequency: "monthly",
  startDate: new Date().toISOString().slice(0, 10),
  endDate: "",
  paymentMethod: "Bank Transfer",
  description: ""
};

export default function RecurringPage({ user }) {
  const currency = user.currency || "INR";
  const canManage = user.role === "owner" || user.permissions?.manageTransactions;

  const [rules, setRules] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const reload = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    recurringApi
      .list()
      .then((res) => {
        if (active) setRules(res.recurring || []);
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
  }, [refreshTick]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await recurringApi.create({ ...form, amount: Number(form.amount) });
      setForm(INITIAL_FORM);
      setNotice("Recurring schedule created.");
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    setError("");
    try {
      const res = await recurringApi.toggle(id);
      setRules((prev) => prev.map((r) => (r._id === id ? res.recurring : r)));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleProcessDue = async () => {
    setProcessing(true);
    setError("");
    setNotice("");
    try {
      const res = await recurringApi.processDue();
      setNotice(
        res.generatedCount > 0
          ? `Generated ${res.generatedCount} due recurring transaction(s) into your ledger.`
          : "All due recurring schedules are already up to date (duplicate protection active)."
      );
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await recurringApi.remove(id);
      setRules((prev) => prev.filter((r) => r._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <FinSightLoader label="Loading recurring schedules..." />;

  const categories = form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const activeCount = rules.filter((r) => r.enabled).length;

  return (
    <>
      <section className="fs-grid-2">
        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3>Upcoming &amp; Active Recurring Entries ({activeCount} active)</h3>
              <p>Weekly, monthly, quarterly, and yearly schedules with duplicate-entry protection</p>
            </div>
            <button
              type="button"
              className="fs-btn fs-btn-indigo"
              disabled={!canManage || processing}
              onClick={handleProcessDue}
            >
              <Play size={15} />
              {processing ? "Generating..." : "Process Due Entries"}
            </button>
          </div>

          {notice && <div className="fs-alert fs-alert-success" style={{ marginBottom: "12px" }}>{notice}</div>}
          {error && <div className="fs-alert fs-alert-error" style={{ marginBottom: "12px" }}>{error}</div>}

          <div className="fs-table-wrap">
            <table className="fs-table" style={{ fontSize: "0.82rem" }}>
              <thead>
                <tr>
                  <th style={{ padding: "10px 8px" }}>Schedule</th>
                  <th style={{ padding: "10px 8px" }}>Frequency</th>
                  <th style={{ padding: "10px 8px" }}>Next Run</th>
                  <th style={{ padding: "10px 8px" }}>Status</th>
                  <th style={{ padding: "10px 8px", textAlign: "right" }}>Amount</th>
                  <th style={{ padding: "10px 8px", textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rules.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ color: "#94a3b8", textAlign: "center", padding: "24px" }}>
                      No recurring rules created yet.
                    </td>
                  </tr>
                ) : (
                  rules.map((r) => (
                    <tr key={r._id}>
                      <td style={{ padding: "10px 8px" }}>
                        <strong style={{ color: "#f8fafc", display: "block" }}>{r.category}</strong>
                        <span style={{ fontSize: "0.76rem", color: "#94a3b8" }}>{r.description || r.paymentMethod}</span>
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        <span className="fs-badge fs-badge-info" style={{ textTransform: "capitalize" }}>
                          {r.frequency}
                        </span>
                      </td>
                      <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                        {formatDateShort(r.nextRunDate)}
                        {r.endDate && (
                          <span style={{ display: "block", fontSize: "0.72rem", color: "#64748b" }}>
                            Ends {formatDateShort(r.endDate)}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "10px 8px" }}>
                        <span className={`fs-badge ${r.enabled ? "fs-badge-healthy" : "fs-badge-warning"}`}>
                          {r.enabled ? "Active" : "Paused"}
                        </span>
                      </td>
                      <td
                        style={{
                          padding: "10px 8px",
                          textAlign: "right",
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                          color: r.type === "income" ? "#34d399" : "#fb7185"
                        }}
                      >
                        {r.type === "income" ? "+" : "-"}
                        {formatCurrency(r.amount, currency)}
                      </td>
                      <td style={{ padding: "10px 8px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="fs-btn fs-btn-secondary"
                            style={{ padding: "5px 8px" }}
                            disabled={!canManage}
                            onClick={() => handleToggle(r._id)}
                            title={r.enabled ? "Disable rule" : "Enable rule"}
                          >
                            {r.enabled ? <Pause size={13} /> : <Power size={13} />}
                          </button>
                          <button
                            type="button"
                            className="fs-btn fs-btn-danger"
                            style={{ padding: "5px 8px" }}
                            disabled={!canManage}
                            onClick={() => handleDelete(r._id)}
                            title="Delete rule"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Card3D intensity={3}>
          <div className="fs-card-header">
            <div>
              <h3>Create Recurring Rule</h3>
              <p>Automate rent, payroll, subscriptions, or retainers</p>
            </div>
          </div>

          <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
              <button
                type="button"
                className={`fs-btn ${form.type === "income" ? "fs-btn-primary" : "fs-btn-secondary"}`}
                onClick={() => setForm((f) => ({ ...f, type: "income", category: INCOME_CATEGORIES[0] }))}
              >
                Income (+)
              </button>
              <button
                type="button"
                className={`fs-btn ${form.type === "expense" ? "fs-btn-danger" : "fs-btn-secondary"}`}
                onClick={() => setForm((f) => ({ ...f, type: "expense", category: EXPENSE_CATEGORIES[0] }))}
              >
                Expense (-)
              </button>
            </div>

            <div className="fs-form-group">
              <label htmlFor="rec-cat">Category</label>
              <select
                id="rec-cat"
                className="fs-select"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
              <div className="fs-form-group">
                <label htmlFor="rec-amt">Amount ({currency})</label>
                <input
                  id="rec-amt"
                  className="fs-input"
                  type="number"
                  min="1"
                  required
                  value={form.amount}
                  onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                />
              </div>

              <div className="fs-form-group">
                <label htmlFor="rec-freq">Frequency</label>
                <select
                  id="rec-freq"
                  className="fs-select"
                  value={form.frequency}
                  onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}
                >
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
              <div className="fs-form-group">
                <label htmlFor="rec-start">Start Date</label>
                <input
                  id="rec-start"
                  className="fs-input"
                  type="date"
                  required
                  value={form.startDate}
                  onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                />
              </div>
              <div className="fs-form-group">
                <label htmlFor="rec-end">End Date (Optional)</label>
                <input
                  id="rec-end"
                  className="fs-input"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="fs-form-group">
              <label htmlFor="rec-method">Payment Method</label>
              <select
                id="rec-method"
                className="fs-select"
                value={form.paymentMethod}
                onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div className="fs-form-group">
              <label htmlFor="rec-desc">Description</label>
              <input
                id="rec-desc"
                className="fs-input"
                type="text"
                placeholder="e.g. Monthly cloud hosting"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <button type="submit" className="fs-btn fs-btn-primary" disabled={!canManage || saving}>
              <Plus size={16} /> {saving ? "Saving..." : "Save Recurring Rule"}
            </button>
          </form>
        </Card3D>
      </section>
    </>
  );
}
