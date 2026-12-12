import { useCallback, useEffect, useState } from "react";
import { Plus, Download, Pencil, Trash2, Search } from "lucide-react";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import AnimatedNumber from "../components/AnimatedNumber";
import { transactionApi } from "../services/api";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  formatCurrency,
  formatDateShort
} from "../utils/formatters";

const EMPTY_FORM = {
  type: "expense",
  category: "Inventory",
  amount: "",
  date: new Date().toISOString().slice(0, 10),
  paymentMethod: "Bank Transfer",
  description: "",
  isRecurring: false
};

export default function TransactionsPage({ user }) {
  const currency = user.currency || "INR";
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({ search: "", type: "all", category: "all", month: "" });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const triggerReload = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    transactionApi
      .list(filters)
      .then((res) => {
        if (active) {
          setTransactions(res.transactions || []);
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
  }, [filters, refreshTick]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (tx) => {
    setEditingId(tx._id);
    setForm({
      type: tx.type,
      category: tx.category,
      amount: String(tx.amount),
      date: new Date(tx.date).toISOString().slice(0, 10),
      paymentMethod: tx.paymentMethod || "Bank Transfer",
      description: tx.description || "",
      isRecurring: Boolean(tx.isRecurring)
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = { ...form, amount: Number(form.amount) };
      if (editingId) {
        await transactionApi.update(editingId, payload);
      } else {
        await transactionApi.create(payload);
      }
      setModalOpen(false);
      triggerReload();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await transactionApi.remove(id);
      setTransactions((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await transactionApi.downloadCsv(filters);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "finsight-transactions.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const filteredExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const allCategories = Array.from(new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES]));
  const modalCategories = form.type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <>
      <section className="fs-kpi-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Filtered Income</span></div>
            <div className="fs-kpi-value" style={{ color: "#34d399" }}>
              <AnimatedNumber value={filteredIncome} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">{transactions.filter((t) => t.type === "income").length} entries</div>
          </div>
        </Card3D>
        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Filtered Expenses</span></div>
            <div className="fs-kpi-value" style={{ color: "#fb7185" }}>
              <AnimatedNumber value={filteredExpense} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">{transactions.filter((t) => t.type === "expense").length} entries</div>
          </div>
        </Card3D>
        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Net Total</span></div>
            <div className="fs-kpi-value" style={{ color: "#a5b4fc" }}>
              <AnimatedNumber value={filteredIncome - filteredExpense} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">{transactions.length} matching records</div>
          </div>
        </Card3D>
      </section>

      <section className="fs-card">
        <div className="fs-card-header">
          <div>
            <h3>Income &amp; Expense Ledger</h3>
            <p>Filter by month, category, or search keywords</p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button type="button" className="fs-btn fs-btn-secondary" onClick={handleExportCsv}>
              <Download size={16} /> Export CSV
            </button>
            <button type="button" className="fs-btn fs-btn-primary" onClick={openCreateModal}>
              <Plus size={16} /> Add Transaction
            </button>
          </div>
        </div>

        <div className="fs-filter-bar" style={{ marginBottom: "16px" }}>
          <div style={{ position: "relative", flex: "1 1 220px" }}>
            <Search
              size={15}
              style={{ position: "absolute", left: "11px", top: "11px", color: "#94a3b8" }}
            />
            <input
              className="fs-input"
              style={{ width: "100%", paddingLeft: "34px" }}
              placeholder="Search description, category, or method..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
            />
          </div>

          <select
            className="fs-select"
            value={filters.type}
            onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}
          >
            <option value="all">All Types</option>
            <option value="income">Income Only</option>
            <option value="expense">Expenses Only</option>
          </select>

          <select
            className="fs-select"
            value={filters.category}
            onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
          >
            <option value="all">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <input
            type="month"
            className="fs-input"
            value={filters.month}
            onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value }))}
          />

          {(filters.search || filters.type !== "all" || filters.category !== "all" || filters.month) && (
            <button
              type="button"
              className="fs-btn fs-btn-secondary"
              onClick={() => setFilters({ search: "", type: "all", category: "all", month: "" })}
            >
              Clear
            </button>
          )}
        </div>

        {error && <div className="fs-alert fs-alert-error" style={{ marginBottom: "14px" }}>{error}</div>}

        {loading ? (
          <FinSightLoader label="Loading transaction ledger..." />
        ) : (
          <div className="fs-table-wrap">
            <table className="fs-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Method</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ color: "#94a3b8", textAlign: "center", padding: "24px" }}>
                      No transactions match these filters.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td>{formatDateShort(tx.date)}</td>
                      <td>
                        <span className={`fs-badge fs-badge-${tx.type}`}>
                          {tx.type === "income" ? "Income" : "Expense"}
                        </span>
                      </td>
                      <td>
                        <strong style={{ color: "#f8fafc" }}>{tx.category}</strong>
                        {tx.isRecurring && (
                          <span className="fs-badge fs-badge-info" style={{ marginLeft: "6px" }}>
                            Recurring
                          </span>
                        )}
                      </td>
                      <td>{tx.description || "—"}</td>
                      <td style={{ color: "#94a3b8" }}>{tx.paymentMethod}</td>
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
                      <td style={{ textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="fs-btn fs-btn-secondary"
                            style={{ padding: "6px 9px" }}
                            onClick={() => openEditModal(tx)}
                            title="Edit transaction"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="fs-btn fs-btn-danger"
                            style={{ padding: "6px 9px" }}
                            onClick={() => handleDelete(tx._id)}
                            title="Delete transaction"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="fs-modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="fs-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ margin: 0 }}>{editingId ? "Edit Transaction" : "Add Transaction"}</h3>
              <button
                type="button"
                className="fs-btn fs-btn-secondary"
                onClick={() => setModalOpen(false)}
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <button
                  type="button"
                  className={`fs-btn ${form.type === "income" ? "fs-btn-primary" : "fs-btn-secondary"}`}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      type: "income",
                      category: INCOME_CATEGORIES[0]
                    }))
                  }
                >
                  Income (+)
                </button>
                <button
                  type="button"
                  className={`fs-btn ${form.type === "expense" ? "fs-btn-danger" : "fs-btn-secondary"}`}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      type: "expense",
                      category: EXPENSE_CATEGORIES[0]
                    }))
                  }
                >
                  Expense (-)
                </button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="fs-form-group">
                  <label htmlFor="tx-cat">Category</label>
                  <select
                    id="tx-cat"
                    className="fs-select"
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {modalCategories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div className="fs-form-group">
                  <label htmlFor="tx-amt">Amount</label>
                  <input
                    id="tx-amt"
                    className="fs-input"
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="fs-form-group">
                  <label htmlFor="tx-date">Date</label>
                  <input
                    id="tx-date"
                    className="fs-input"
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                  />
                </div>

                <div className="fs-form-group">
                  <label htmlFor="tx-method">Payment Method</label>
                  <select
                    id="tx-method"
                    className="fs-select"
                    value={form.paymentMethod}
                    onChange={(e) => setForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="fs-form-group">
                <label htmlFor="tx-desc">Description</label>
                <input
                  id="tx-desc"
                  className="fs-input"
                  type="text"
                  placeholder="Optional invoice or vendor note"
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.86rem", color: "#cbd5e1" }}>
                <input
                  type="checkbox"
                  checked={form.isRecurring}
                  onChange={(e) => setForm((f) => ({ ...f, isRecurring: e.target.checked }))}
                />
                Mark as recurring monthly entry
              </label>

              <button type="submit" className="fs-btn fs-btn-primary" disabled={saving}>
                {saving ? "Saving..." : editingId ? "Update Transaction" : "Save Transaction"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
