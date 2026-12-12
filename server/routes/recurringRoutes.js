const express = require("express");
const RecurringTransaction = require("../models/RecurringTransaction");
const { requireAuth, requirePermission } = require("../middleware/authMiddleware");
const {
  generateDueRecurringTransactions,
  recordActivity
} = require("../utils/businessHelpers");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const rules = await RecurringTransaction.find({ businessId: req.businessId })
      .sort({ enabled: -1, nextRunDate: 1 })
      .lean();
    return res.json({ success: true, recurring: rules });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/", requirePermission("manageTransactions"), async (req, res) => {
  try {
    const {
      type,
      category,
      amount,
      description,
      paymentMethod,
      frequency,
      startDate,
      endDate,
      enabled
    } = req.body;

    if (!type || !category || !amount || !startDate) {
      return res.status(400).json({
        success: false,
        message: "Type, category, amount, and start date are required."
      });
    }

    const numAmount = Number(amount);
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ success: false, message: "Amount must be positive." });
    }

    const start = new Date(`${String(startDate).slice(0, 10)}T12:00:00.000Z`);
    const end = endDate ? new Date(`${String(endDate).slice(0, 10)}T12:00:00.000Z`) : null;

    const created = await RecurringTransaction.create({
      businessId: req.businessId,
      createdBy: req.userId,
      type,
      category: String(category).trim(),
      amount: numAmount,
      description: description ? String(description).trim() : "",
      paymentMethod: paymentMethod || "Bank Transfer",
      frequency: frequency || "monthly",
      startDate: start,
      endDate: end,
      nextRunDate: start,
      enabled: enabled !== undefined ? Boolean(enabled) : true
    });

    await recordActivity(req, {
      action: "CREATE_RECURRING",
      entityType: "RecurringTransaction",
      summary: `Created ${created.frequency} recurring ${created.type}: ${created.category} (${created.amount})`
    });

    return res.status(201).json({ success: true, recurring: created });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put("/:id", requirePermission("manageTransactions"), async (req, res) => {
  try {
    const updates = {};
    const { type, category, amount, description, paymentMethod, frequency, startDate, endDate, enabled } = req.body;

    if (type === "income" || type === "expense") updates.type = type;
    if (category) updates.category = String(category).trim();
    if (amount !== undefined) {
      const num = Number(amount);
      if (Number.isNaN(num) || num <= 0) {
        return res.status(400).json({ success: false, message: "Amount must be positive." });
      }
      updates.amount = num;
    }
    if (description !== undefined) updates.description = String(description).trim();
    if (paymentMethod) updates.paymentMethod = paymentMethod;
    if (frequency) updates.frequency = frequency;
    if (startDate) {
      updates.startDate = new Date(`${String(startDate).slice(0, 10)}T12:00:00.000Z`);
    }
    if (endDate !== undefined) {
      updates.endDate = endDate ? new Date(`${String(endDate).slice(0, 10)}T12:00:00.000Z`) : null;
    }
    if (enabled !== undefined) updates.enabled = Boolean(enabled);

    const updated = await RecurringTransaction.findOneAndUpdate(
      { _id: req.params.id, businessId: req.businessId },
      updates,
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Recurring rule not found" });
    }

    await recordActivity(req, {
      action: "UPDATE_RECURRING",
      entityType: "RecurringTransaction",
      summary: `Updated recurring ${updated.category} (${updated.frequency})`
    });

    return res.json({ success: true, recurring: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.patch("/:id/toggle", requirePermission("manageTransactions"), async (req, res) => {
  try {
    const existing = await RecurringTransaction.findOne({
      _id: req.params.id,
      businessId: req.businessId
    });
    if (!existing) {
      return res.status(404).json({ success: false, message: "Recurring rule not found" });
    }

    existing.enabled = !existing.enabled;
    await existing.save();

    await recordActivity(req, {
      action: existing.enabled ? "ENABLE_RECURRING" : "DISABLE_RECURRING",
      entityType: "RecurringTransaction",
      summary: `${existing.enabled ? "Enabled" : "Paused"} recurring ${existing.category}`
    });

    return res.json({ success: true, recurring: existing });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/process-due", requirePermission("manageTransactions"), async (req, res) => {
  try {
    const result = await generateDueRecurringTransactions(req.businessId);
    if (result.generatedCount > 0) {
      await recordActivity(req, {
        action: "RUN_RECURRING_GENERATION",
        entityType: "RecurringTransaction",
        summary: `Generated ${result.generatedCount} due recurring transaction(s) with duplicate protection`
      });
    }
    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete("/:id", requirePermission("manageTransactions"), async (req, res) => {
  try {
    const deleted = await RecurringTransaction.findOneAndDelete({
      _id: req.params.id,
      businessId: req.businessId
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Recurring rule not found" });
    }

    await recordActivity(req, {
      action: "DELETE_RECURRING",
      entityType: "RecurringTransaction",
      summary: `Deleted recurring rule: ${deleted.category}`
    });

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
