const test = require("node:test");
const assert = require("node:assert/strict");

const {
  aggregateMonthlyCashFlow,
  computeBudgetStatus,
  forecastCashFlow,
  runWhatIfSimulation
} = require("../utils/analyticsEngine");

test("aggregateMonthlyCashFlow computes monthly income, expense, net, and category splits", () => {
  const txs = [
    { type: "income", category: "Product Sales", amount: 100000, date: "2026-09-10T12:00:00Z" },
    { type: "expense", category: "Payroll", amount: 40000, date: "2026-09-15T12:00:00Z" },
    { type: "expense", category: "Marketing", amount: 10000, date: "2026-09-20T12:00:00Z" },
    { type: "income", category: "Consulting", amount: 120000, date: "2026-10-05T12:00:00Z" },
    { type: "expense", category: "Payroll", amount: 45000, date: "2026-10-15T12:00:00Z" }
  ];

  const result = aggregateMonthlyCashFlow(txs);

  assert.equal(result.monthly.length, 2);
  assert.deepEqual(result.monthly[0], {
    month: "2026-09",
    income: 100000,
    expense: 50000,
    netCashFlow: 50000,
    profitMarginPct: 50,
    isForecast: false
  });
  assert.equal(result.totals.totalIncome, 220000);
  assert.equal(result.totals.totalExpense, 95000);
  assert.equal(result.totals.netCashFlow, 125000);
  assert.equal(result.categoryBreakdown.expense[0].category, "Payroll");
  assert.equal(result.categoryBreakdown.expense[0].amount, 85000);
});

test("computeBudgetStatus flags healthy, warning, and exceeded budgets accurately", () => {
  const budgets = [
    { _id: "1", category: "Payroll", monthlyLimit: 50000, alertThreshold: 80 },
    { _id: "2", category: "Marketing", monthlyLimit: 20000, alertThreshold: 80 },
    { _id: "3", category: "Rent", monthlyLimit: 30000, alertThreshold: 80 }
  ];
  const txs = [
    { type: "expense", category: "Payroll", amount: 45000, date: "2026-11-05T12:00:00Z" },
    { type: "expense", category: "Marketing", amount: 24000, date: "2026-11-08T12:00:00Z" },
    { type: "expense", category: "Rent", amount: 15000, date: "2026-11-02T12:00:00Z" },
    { type: "expense", category: "Rent", amount: 30000, date: "2026-10-02T12:00:00Z" }
  ];

  const statuses = computeBudgetStatus(budgets, txs, "2026-11");
  const byCat = Object.fromEntries(statuses.map((s) => [s.category, s]));

  assert.equal(byCat.Marketing.status, "exceeded");
  assert.equal(byCat.Marketing.utilizationPct, 120);
  assert.equal(byCat.Payroll.status, "warning");
  assert.equal(byCat.Payroll.utilizationPct, 90);
  assert.equal(byCat.Rent.status, "healthy");
  assert.equal(byCat.Rent.remaining, 15000);
});

test("forecastCashFlow projects future months and calculates runway when burning cash", () => {
  const history = [
    { month: "2026-08", income: 60000, expense: 80000, netCashFlow: -20000 },
    { month: "2026-09", income: 60000, expense: 80000, netCashFlow: -20000 },
    { month: "2026-10", income: 60000, expense: 80000, netCashFlow: -20000 }
  ];

  const result = forecastCashFlow(history, 4, 100000);

  assert.equal(result.forecast.length, 4);
  assert.equal(result.forecast[0].month, "2026-11");
  assert.equal(result.forecast[0].projectedNet, -20000);
  assert.equal(result.forecast[3].projectedCumulativeCash, 20000);
  assert.equal(result.summary.burnRate, 20000);
  assert.equal(result.summary.estimatedRunwayMonths, 5);
});

test("runWhatIfSimulation models +20% expenses and -10% revenue shock", () => {
  const history = [
    { month: "2026-08", income: 100000, expense: 70000, netCashFlow: 30000 },
    { month: "2026-09", income: 100000, expense: 70000, netCashFlow: 30000 },
    { month: "2026-10", income: 100000, expense: 70000, netCashFlow: 30000 }
  ];

  const sim = runWhatIfSimulation(history, {
    revenueDeltaPct: -10,
    expenseDeltaPct: 20,
    fixedCostDelta: 0,
    startingCash: 200000,
    horizonMonths: 3
  });

  assert.equal(sim.series.length, 3);
  assert.equal(sim.series[0].baselineIncome, 100000);
  assert.equal(sim.series[0].baselineExpense, 70000);
  assert.equal(sim.series[0].simulatedIncome, 90000);
  assert.equal(sim.series[0].simulatedExpense, 84000);
  assert.equal(sim.series[0].simulatedNet, 6000);
  assert.equal(sim.summary.monthlyDelta, -24000);
  assert.equal(sim.summary.netCashImpact, -72000);
  assert.equal(sim.summary.breakEvenStatus, "Cash-Flow Positive");
});
