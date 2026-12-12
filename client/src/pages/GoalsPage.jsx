import { useCallback, useEffect, useState } from "react";
import { Target, PlusCircle, Trash2, CheckCircle2 } from "lucide-react";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import AnimatedNumber from "../components/AnimatedNumber";
import { goalApi } from "../services/api";
import { formatCurrency, formatDateShort } from "../utils/formatters";

const EMPTY_GOAL = {
  title: "",
  goalType: "cash_reserve",
  targetAmount: "",
  manualContribution: "0",
  autoSyncFromRecords: true,
  targetDate: "",
  notes: ""
};

export default function GoalsPage({ user }) {
  const currency = user.currency || "INR";
  const canManage = user.role === "owner" || user.permissions?.manageGoals;

  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState(EMPTY_GOAL);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  const reload = useCallback(() => setRefreshTick((t) => t + 1), []);

  useEffect(() => {
    let active = true;
    goalApi
      .list()
      .then((res) => {
        if (active) setGoals(res.goals || []);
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
  }, [refreshTick, user.startingCash]);

  const handleCreateGoal = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await goalApi.create({
        ...form,
        targetAmount: Number(form.targetAmount),
        manualContribution: Number(form.manualContribution) || 0
      });
      setForm(EMPTY_GOAL);
      setNotice("Financial goal added and synced with live business records.");
      reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddBoost = async (goal, delta) => {
    try {
      await goalApi.update(goal._id, {
        manualContribution: (Number(goal.manualContribution) || 0) + delta
      });
      reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await goalApi.remove(id);
      setGoals((prev) => prev.filter((g) => g._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <FinSightLoader label="Syncing financial goals..." />;

  return (
    <>
      <section className="fs-grid-2">
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {goals.length === 0 ? (
            <div className="fs-card" style={{ textAlign: "center", padding: "36px", color: "#94a3b8" }}>
              <Target size={28} style={{ marginBottom: "8px", opacity: 0.7 }} />
              <p style={{ margin: 0 }}>No financial goals yet. Create a savings or cash-reserve target on the right.</p>
            </div>
          ) : (
            goals.map((g) => {
              const achieved = g.status === "achieved";
              const fill = achieved ? "#10b981" : "#6366f1";
              return (
                <Card3D key={g._id} intensity={4}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", flexWrap: "wrap" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <h3 style={{ margin: 0, fontSize: "1.05rem", color: "#ffffff" }}>{g.title}</h3>
                        <span className={`fs-badge ${achieved ? "fs-badge-healthy" : "fs-badge-info"}`}>
                          {achieved ? (
                            <>
                              <CheckCircle2 size={12} /> Target Achieved
                            </>
                          ) : (
                            `${g.progressPct}% Complete`
                          )}
                        </span>
                      </div>
                      <p style={{ margin: "4px 0 0", fontSize: "0.8rem", color: "#94a3b8" }}>
                        Type: {g.goalType.replace("_", " ")} • Target Date: {formatDateShort(g.targetDate)}
                        {g.autoSyncFromRecords ? " • Live-synced from ledger" : ""}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="fs-btn fs-btn-danger"
                      style={{ padding: "6px 9px" }}
                      disabled={!canManage}
                      onClick={() => handleDelete(g._id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", margin: "16px 0 12px" }}>
                    <div>
                      <small style={{ color: "#94a3b8", display: "block", fontSize: "0.75rem" }}>Current Progress</small>
                      <strong style={{ color: "#34d399", fontSize: "1.05rem" }}>
                        <AnimatedNumber value={g.currentAmount} formatter={(v) => formatCurrency(v, currency)} />
                      </strong>
                    </div>
                    <div>
                      <small style={{ color: "#94a3b8", display: "block", fontSize: "0.75rem" }}>Target Amount</small>
                      <strong style={{ color: "#ffffff", fontSize: "1.05rem" }}>
                        {formatCurrency(g.targetAmount, currency)}
                      </strong>
                    </div>
                    <div>
                      <small style={{ color: "#94a3b8", display: "block", fontSize: "0.75rem" }}>Remaining</small>
                      <strong style={{ color: "#a5b4fc", fontSize: "1.05rem" }}>
                        {formatCurrency(g.remainingAmount, currency)}
                      </strong>
                    </div>
                  </div>

                  <div className="fs-progress-track">
                    <div
                      className="fs-progress-fill"
                      style={{ width: `${Math.min(100, g.progressPct)}%`, background: fill, color: fill }}
                    />
                  </div>

                  {g.notes && (
                    <p style={{ margin: "10px 0 0", fontSize: "0.8rem", color: "#94a3b8" }}>{g.notes}</p>
                  )}

                  {canManage && (
                    <div style={{ display: "flex", gap: "8px", marginTop: "12px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="fs-btn fs-btn-secondary"
                        style={{ padding: "6px 11px", fontSize: "0.78rem" }}
                        onClick={() => handleAddBoost(g, 10000)}
                      >
                        + {formatCurrency(10000, currency)} Reserve Allocation
                      </button>
                      <button
                        type="button"
                        className="fs-btn fs-btn-secondary"
                        style={{ padding: "6px 11px", fontSize: "0.78rem" }}
                        onClick={() => handleAddBoost(g, 25000)}
                      >
                        + {formatCurrency(25000, currency)} Reserve Allocation
                      </button>
                    </div>
                  )}
                </Card3D>
              );
            })
          )}
        </div>

        <Card3D intensity={3}>
          <div className="fs-card-header">
            <div>
              <h3>Set New Financial Goal</h3>
              <p>Track savings or cash reserve milestones automatically</p>
            </div>
          </div>

          {notice && <div className="fs-alert fs-alert-success" style={{ marginBottom: "12px" }}>{notice}</div>}
          {error && <div className="fs-alert fs-alert-error" style={{ marginBottom: "12px" }}>{error}</div>}

          <form onSubmit={handleCreateGoal} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div className="fs-form-group">
              <label htmlFor="goal-title">Goal Title</label>
              <input
                id="goal-title"
                className="fs-input"
                type="text"
                placeholder="e.g. 6-Month Emergency Reserve"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              />
            </div>

            <div className="fs-form-group">
              <label htmlFor="goal-type">Goal Type</label>
              <select
                id="goal-type"
                className="fs-select"
                value={form.goalType}
                onChange={(e) => setForm((f) => ({ ...f, goalType: e.target.value }))}
              >
                <option value="cash_reserve">Cash Reserve (Opening Cash + Net Flow)</option>
                <option value="savings">Net Profit Savings</option>
                <option value="revenue_milestone">Revenue Milestone</option>
              </select>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
              <div className="fs-form-group">
                <label htmlFor="goal-target">Target Amount ({currency})</label>
                <input
                  id="goal-target"
                  className="fs-input"
                  type="number"
                  min="1"
                  required
                  value={form.targetAmount}
                  onChange={(e) => setForm((f) => ({ ...f, targetAmount: e.target.value }))}
                />
              </div>

              <div className="fs-form-group">
                <label htmlFor="goal-date">Target Date</label>
                <input
                  id="goal-date"
                  className="fs-input"
                  type="date"
                  required
                  value={form.targetDate}
                  onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
                />
              </div>
            </div>

            <div className="fs-form-group">
              <label htmlFor="goal-manual">Manual Allocation ({currency})</label>
              <input
                id="goal-manual"
                className="fs-input"
                type="number"
                min="0"
                value={form.manualContribution}
                onChange={(e) => setForm((f) => ({ ...f, manualContribution: e.target.value }))}
              />
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.84rem", color: "#cbd5e1" }}>
              <input
                type="checkbox"
                checked={form.autoSyncFromRecords}
                onChange={(e) => setForm((f) => ({ ...f, autoSyncFromRecords: e.target.checked }))}
              />
              Auto-sync progress from real ledger &amp; cash records
            </label>

            <div className="fs-form-group">
              <label htmlFor="goal-notes">Notes</label>
              <input
                id="goal-notes"
                className="fs-input"
                type="text"
                placeholder="Optional goal milestone notes"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>

            <button type="submit" className="fs-btn fs-btn-primary" disabled={!canManage || saving}>
              <PlusCircle size={16} /> {saving ? "Saving..." : "Create Financial Goal"}
            </button>
          </form>
        </Card3D>
      </section>
    </>
  );
}
