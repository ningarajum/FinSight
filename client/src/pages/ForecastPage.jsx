import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import Card3D from "../components/Card3D";
import FinSightLoader from "../components/FinSightLoader";
import AnimatedNumber from "../components/AnimatedNumber";
import { analyticsApi } from "../services/api";
import { formatCompactCurrency, formatCurrency, formatMonthLabel } from "../utils/formatters";

export default function ForecastPage({ user }) {
  const currency = user.currency || "INR";
  const [horizon, setHorizon] = useState(6);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    analyticsApi
      .forecast(horizon)
      .then((res) => {
        if (active) {
          setData(res);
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
  }, [horizon, user.startingCash]);

  if (loading && !data) return <FinSightLoader label="Generating cash flow forecast..." />;
  if (error) return <div className="fs-alert fs-alert-error">{error}</div>;
  if (!data) return null;

  const { forecast, combinedSeries, summary, startingCash } = data;
  const chartSeries = combinedSeries.map((row) => ({
    ...row,
    label: formatMonthLabel(row.month)
  }));
  const cashSeries = forecast.map((f) => ({
    ...f,
    label: formatMonthLabel(f.month)
  }));

  return (
    <>
      <section className="fs-kpi-grid">
        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Avg Monthly Income</span></div>
            <div className="fs-kpi-value" style={{ color: "#34d399" }}>
              <AnimatedNumber value={summary.avgMonthlyIncome} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">Historical baseline</div>
          </div>
        </Card3D>

        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Avg Monthly Expenses</span></div>
            <div className="fs-kpi-value" style={{ color: "#fb7185" }}>
              <AnimatedNumber value={summary.avgMonthlyExpense} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">Historical baseline</div>
          </div>
        </Card3D>

        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Projected Ending Cash</span></div>
            <div className="fs-kpi-value" style={{ color: "#a5b4fc" }}>
              <AnimatedNumber value={summary.projectedEndingCash} formatter={(v) => formatCurrency(v, currency)} />
            </div>
            <div className="fs-kpi-sub">
              From {formatCurrency(startingCash, currency)} reserve over {horizon}M
            </div>
          </div>
        </Card3D>

        <Card3D>
          <div className="fs-kpi-card">
            <div className="fs-kpi-top"><span>Burn / Runway Status</span></div>
            <div className="fs-kpi-value" style={{ color: "#67e8f9" }}>
              {summary.estimatedRunwayMonths ? `${summary.estimatedRunwayMonths} mo` : "Surplus"}
            </div>
            <div className="fs-kpi-sub">
              {summary.burnRate > 0
                ? `Monthly burn: ${formatCurrency(summary.burnRate, currency)}`
                : `Net avg: +${formatCurrency(summary.avgMonthlyNet, currency)}/mo`}
            </div>
          </div>
        </Card3D>
      </section>

      <section className="fs-card">
        <div className="fs-card-header">
          <div>
            <h3>Historical &amp; Forecasted Cash Flow</h3>
            <p>
              Blends 3-month weighted moving average and linear trend across your transaction history
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            {[3, 6, 12].map((m) => (
              <button
                key={m}
                type="button"
                className={`fs-btn ${horizon === m ? "fs-btn-indigo" : "fs-btn-secondary"}`}
                onClick={() => setHorizon(m)}
              >
                {m} Months
              </button>
            ))}
          </div>
        </div>

        <div style={{ width: "100%", height: 340 }}>
          <ResponsiveContainer>
            <ComposedChart data={chartSeries}>
              <defs>
                <linearGradient id="fcIncActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
                  <stop offset="100%" stopColor="#047857" stopOpacity={0.85} />
                </linearGradient>
                <linearGradient id="fcExpActual" x1="0" y1="0" x2="0" y2="1">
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
              <Bar dataKey="income" name="Actual Income" fill="url(#fcIncActual)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="expense" name="Actual Expenses" fill="url(#fcExpActual)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="projectedIncome" name="Forecast Income" fill="rgba(52, 211, 153, 0.45)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="projectedExpense" name="Forecast Expense" fill="rgba(251, 113, 133, 0.45)" radius={[6, 6, 0, 0]} />
              <Line
                type="monotone"
                dataKey="netCashFlow"
                name="Actual Net Cash Flow"
                stroke="#f8fafc"
                strokeWidth={2.5}
                dot={{ r: 4 }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="projectedNet"
                name="Projected Net Cash Flow"
                stroke="#818cf8"
                strokeWidth={3}
                strokeDasharray="6 4"
                dot={{ r: 4 }}
                connectNulls={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="fs-grid-equal">
        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3>Projected Cash Reserve Trajectory</h3>
              <p>Cumulative balance over the next {horizon} months</p>
            </div>
          </div>
          <div style={{ width: "100%", height: 275 }}>
            <ResponsiveContainer>
              <AreaChart data={cashSeries}>
                <defs>
                  <linearGradient id="cashReserveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={0.55} />
                    <stop offset="100%" stopColor="#6366f1" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#cbd5e1" }} />
                <YAxis
                  tickFormatter={(v) => formatCompactCurrency(v, currency)}
                  tick={{ fontSize: 12, fill: "#cbd5e1" }}
                />
                <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                <Area
                  type="monotone"
                  dataKey="projectedCumulativeCash"
                  name="Projected Cash Balance"
                  stroke="#818cf8"
                  fill="url(#cashReserveGrad)"
                  strokeWidth={2.8}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="fs-card">
          <div className="fs-card-header">
            <div>
              <h3>Month-by-Month Projection Table</h3>
              <p>Estimated income, expense, net flow &amp; cash balance</p>
            </div>
          </div>
          <div className="fs-table-wrap">
            <table className="fs-table" style={{ fontSize: "0.8rem" }}>
              <thead>
                <tr>
                  <th style={{ padding: "9px 8px" }}>Month</th>
                  <th style={{ padding: "9px 8px", textAlign: "right" }}>Income</th>
                  <th style={{ padding: "9px 8px", textAlign: "right" }}>Expenses</th>
                  <th style={{ padding: "9px 8px", textAlign: "right" }}>Net</th>
                  <th style={{ padding: "9px 8px", textAlign: "right" }}>Cash Balance</th>
                </tr>
              </thead>
              <tbody>
                {forecast.map((row) => (
                  <tr key={row.month}>
                    <td style={{ padding: "10px 8px", whiteSpace: "nowrap" }}>
                      <strong style={{ color: "#f8fafc" }}>{formatMonthLabel(row.month)}</strong>
                    </td>
                    <td style={{ padding: "10px 8px", textAlign: "right", color: "#34d399", whiteSpace: "nowrap" }}>
                      {formatCurrency(row.projectedIncome, currency)}
                    </td>
                    <td style={{ padding: "10px 8px", textAlign: "right", color: "#fb7185", whiteSpace: "nowrap" }}>
                      {formatCurrency(row.projectedExpense, currency)}
                    </td>
                    <td
                      style={{
                        padding: "10px 8px",
                        textAlign: "right",
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                        color: row.projectedNet >= 0 ? "#34d399" : "#fb7185"
                      }}
                    >
                      {formatCurrency(row.projectedNet, currency)}
                    </td>
                    <td style={{ padding: "10px 8px", textAlign: "right", fontWeight: 700, color: "#f8fafc", whiteSpace: "nowrap" }}>
                      {formatCurrency(row.projectedCumulativeCash, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
