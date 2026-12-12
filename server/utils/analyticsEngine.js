function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

function toMonthKey(dateInput) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString().slice(0, 7);
}

function nextMonthKey(monthKey, offset) {
  const [yearStr, monthStr] = String(monthKey).split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return null;

  const totalMonths = year * 12 + (month - 1) + offset;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = (totalMonths % 12) + 1;
  return `${nextYear}-${String(nextMonth).padStart(2, "0")}`;
}

function getCurrentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

/**
 * Aggregates transactions into sorted monthly summaries, category splits, and overall totals.
 */
function aggregateMonthlyCashFlow(transactions = []) {
  const monthMap = new Map();
  const expenseCategories = new Map();
  const incomeCategories = new Map();

  let totalIncome = 0;
  let totalExpense = 0;

  for (const tx of transactions) {
    const month = toMonthKey(tx.date);
    if (!month) continue;

    const amount = Number(tx.amount) || 0;
    if (!monthMap.has(month)) {
      monthMap.set(month, { month, income: 0, expense: 0 });
    }

    const bucket = monthMap.get(month);
    if (tx.type === "income") {
      bucket.income += amount;
      totalIncome += amount;
      incomeCategories.set(tx.category, (incomeCategories.get(tx.category) || 0) + amount);
    } else if (tx.type === "expense") {
      bucket.expense += amount;
      totalExpense += amount;
      expenseCategories.set(tx.category, (expenseCategories.get(tx.category) || 0) + amount);
    }
  }

  const monthly = Array.from(monthMap.values())
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => {
      const income = round2(m.income);
      const expense = round2(m.expense);
      const netCashFlow = round2(income - expense);
      const profitMarginPct = income > 0 ? round2((netCashFlow / income) * 100) : 0;
      return {
        month: m.month,
        income,
        expense,
        netCashFlow,
        profitMarginPct,
        isForecast: false
      };
    });

  const toCategoryList = (map, grandTotal) =>
    Array.from(map.entries())
      .map(([category, amount]) => ({
        category,
        amount: round2(amount),
        sharePct: grandTotal > 0 ? round2((amount / grandTotal) * 100) : 0
      }))
      .sort((a, b) => b.amount - a.amount);

  const netCashFlow = round2(totalIncome - totalExpense);
  const profitMarginPct = totalIncome > 0 ? round2((netCashFlow / totalIncome) * 100) : 0;

  return {
    monthly,
    categoryBreakdown: {
      income: toCategoryList(incomeCategories, totalIncome),
      expense: toCategoryList(expenseCategories, totalExpense)
    },
    totals: {
      totalIncome: round2(totalIncome),
      totalExpense: round2(totalExpense),
      netCashFlow,
      profitMarginPct
    }
  };
}

/**
 * Matches monthly expenses against category budgets to flag healthy, warning, or exceeded states.
 */
function computeBudgetStatus(budgets = [], transactions = [], targetMonth = getCurrentMonthKey()) {
  const spentByCategory = new Map();

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    if (toMonthKey(tx.date) !== targetMonth) continue;
    spentByCategory.set(tx.category, (spentByCategory.get(tx.category) || 0) + (Number(tx.amount) || 0));
  }

  return budgets
    .map((b) => {
      const monthlyLimit = Number(b.monthlyLimit) || 0;
      const alertThreshold = Number(b.alertThreshold) || 80;
      const spent = round2(spentByCategory.get(b.category) || 0);
      const remaining = round2(monthlyLimit - spent);
      const utilizationPct = monthlyLimit > 0 ? round2((spent / monthlyLimit) * 100) : 0;

      let status = "healthy";
      if (utilizationPct >= 100) status = "exceeded";
      else if (utilizationPct >= alertThreshold) status = "warning";

      return {
        _id: b._id,
        category: b.category,
        monthlyLimit: round2(monthlyLimit),
        alertThreshold,
        month: targetMonth,
        spent,
        remaining,
        utilizationPct,
        status
      };
    })
    .sort((a, b) => b.utilizationPct - a.utilizationPct);
}

/**
 * Computes a damped blend of 3-month weighted moving average and ordinary least-squares trend.
 */
function projectMetricSeries(values, stepOffset) {
  if (!values || values.length === 0) return 0;
  if (values.length === 1) return Math.max(0, round2(values[0]));

  const recent = values.slice(-3);
  const weights = recent.map((_, idx) => idx + 1);
  const weightSum = weights.reduce((acc, w) => acc + w, 0);
  const wma = recent.reduce((acc, val, idx) => acc + val * weights[idx], 0) / weightSum;

  const n = values.length;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((acc, val) => acc + val, 0) / n;

  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    const dx = i - meanX;
    num += dx * (values[i] - meanY);
    den += dx * dx;
  }

  const slope = den > 0 ? num / den : 0;
  // Dampen slope slightly over longer horizons so outliers do not explode linearly
  const damping = Math.pow(0.88, stepOffset - 1);
  const linearEstimate = meanY + slope * (n - 1 + stepOffset - meanX) * damping;

  const blended = 0.55 * wma + 0.45 * linearEstimate;
  return Math.max(0, round2(blended));
}

/**
 * Generates future monthly cash flow projections and runway summary from historical months.
 */
function forecastCashFlow(monthlyHistory = [], horizonMonths = 6, startingCash = 0) {
  const safeHorizon = Math.max(1, Math.min(24, Number(horizonMonths) || 6));
  const initialCash = Number(startingCash) || 0;

  const history = [...monthlyHistory].sort((a, b) => a.month.localeCompare(b.month));
  const incomeSeries = history.map((m) => Number(m.income) || 0);
  const expenseSeries = history.map((m) => Number(m.expense) || 0);

  const lastMonth = history.length > 0 ? history[history.length - 1].month : getCurrentMonthKey();

  const forecast = [];
  let runningCash = initialCash;

  for (let step = 1; step <= safeHorizon; step += 1) {
    const month = nextMonthKey(lastMonth, step);
    const projectedIncome = projectMetricSeries(incomeSeries, step);
    const projectedExpense = projectMetricSeries(expenseSeries, step);
    const projectedNet = round2(projectedIncome - projectedExpense);
    runningCash = round2(runningCash + projectedNet);

    forecast.push({
      month,
      projectedIncome,
      projectedExpense,
      projectedNet,
      projectedCumulativeCash: runningCash,
      isForecast: true
    });
  }

  const count = history.length || 1;
  const avgMonthlyIncome = round2(incomeSeries.reduce((s, v) => s + v, 0) / count);
  const avgMonthlyExpense = round2(expenseSeries.reduce((s, v) => s + v, 0) / count);
  const avgMonthlyNet = round2(avgMonthlyIncome - avgMonthlyExpense);

  const forecastAvgNet =
    forecast.length > 0
      ? round2(forecast.reduce((s, f) => s + f.projectedNet, 0) / forecast.length)
      : avgMonthlyNet;

  const burnRate = forecastAvgNet < 0 ? round2(Math.abs(forecastAvgNet)) : 0;
  const estimatedRunwayMonths =
    burnRate > 0 ? round2(initialCash / burnRate) : null;

  const combinedSeries = [
    ...history.map((h) => ({
      month: h.month,
      income: h.income,
      expense: h.expense,
      netCashFlow: h.netCashFlow,
      projectedIncome: null,
      projectedExpense: null,
      projectedNet: null,
      isForecast: false
    })),
    ...forecast.map((f) => ({
      month: f.month,
      income: null,
      expense: null,
      netCashFlow: null,
      projectedIncome: f.projectedIncome,
      projectedExpense: f.projectedExpense,
      projectedNet: f.projectedNet,
      projectedCumulativeCash: f.projectedCumulativeCash,
      isForecast: true
    }))
  ];

  return {
    history,
    forecast,
    combinedSeries,
    summary: {
      avgMonthlyIncome,
      avgMonthlyExpense,
      avgMonthlyNet,
      burnRate,
      estimatedRunwayMonths,
      projectedEndingCash: forecast.length > 0 ? forecast[forecast.length - 1].projectedCumulativeCash : round2(initialCash)
    }
  };
}

/**
 * Simulates percentage shifts in revenue/expenses and fixed overhead changes against the baseline forecast.
 */
function runWhatIfSimulation(monthlyHistory = [], params = {}) {
  const {
    revenueDeltaPct = 0,
    expenseDeltaPct = 0,
    fixedCostDelta = 0,
    startingCash = 250000,
    horizonMonths = 6
  } = params;

  const initialCash = Number(startingCash) || 0;
  const revFactor = 1 + (Number(revenueDeltaPct) || 0) / 100;
  const expFactor = 1 + (Number(expenseDeltaPct) || 0) / 100;
  const fixedDelta = Number(fixedCostDelta) || 0;

  const baselineResult = forecastCashFlow(monthlyHistory, horizonMonths, initialCash);

  let simRunningCash = initialCash;
  let simTotalNet = 0;
  let baseTotalNet = 0;

  const series = baselineResult.forecast.map((item) => {
    const simulatedIncome = Math.max(0, round2(item.projectedIncome * revFactor));
    const simulatedExpense = Math.max(0, round2(item.projectedExpense * expFactor + fixedDelta));
    const simulatedNet = round2(simulatedIncome - simulatedExpense);
    simRunningCash = round2(simRunningCash + simulatedNet);

    baseTotalNet += item.projectedNet;
    simTotalNet += simulatedNet;

    return {
      month: item.month,
      baselineIncome: item.projectedIncome,
      baselineExpense: item.projectedExpense,
      baselineNet: item.projectedNet,
      baselineCash: item.projectedCumulativeCash,
      simulatedIncome,
      simulatedExpense,
      simulatedNet,
      simulatedCash: simRunningCash
    };
  });

  const monthsCount = series.length || 1;
  const endingCashBaseline =
    series.length > 0 ? series[series.length - 1].baselineCash : round2(initialCash);
  const endingCashSimulated =
    series.length > 0 ? series[series.length - 1].simulatedCash : round2(initialCash);

  const avgMonthlyNetBaseline = round2(baseTotalNet / monthsCount);
  const avgMonthlyNetSimulated = round2(simTotalNet / monthsCount);
  const monthlyDelta = round2(avgMonthlyNetSimulated - avgMonthlyNetBaseline);
  const netCashImpact = round2(endingCashSimulated - endingCashBaseline);

  const simulatedBurn = avgMonthlyNetSimulated < 0 ? Math.abs(avgMonthlyNetSimulated) : 0;
  const simulatedRunwayMonths =
    simulatedBurn > 0 ? round2(initialCash / simulatedBurn) : null;

  let breakEvenStatus = "Cash-Flow Positive";
  if (avgMonthlyNetSimulated < 0 && endingCashSimulated <= 0) {
    breakEvenStatus = "Cash Depleted in Horizon";
  } else if (avgMonthlyNetSimulated < 0) {
    breakEvenStatus = "Operating at Monthly Burn";
  }

  return {
    params: {
      revenueDeltaPct: Number(revenueDeltaPct) || 0,
      expenseDeltaPct: Number(expenseDeltaPct) || 0,
      fixedCostDelta: fixedDelta,
      startingCash: initialCash,
      horizonMonths: series.length
    },
    series,
    summary: {
      endingCashBaseline,
      endingCashSimulated,
      netCashImpact,
      avgMonthlyNetBaseline,
      avgMonthlyNetSimulated,
      monthlyDelta,
      simulatedRunwayMonths,
      breakEvenStatus
    }
  };
}

module.exports = {
  round2,
  toMonthKey,
  nextMonthKey,
  getCurrentMonthKey,
  aggregateMonthlyCashFlow,
  computeBudgetStatus,
  forecastCashFlow,
  runWhatIfSimulation
};
