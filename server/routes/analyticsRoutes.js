const express = require("express");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const Scenario = require("../models/Scenario");
const { requireAuth } = require("../middleware/authMiddleware");
const {
  aggregateMonthlyCashFlow,
  computeBudgetStatus,
  forecastCashFlow,
  runWhatIfSimulation,
  getCurrentMonthKey
} = require("../utils/analyticsEngine");
const { ensureBusinessForOwner, recordActivity } = require("../utils/businessHelpers");

const router = express.Router();
router.use(requireAuth);

router.get("/overview", async (req, res) => {
  try {
    const targetMonth = req.query.month && /^\d{4}-\d{2}$/.test(req.query.month)
      ? req.query.month
      : getCurrentMonthKey();

    const [business, transactions, budgets] = await Promise.all([
      ensureBusinessForOwner(req.businessId),
      Transaction.find({ userId: req.businessId }).sort({ date: -1 }).lean(),
      Budget.find({ userId: req.businessId }).lean()
    ]);

    const aggregated = aggregateMonthlyCashFlow(transactions);
    const budgetStatus = computeBudgetStatus(budgets, transactions, targetMonth);
    const forecastSummary = forecastCashFlow(
      aggregated.monthly,
      6,
      business?.startingCash ?? 250000
    );

    const currentMonthMetrics = aggregated.monthly.find((m) => m.month === targetMonth) || {
      month: targetMonth,
      income: 0,
      expense: 0,
      netCashFlow: 0,
      profitMarginPct: 0
    };

    return res.json({
      success: true,
      targetMonth,
      totals: aggregated.totals,
      currentMonth: currentMonthMetrics,
      monthlySeries: aggregated.monthly,
      categoryBreakdown: aggregated.categoryBreakdown,
      budgetStatus,
      forecastSummary: forecastSummary.summary,
      recentTransactions: transactions.slice(0, 6)
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get("/forecast", async (req, res) => {
  try {
    const horizon = Math.max(1, Math.min(24, Number(req.query.months) || 6));
    const [business, transactions] = await Promise.all([
      ensureBusinessForOwner(req.businessId),
      Transaction.find({ userId: req.businessId }).sort({ date: 1 }).lean()
    ]);

    const aggregated = aggregateMonthlyCashFlow(transactions);
    const result = forecastCashFlow(aggregated.monthly, horizon, business?.startingCash ?? 250000);

    return res.json({
      success: true,
      startingCash: business?.startingCash ?? 250000,
      ...result
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/simulate", async (req, res) => {
  try {
    const [business, transactions] = await Promise.all([
      ensureBusinessForOwner(req.businessId),
      Transaction.find({ userId: req.businessId }).sort({ date: 1 }).lean()
    ]);

    const aggregated = aggregateMonthlyCashFlow(transactions);
    const simulation = runWhatIfSimulation(aggregated.monthly, {
      revenueDeltaPct: req.body.revenueDeltaPct ?? 0,
      expenseDeltaPct: req.body.expenseDeltaPct ?? 0,
      fixedCostDelta: req.body.fixedCostDelta ?? 0,
      startingCash: req.body.startingCash ?? business?.startingCash ?? 250000,
      horizonMonths: req.body.horizonMonths ?? 6
    });

    return res.json({ success: true, ...simulation });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get("/scenarios", async (req, res) => {
  try {
    const scenarios = await Scenario.find({ userId: req.businessId }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, scenarios });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/scenarios", async (req, res) => {
  try {
    const { name, revenueDeltaPct, expenseDeltaPct, fixedCostDelta, horizonMonths, notes } = req.body;
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: "Scenario name is required." });
    }

    const created = await Scenario.create({
      userId: req.businessId,
      name: String(name).trim(),
      revenueDeltaPct: Number(revenueDeltaPct) || 0,
      expenseDeltaPct: Number(expenseDeltaPct) || 0,
      fixedCostDelta: Number(fixedCostDelta) || 0,
      horizonMonths: Number(horizonMonths) || 6,
      notes: notes ? String(notes).trim() : ""
    });

    await recordActivity(req, {
      action: "SAVE_SCENARIO",
      entityType: "Scenario",
      summary: `Saved What-If scenario "${created.name}"`
    });

    return res.status(201).json({ success: true, scenario: created });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete("/scenarios/:id", async (req, res) => {
  try {
    const deleted = await Scenario.findOneAndDelete({ _id: req.params.id, userId: req.businessId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Scenario not found" });
    }

    await recordActivity(req, {
      action: "DELETE_SCENARIO",
      entityType: "Scenario",
      summary: `Deleted What-If scenario "${deleted.name}"`
    });

    return res.json({ success: true, message: "Scenario deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
