const express = require("express");
const Transaction = require("../models/Transaction");
const { requireAuth, requirePermission } = require("../middleware/authMiddleware");
const { recordActivity, syncBusinessNotifications } = require("../utils/businessHelpers");

const router = express.Router();
router.use(requireAuth);

function buildFilterQuery(userId, queryParams) {
  const filter = { userId };
  const { type, category, search, month, startDate, endDate } = queryParams;

  if (type === "income" || type === "expense") {
    filter.type = type;
  }
  if (category && category !== "all") {
    filter.category = category;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ description: regex }, { category: regex }, { paymentMethod: regex }];
  }
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [yr, mo] = month.split("-").map(Number);
    const start = new Date(Date.UTC(yr, mo - 1, 1, 0, 0, 0));
    const end = new Date(Date.UTC(yr, mo, 0, 23, 59, 59, 999));
    filter.date = { $gte: start, $lte: end };
  } else if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(`${startDate}T00:00:00.000Z`);
    if (endDate) filter.date.$lte = new Date(`${endDate}T23:59:59.999Z`);
  }

  return filter;
}

router.get("/", async (req, res) => {
  try {
    const filter = buildFilterQuery(req.businessId, req.query);
    const transactions = await Transaction.find(filter).sort({ date: -1, createdAt: -1 }).lean();
    return res.json({ success: true, transactions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get("/export/csv", requirePermission("runExports"), async (req, res) => {
  try {
    const filter = buildFilterQuery(req.businessId, req.query);
    const transactions = await Transaction.find(filter).sort({ date: -1 }).lean();

    const header = ["Date", "Type", "Category", "Amount", "Payment Method", "Recurring", "Description"];
    const escapeCsv = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

    const lines = [
      header.join(","),
      ...transactions.map((t) =>
        [
          new Date(t.date).toISOString().slice(0, 10),
          t.type,
          t.category,
          t.amount,
          t.paymentMethod,
          t.isRecurring ? "Yes" : "No",
          t.description
        ]
          .map(escapeCsv)
          .join(",")
      )
    ];

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=finsight-transactions.csv");
    return res.send(lines.join("\n"));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/", requirePermission("manageTransactions"), async (req, res) => {
  try {
    const { type, category, amount, date, description, paymentMethod, isRecurring } = req.body;
    if (!type || !category || !amount || !date) {
      return res.status(400).json({
        success: false,
        message: "Type, category, amount, and date are required."
      });
    }

    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({ success: false, message: "Amount must be greater than zero." });
    }

    const normalizedDate = String(date).length === 10 ? new Date(`${date}T12:00:00.000Z`) : new Date(date);

    const created = await Transaction.create({
      userId: req.businessId,
      type,
      category: String(category).trim(),
      amount: numericAmount,
      date: normalizedDate,
      description: description ? String(description).trim() : "",
      paymentMethod: paymentMethod || "Bank Transfer",
      isRecurring: Boolean(isRecurring)
    });

    await recordActivity(req, {
      action: "CREATE_TRANSACTION",
      entityType: "Transaction",
      summary: `Recorded ${created.type}: ${created.category} (${created.amount})`
    });
    syncBusinessNotifications(req.businessId).catch(() => {});

    return res.status(201).json({ success: true, transaction: created });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put("/:id", requirePermission("manageTransactions"), async (req, res) => {
  try {
    const { type, category, amount, date, description, paymentMethod, isRecurring } = req.body;
    const updates = {};

    if (type === "income" || type === "expense") updates.type = type;
    if (category) updates.category = String(category).trim();
    if (amount !== undefined) {
      const numericAmount = Number(amount);
      if (Number.isNaN(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ success: false, message: "Amount must be greater than zero." });
      }
      updates.amount = numericAmount;
    }
    if (date) {
      updates.date = String(date).length === 10 ? new Date(`${date}T12:00:00.000Z`) : new Date(date);
    }
    if (description !== undefined) updates.description = String(description).trim();
    if (paymentMethod) updates.paymentMethod = paymentMethod;
    if (isRecurring !== undefined) updates.isRecurring = Boolean(isRecurring);

    const updated = await Transaction.findOneAndUpdate(
      { _id: req.params.id, userId: req.businessId },
      updates,
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Transaction not found" });
    }

    await recordActivity(req, {
      action: "UPDATE_TRANSACTION",
      entityType: "Transaction",
      summary: `Updated ${updated.type}: ${updated.category} (${updated.amount})`
    });
    syncBusinessNotifications(req.businessId).catch(() => {});

    return res.json({ success: true, transaction: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete("/:id", requirePermission("manageTransactions"), async (req, res) => {
  try {
    const deleted = await Transaction.findOneAndDelete({ _id: req.params.id, userId: req.businessId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Transaction not found" });
    }

    await recordActivity(req, {
      action: "DELETE_TRANSACTION",
      entityType: "Transaction",
      summary: `Deleted ${deleted.type}: ${deleted.category} (${deleted.amount})`
    });

    return res.json({ success: true, message: "Transaction deleted" });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
