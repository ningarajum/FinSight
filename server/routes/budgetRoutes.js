const express = require("express");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const { requireAuth, requirePermission } = require("../middleware/authMiddleware");
const { computeBudgetStatus, getCurrentMonthKey } = require("../utils/analyticsEngine");
const { recordActivity, syncBusinessNotifications } = require("../utils/businessHelpers");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const targetMonth = req.query.month && /^\d{4}-\d{2}$/.test(req.query.month)
      ? req.query.month
      : getCurrentMonthKey();

    const [budgets, transactions] = await Promise.all([
      Budget.find({ userId: req.businessId }).lean(),
      Transaction.find({ userId: req.businessId, type: "expense" }).lean()
    ]);

    const items = computeBudgetStatus(budgets, transactions, targetMonth);
    return res.json({ success: true, month: targetMonth, budgets: items });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/", requirePermission("manageBudgets"), async (req, res) => {
  try {
    const { category, monthlyLimit, alertThreshold } = req.body;
    const limitNum = Number(monthlyLimit);

    if (!category || Number.isNaN(limitNum) || limitNum <= 0) {
      return res.status(400).json({
        success: false,
        message: "Category and a positive monthly limit are required."
      });
    }

    const thresholdNum = Number(alertThreshold) || 80;

    const budget = await Budget.findOneAndUpdate(
      { userId: req.businessId, category: String(category).trim() },
      {
        monthlyLimit: limitNum,
        alertThreshold: Math.min(100, Math.max(10, thresholdNum))
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    await recordActivity(req, {
      action: "UPSERT_BUDGET",
      entityType: "Budget",
      summary: `Set budget cap for ${budget.category}: ${budget.monthlyLimit}`
    });
    syncBusinessNotifications(req.businessId).catch(() => {});

    return res.status(201).json({ success: true, budget });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put("/:id", requirePermission("manageBudgets"), async (req, res) => {
  try {
    const { monthlyLimit, alertThreshold } = req.body;
    const updates = {};

    if (monthlyLimit !== undefined) {
      const limitNum = Number(monthlyLimit);
      if (Number.isNaN(limitNum) || limitNum <= 0) {
        return res.status(400).json({ success: false, message: "Monthly limit must be positive." });
      }
      updates.monthlyLimit = limitNum;
    }

    if (alertThreshold !== undefined) {
      updates.alertThreshold = Math.min(100, Math.max(10, Number(alertThreshold) || 80));
    }

    const updated = await Budget.findOneAndUpdate(
      { _id: req.params.id, userId: req.businessId },
      updates,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Budget not found" });
    }

    await recordActivity(req, {
      action: "UPDATE_BUDGET",
      entityType: "Budget",
      summary: `Updated budget cap for ${updated.category}: ${updated.monthlyLimit}`
    });
    syncBusinessNotifications(req.businessId).catch(() => {});

    return res.json({ success: true, budget: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete("/:id", requirePermission("manageBudgets"), async (req, res) => {
  try {
    const deleted = await Budget.findOneAndDelete({ _id: req.params.id, userId: req.businessId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Budget not found" });
    }

    await recordActivity(req, {
      action: "DELETE_BUDGET",
      entityType: "Budget",
      summary: `Removed budget limit for ${deleted.category}`
    });

    return res.json({ success: true, message: "Budget deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
