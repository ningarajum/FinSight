const express = require("express");
const FinancialGoal = require("../models/FinancialGoal");
const Transaction = require("../models/Transaction");
const { requireAuth, requirePermission } = require("../middleware/authMiddleware");
const { aggregateMonthlyCashFlow } = require("../utils/analyticsEngine");
const { ensureBusinessForOwner, recordActivity } = require("../utils/businessHelpers");

const router = express.Router();
router.use(requireAuth);

function enrichGoal(goal, business, totals) {
  const manual = Number(goal.manualContribution) || 0;
  let syncedBase = 0;

  if (goal.autoSyncFromRecords !== false) {
    if (goal.goalType === "cash_reserve") {
      syncedBase = Math.max(0, (business.startingCash ?? 0) + (totals.netCashFlow ?? 0));
    } else if (goal.goalType === "revenue_milestone") {
      syncedBase = totals.totalIncome ?? 0;
    } else {
      syncedBase = Math.max(0, totals.netCashFlow ?? 0);
    }
  }

  const currentAmount = Math.round(syncedBase + manual);
  const targetAmount = Number(goal.targetAmount) || 1;
  const progressPct = Math.min(100, Math.round((currentAmount / targetAmount) * 10000) / 100);
  const remainingAmount = Math.max(0, targetAmount - currentAmount);

  return {
    ...goal,
    currentAmount,
    progressPct,
    remainingAmount,
    status: currentAmount >= targetAmount ? "achieved" : "in_progress"
  };
}

router.get("/", async (req, res) => {
  try {
    const [business, goals, transactions] = await Promise.all([
      ensureBusinessForOwner(req.businessId),
      FinancialGoal.find({ businessId: req.businessId }).sort({ targetDate: 1 }).lean(),
      Transaction.find({ userId: req.businessId }).lean()
    ]);

    const { totals } = aggregateMonthlyCashFlow(transactions);
    const enriched = goals.map((g) => enrichGoal(g, business, totals));
    return res.json({ success: true, goals: enriched });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/", requirePermission("manageGoals"), async (req, res) => {
  try {
    const { title, goalType, targetAmount, manualContribution, autoSyncFromRecords, targetDate, notes } = req.body;
    if (!title || !targetAmount || !targetDate) {
      return res.status(400).json({
        success: false,
        message: "Goal title, target amount, and target date are required."
      });
    }

    const numTarget = Number(targetAmount);
    if (Number.isNaN(numTarget) || numTarget <= 0) {
      return res.status(400).json({ success: false, message: "Target amount must be positive." });
    }

    const created = await FinancialGoal.create({
      businessId: req.businessId,
      title: String(title).trim(),
      goalType: goalType || "cash_reserve",
      targetAmount: numTarget,
      manualContribution: Number(manualContribution) >= 0 ? Number(manualContribution) : 0,
      autoSyncFromRecords: autoSyncFromRecords !== undefined ? Boolean(autoSyncFromRecords) : true,
      targetDate: new Date(`${String(targetDate).slice(0, 10)}T12:00:00.000Z`),
      notes: notes ? String(notes).trim() : ""
    });

    await recordActivity(req, {
      action: "CREATE_GOAL",
      entityType: "FinancialGoal",
      summary: `Set financial goal "${created.title}" (${created.targetAmount})`
    });

    return res.status(201).json({ success: true, goal: created });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put("/:id", requirePermission("manageGoals"), async (req, res) => {
  try {
    const { title, goalType, targetAmount, manualContribution, autoSyncFromRecords, targetDate, notes } = req.body;
    const updates = {};

    if (title) updates.title = String(title).trim();
    if (goalType) updates.goalType = goalType;
    if (targetAmount !== undefined) {
      const num = Number(targetAmount);
      if (Number.isNaN(num) || num <= 0) {
        return res.status(400).json({ success: false, message: "Target amount must be positive." });
      }
      updates.targetAmount = num;
    }
    if (manualContribution !== undefined && Number(manualContribution) >= 0) {
      updates.manualContribution = Number(manualContribution);
    }
    if (autoSyncFromRecords !== undefined) updates.autoSyncFromRecords = Boolean(autoSyncFromRecords);
    if (targetDate) updates.targetDate = new Date(`${String(targetDate).slice(0, 10)}T12:00:00.000Z`);
    if (notes !== undefined) updates.notes = String(notes).trim();

    const updated = await FinancialGoal.findOneAndUpdate(
      { _id: req.params.id, businessId: req.businessId },
      updates,
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Financial goal not found" });
    }

    await recordActivity(req, {
      action: "UPDATE_GOAL",
      entityType: "FinancialGoal",
      summary: `Updated financial goal "${updated.title}"`
    });

    return res.json({ success: true, goal: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete("/:id", requirePermission("manageGoals"), async (req, res) => {
  try {
    const deleted = await FinancialGoal.findOneAndDelete({
      _id: req.params.id,
      businessId: req.businessId
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Financial goal not found" });
    }

    await recordActivity(req, {
      action: "DELETE_GOAL",
      entityType: "FinancialGoal",
      summary: `Deleted financial goal "${deleted.title}"`
    });

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
