import { useCallback, useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";
import { RotateCcw, BookmarkPlus, Trash2 } from "lucide-react";
import Card3D from "../components/Card3D";
import FinancialStage3D from "../components/FinancialStage3D";
import FinSightLoader from "../components/FinSightLoader";
import AnimatedNumber from "../components/AnimatedNumber";
import { analyticsApi } from "../services/api";
import { formatCompactCurrency, formatCurrency, formatMonthLabel } from "../utils/formatters";

const PRESETS = [
  { label: "+20% Expense Spike", revenueDeltaPct: 0, expenseDeltaPct: 20, fixedCostDelta: 0 },
  { label: "-25% Revenue Dip", revenueDeltaPct: -25, expenseDeltaPct: 0, fixedCostDelta: 0 },
  { label: "+30% Growth & Hire", revenueDeltaPct: 30, expenseDeltaPct: 10, fixedCostDelta: 25000 },
  { label: "Cost Optimization (-15%)", revenueDeltaPct: 5, expenseDeltaPct: -15, fixedCostDelta: -5000 }
];

export default function SimulatorPage({ user }) {
  const currency = user.currency || "INR";
  const [params, setParams] = useState({
    revenueDeltaPct: 0,
    expenseDeltaPct: 20,
    fixedCostDelta: 0,
    horizonMonths: 6
  });

  const [simulation, setSimulation] = useState(null);
  const [scenarios, setScenarios] = useState([]);
  const [scenarioName, setScenarioName] = useState("");
  const [scenarioNotes, setScenarioNotes] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const runSim = useCallback(async (nextParams) => {
    try {
      const res = await analyticsApi.simulate({
        ...nextParams,
        startingCash: user.startingCash ?? 250000
      });
      setSimulation(res);
    } catch (err) {
      setError(err.message);
    }
  }, [user.startingCash]);

  useEffect(() => {
    const timer = setTimeout(() => {
      runSim(params);
    }, 90);
    return () => clearTimeout(timer);
  }, [params, runSim]);

  useEffect(() => {
    analyticsApi
      .listScenarios()
      .then((res) => setScenarios(res.scenarios || []))
      .catch(() => {});
  }, []);

  const handleSaveScenario = async (e) => {
    e.preventDefault();
    if (!scenarioName.trim()) return;
    setError("");
    setNotice("");
    try {
      const res = await analyticsApi.saveScenario({
        name: scenarioName.trim(),
        notes: scenarioNotes.trim(),
        ...params
      });
      setScenarios((prev) => [res.scenario, ...prev]);
      setScenarioName("");
      setScenarioNotes("");
      setNotice(`Saved scenario "${res.scenario.name}".`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteScenario = async (id) => {
    try {
      await analyticsApi.deleteScenario(id);
      setScenarios((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  if (!simulation && !error) {
    return <FinSightLoader label="Initializing 3D scenario engine..." />;
  }

  const summary = simulation?.summary;
  const chartData = (simulation?.series || []).map((row) => ({
    ...row,
    label: formatMonthLabel(row.month)
  }));

  const isPositiveImpact = (summary?.netCashImpact ?? 0) >= 0;

  const simStageItems = summary
    ? [
        {
          label: "Base Net/mo",
          value: summary.avgMonthlyNetBaseline,
          color: "#10b981",
          darkColor: "#047857",
          topColor: "#6ee7b7"
        },
        {
          label: "Sim Net/mo",
          value: summary.avgMonthlyNetSimulated,
          color: summary.avgMonthlyNetSimulated >= 0 ? "#6366f1" : "#f43f5e",
          darkColor: summary.avgMonthlyNetSimulated >= 0 ? "#3730a3" : "#be123c",
          topColor: summary.avgMonthlyNetSimulated >= 0 ? "#a5b4fc" : "#fda4af"
        },
        {
          label: "Base Cash",
          value: summary.endingCashBaseline,
          color: "#06b6d4",
          darkColor: "#0e7490",
          topColor: "#67e8f9"
        },
        {
          label: "Sim Cash",
          value: summary.endingCashSimulated,
          color: isPositiveImpact ? "#34d399" : "#f59e0b",
          darkColor: isPositiveImpact ? "#065f46" : "#b45309",
          topColor: isPositiveImpact ? "#a7f3d0" : "#fde68a"
        }
      ]
    : [];

  return (
    <>
      {summary && (
        <section className="fs-kpi-grid">
          <Card3D>
            <div className="fs-kpi-card">
              <div className="fs-kpi-top"><span>Baseline Ending Cash</span></div>
              <div className="fs-kpi-value" style={{ color: "#6ee7b7" }}>
                <AnimatedNumber value={summary.endingCashBaseline} formatter={(v) => formatCurrency(v, currency)} />
              </div>
              <div className="fs-kpi-sub">
                Avg net: {formatCurrency(summary.avgMonthlyNetBaseline, currency)} / mo
              </div>
            </div>
          </Card3D>

          <Card3D>
            <div className="fs-kpi-card">
              <div className="fs-kpi-top"><span>Simulated Ending Cash</span></div>
              <div
                className="fs-kpi-value"
                style={{ color: summary.endingCashSimulated >= 0 ? "#a5b4fc" : "#fb7185" }}
              >
                <AnimatedNumber value={summary.endingCashSimulated} formatter={(v) => formatCurrency(v, currency)} />
              </div>
              <div className="fs-kpi-sub">
                Avg net: {formatCurrency(summary.avgMonthlyNetSimulated, currency)} / mo
              </div>
            </div>
          </Card3D>

          <Card3D>
            <div className="fs-kpi-card">
              <div className="fs-kpi-top">
                <span>Net Scenario Impact</span>
                <span className={`fs-badge ${isPositiveImpact ? "fs-badge-income" : "fs-badge-expense"}`}>
                  {isPositiveImpact ? "Upside" : "Downside"}
                </span>
              </div>
              <div
                className="fs-kpi-value"
                style={{ color: isPositiveImpact ? "#34d399" : "#fb7185" }}
              >
                {isPositiveImpact ? "+" : ""}
                <AnimatedNumber value={summary.netCashImpact} formatter={(v) => formatCurrency(v, currency)} />
              </div>
              <div className="fs-kpi-sub">
                {summary.monthlyDelta >= 0 ? "+" : ""}
                {formatCurrency(summary.monthlyDelta, currency)} / month delta
              </div>
            </div>
          </Card3D>

          <Card3D>
            <div className="fs-kpi-card">
              <div className="fs-kpi-top"><span>Simulated Health</span></div>
              <div className="fs-kpi-value" style={{ fontSize: "1.12rem", paddingTop: "6px", color: "#67e8f9" }}>
                {summary.breakEvenStatus}
              </div>
              <div className="fs-kpi-sub">
                {summary.simulatedRunwayMonths
                  ? `Estimated runway: ${summary.simulatedRunwayMonths} months`
                  : "Reserve remains growing"}
              </div>
            </div>
          </Card3D>
        </section>
      )}

      <section className="fs-grid-2">
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="fs-card">
            <div className="fs-card-header">
              <div>
                <h3>Baseline vs. Simulated Cash Reserve</h3>
                <p>Animated comparison under your What-If assumptions</p>
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                {[3, 6, 12].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`fs-btn ${params.horizonMonths === m ? "fs-btn-indigo" : "fs-btn-secondary"}`}
                    onClick={() => setParams((p) => ({ ...p, horizonMonths: m }))}
                  >
                    {m}M
                  </button>
                ))}
              </div>
            </div>

            <div style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="simBaseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="simAltGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity={0.5} />
                      <stop offset="100%" stopColor="#818cf8" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#cbd5e1" }} />
                  <YAxis
                    tickFormatter={(v) => formatCompactCurrency(v, currency)}
                    tick={{ fontSize: 12, fill: "#cbd5e1" }}
                  />
                  <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="baselineCash"
                    name="Baseline Cash"
                    stroke="#34d399"
                    fill="url(#simBaseGrad)"
                    strokeWidth={2.5}
                    animationDuration={450}
                  />
                  <Area
                    type="monotone"
                    dataKey="simulatedCash"
                    name="Simulated Cash"
                    stroke="#818cf8"
                    fill="url(#simAltGrad)"
                    strokeWidth={2.8}
                    animationDuration={450}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div style={{ marginTop: "20px" }}>
              <h4 style={{ margin: "0 0 10px", fontSize: "0.94rem", color: "#e2e8f0" }}>
                Monthly Net Cash Flow Impact
              </h4>
              <div style={{ width: "100%", height: 215 }}>
                <ResponsiveContainer>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" />
                    <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#cbd5e1" }} />
                    <YAxis
                      tickFormatter={(v) => formatCompactCurrency(v, currency)}
                      tick={{ fontSize: 12, fill: "#cbd5e1" }}
                    />
                    <Tooltip formatter={(v) => formatCurrency(v, currency)} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="baselineNet"
                      name="Baseline Net / mo"
                      stroke="#34d399"
                      strokeWidth={2.4}
                      animationDuration={450}
                    />
                    <Line
                      type="monotone"
                      dataKey="simulatedNet"
                      name="Simulated Net / mo"
                      stroke="#fb7185"
                      strokeWidth={2.8}
                      strokeDasharray="5 4"
                      animationDuration={450}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="fs-card">
            <FinancialStage3D
              title="3D Baseline vs. Simulated Impact"
              subtitle="Pillars resize dynamically as you move sliders"
              items={simStageItems}
              currency={currency}
              height={240}
            />
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <Card3D intensity={3}>
            <div className="fs-card-header">
              <div>
                <h3>Scenario Controls</h3>
                <p>Adjust sliders or apply a preset shock</p>
              </div>
              <button
                type="button"
                className="fs-btn fs-btn-secondary"
                onClick={() =>
                  setParams({ revenueDeltaPct: 0, expenseDeltaPct: 0, fixedCostDelta: 0, horizonMonths: 6 })
                }
              >
                <RotateCcw size={14} /> Reset
              </button>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "16px" }}>
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="fs-btn fs-btn-secondary"
                  style={{ fontSize: "0.78rem", padding: "7px 10px" }}
                  onClick={() =>
                    setParams((p) => ({
                      ...p,
                      revenueDeltaPct: preset.revenueDeltaPct,
                      expenseDeltaPct: preset.expenseDeltaPct,
                      fixedCostDelta: preset.fixedCostDelta
                    }))
                  }
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div className="fs-slider-row">
                <div className="fs-slider-head">
                  <span>Revenue Change (%)</span>
                  <span style={{ color: params.revenueDeltaPct >= 0 ? "#34d399" : "#fb7185" }}>
                    {params.revenueDeltaPct >= 0 ? "+" : ""}
                    {params.revenueDeltaPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="100"
                  step="5"
                  value={params.revenueDeltaPct}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, revenueDeltaPct: Number(e.target.value) }))
                  }
                />
              </div>

              <div className="fs-slider-row">
                <div className="fs-slider-head">
                  <span>Operating Expense Change (%)</span>
                  <span style={{ color: params.expenseDeltaPct <= 0 ? "#34d399" : "#fb7185" }}>
                    {params.expenseDeltaPct >= 0 ? "+" : ""}
                    {params.expenseDeltaPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="100"
                  step="5"
                  value={params.expenseDeltaPct}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, expenseDeltaPct: Number(e.target.value) }))
                  }
                />
              </div>

              <div className="fs-slider-row">
                <div className="fs-slider-head">
                  <span>Monthly Fixed Cost Delta</span>
                  <span>
                    {params.fixedCostDelta >= 0 ? "+" : ""}
                    {formatCurrency(params.fixedCostDelta, currency)}
                  </span>
                </div>
                <input
                  type="range"
                  min="-50000"
                  max="100000"
                  step="5000"
                  value={params.fixedCostDelta}
                  onChange={(e) =>
                    setParams((p) => ({ ...p, fixedCostDelta: Number(e.target.value) }))
                  }
                />
              </div>
            </div>
          </Card3D>

          <div className="fs-card">
            <div className="fs-card-header">
              <div>
                <h3>Save &amp; Compare Scenarios</h3>
                <p>Persist What-If assumptions in MongoDB</p>
              </div>
            </div>

            {notice && <div className="fs-alert fs-alert-success" style={{ marginBottom: "10px" }}>{notice}</div>}
            {error && <div className="fs-alert fs-alert-error" style={{ marginBottom: "10px" }}>{error}</div>}

            <form onSubmit={handleSaveScenario} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <input
                className="fs-input"
                type="text"
                placeholder="Scenario name (e.g. Q1 Marketing Push)"
                value={scenarioName}
                onChange={(e) => setScenarioName(e.target.value)}
                required
              />
              <input
                className="fs-input"
                type="text"
                placeholder="Notes (optional)"
                value={scenarioNotes}
                onChange={(e) => setScenarioNotes(e.target.value)}
              />
              <button type="submit" className="fs-btn fs-btn-indigo">
                <BookmarkPlus size={16} /> Save Scenario
              </button>
            </form>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "14px" }}>
              {scenarios.map((sc) => (
                <div
                  key={sc._id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid rgba(148, 163, 184, 0.2)",
                    background: "rgba(2, 6, 23, 0.5)",
                    gap: "8px"
                  }}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setParams({
                        revenueDeltaPct: sc.revenueDeltaPct,
                        expenseDeltaPct: sc.expenseDeltaPct,
                        fixedCostDelta: sc.fixedCostDelta,
                        horizonMonths: sc.horizonMonths || 6
                      })
                    }
                    style={{
                      background: "none",
                      border: "none",
                      textAlign: "left",
                      cursor: "pointer",
                      padding: 0,
                      flex: 1
                    }}
                  >
                    <strong style={{ display: "block", fontSize: "0.86rem", color: "#f8fafc" }}>
                      {sc.name}
                    </strong>
                    <span style={{ fontSize: "0.76rem", color: "#94a3b8" }}>
                      Rev {sc.revenueDeltaPct >= 0 ? "+" : ""}{sc.revenueDeltaPct}% • Exp{" "}
                      {sc.expenseDeltaPct >= 0 ? "+" : ""}{sc.expenseDeltaPct}% • Fixed{" "}
                      {formatCurrency(sc.fixedCostDelta, currency)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="fs-btn fs-btn-danger"
                    style={{ padding: "5px 8px" }}
                    onClick={() => handleDeleteScenario(sc._id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
