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
import { FileDown, FileSpreadsheet } from "lucide-react";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import AnimatedNumber from "../components/AnimatedNumber";
import { reportApi } from "../services/api";
import { formatCompactCurrency, formatCurrency, formatMonthLabel } from "../utils/formatters";

export default function ReportsPage({ user }) {
  const currency = user.currency || "INR";
  const canExport = user.role === "owner" || user.permissions?.runExports;

  const [period, setPeriod] = useState("monthly");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState("");
  const [error, setError] = useState("");

  const buildParams = useCallback(() => {
    if (startDate || endDate) {
      return { startDate, endDate };
    }
    return { period };
  }, [period, startDate, endDate]);

  useEffect(() => {
    let active = true;
    reportApi
      .summary(buildParams())
      .then((res) => {
        if (active) {
          setReport(res.report);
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
  }, [buildParams]);

  const handleDownload = async (format) => {
    setExporting(format);
    setError("");
    try {
      const params = buildParams();
      const blob =
        format === "pdf"
          ? await reportApi.downloadPdf(params)
          : await reportApi.downloadCsv(params);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `finsight-statement-${report?.period || period}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting("");
    }
  };

  if (loading && !report) return <FinSightLoader label="Compiling financial statements..." />;
  if (error && !report) return <div className="fs-alert fs-alert-error">{error}</div>;
  if (!report) return null;

  const cashFlowChart = (report.monthlyCashFlow || []).map((m) => ({
    ...m,
    label: formatMonthLabel(m.month)
  }));

  return (
    <>
      <section className="fs-card">
        <div className="fs-card-header">
          <div>
            <h3>Statement Period &amp; Exports</h3>
            <p>
              Showing <strong>{report.period.toUpperCase()}</strong> ({report.startDate} to {report.endDate}) •{" "}
              {report.transactionCount} transactions
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="fs-btn fs-btn-secondary"
              disabled={!canExport || exporting === "csv"}
              onClick={() => handleDownload("csv")}
            >
              <FileSpreadsheet size={16} />
              {exporting === "csv" ? "Exporting..." : "Export CSV"}
            </button>
            <button
              type="button"
              className="fs-btn fs-btn-primary"
              disabled={!canExport || exporting === "pdf"}
              onClick={() => handleDownload("pdf")}
            >
              <FileDown size={16} />
              {exporting === "pdf" ? "Generating PDF..." : "Export PDF"}
            </button>
          </div>
        </div>

        <div className="fs-filter-bar">
          {[
            { id: "monthly", label: "Monthly" },
            { id: "quarterly", label: "Quarterly" },
            { id: "annual", label: "Annual" }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`fs-btn ${!startDate && !endDate && period === tab.id ? "fs-btn-indigo" : "fs-btn-secondary"}`}
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setPeriod(tab.id);
              }}
            >
              {tab.label}
            </button>
          ))}

          <div className="fs-pill-control">
            <span>From:</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="fs-pill-control">
            <span>To:</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          {(startDate || endDate) && (
            <button
              type="button"
              className="fs-btn fs-btn-secondary"
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
            >
              Reset Dates
            </button>
          )}
        </div>
        {error && <div className="fs-alert fs-alert-error" style={{ marginTop: "12px" }}>{error}</div>}
      </section>

      <section className="fs-kpi-grid">
        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Statement Income</span></div>
            <div className="fs-kpi-value" style={{ color: "#34d399" }}>
              <AnimatedNumber value={report.totals.totalIncome} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">{report.categoryBreakdown.income.length} income streams</div>
          </div>
        </Card3D>
        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Statement Expenses</span></div>
            <div className="fs-kpi-value" style={{ color: "#fb7185" }}>
              <AnimatedNumber value={report.totals.totalExpense} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">{report.categoryBreakdown.expense.length} expense categories</div>
          </div>
        </Card3D>
        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Net Cash Flow</span></div>
            <div className="fs-kpi-value" style={{ color: "#a5b4fc" }}>
              <AnimatedNumber value={report.totals.netCashFlow} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">Period surplus / deficit</div>
          </div>
        </Card3D>
        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Profit Margin</span></div>
            <div className="fs-kpi-value" style={{ color: "#67e8f9" }}>
              {report.totals.profitMarginPct}%
            </div>
            <div className="fs-kpi-sub">Operating efficiency</div>
          </div>
        </Card3D>
      </section>

      <section className="fs-grid-equal">
        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3>Cash Flow Report</h3>
              <p>Income vs. Expenses across the selected statement window</p>
            </div>
          </div>
          {cashFlowChart.length === 0 ? (
            <p style={{ color: "#94a3b8" }}>No transactions recorded in this period.</p>
          ) : (
            <div style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={cashFlowChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#cbd5e1" }} />
                  <YAxis tickFormatter={(v) => formatCompactCurrency(v, currency)} tick={{ fontSize: 12, fill: "#cbd5e1" }} />
                  <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                  <Legend />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expense" name="Expenses" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3>Category-Wise Spending</h3>
              <p>Expense share by category in this period</p>
            </div>
          </div>
          <div className="fs-table-wrap">
            <table className="fs-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th style={{ textAlign: "right" }}>Share</th>
                  <th style={{ textAlign: "right" }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {report.categoryBreakdown.expense.length === 0 ? (
                  <tr>
                    <td colSpan={3} style={{ color: "#94a3b8" }}>No expenses in selected range.</td>
                  </tr>
                ) : (
                  report.categoryBreakdown.expense.map((c) => (
                    <tr key={c.category}>
                      <td><strong style={{ color: "#f8fafc" }}>{c.category}</strong></td>
                      <td style={{ textAlign: "right" }}>{c.sharePct}%</td>
                      <td style={{ textAlign: "right", fontWeight: 700, color: "#fb7185" }}>
                        {formatCurrency(c.amount, currency)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="fs-card">
        <div className="fs-card-header">
          <div>
            <h3>Budget vs. Actual Statement</h3>
            <p>Allocated budget caps compared with actual spending</p>
          </div>
        </div>
        <div className="fs-table-wrap">
          <table className="fs-table">
            <thead>
              <tr>
                <th>Category</th>
                <th style={{ textAlign: "right" }}>Budget Cap</th>
                <th style={{ textAlign: "right" }}>Actual Spent</th>
                <th style={{ textAlign: "right" }}>Variance</th>
                <th style={{ textAlign: "right" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {report.budgetComparison.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: "#94a3b8" }}>No budgets configured.</td>
                </tr>
              ) : (
                report.budgetComparison.map((b) => (
                  <tr key={b._id || b.category}>
                    <td><strong style={{ color: "#f8fafc" }}>{b.category}</strong></td>
                    <td style={{ textAlign: "right" }}>{formatCurrency(b.monthlyLimit, currency)}</td>
                    <td style={{ textAlign: "right" }}>{formatCurrency(b.spent, currency)}</td>
                    <td style={{ textAlign: "right", color: b.remaining >= 0 ? "#34d399" : "#fb7185", fontWeight: 700 }}>
                      {formatCurrency(b.remaining, currency)}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <span className={`fs-badge fs-badge-${b.status}`}>{b.utilizationPct}% ({b.status})</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
