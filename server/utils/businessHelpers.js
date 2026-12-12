const Business = require("../models/Business");
const User = require("../models/User");
const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");
const Notification = require("../models/Notification");
const ActivityLog = require("../models/ActivityLog");
const RecurringTransaction = require("../models/RecurringTransaction");
const {
  aggregateMonthlyCashFlow,
  computeBudgetStatus,
  getCurrentMonthKey
} = require("./analyticsEngine");

async function ensureBusinessForOwner(ownerId) {
  let business = await Business.findOne({ ownerId });
  if (!business) {
    const owner = await User.findById(ownerId).lean();
    business = await Business.create({
      ownerId,
      businessName: owner?.businessName || "My Small Business",
      ownerName: owner?.name || "Business Owner",
      contactEmail: owner?.email || "",
      currency: owner?.currency || "INR",
      startingCash: owner?.startingCash ?? 250000
    });
  }
  return business;
}

async function recordActivity(req, { action, entityType, summary }) {
  try {
    await ActivityLog.create({
      businessId: req.businessId,
      actorId: req.userId,
      actorName: req.user?.name || "User",
      actorRole: req.userRole || "owner",
      action,
      entityType,
      summary
    });
  } catch {
    // Non-blocking audit log write
  }
}

function advanceScheduleDate(dateInput, frequency) {
  const base = new Date(dateInput);
  const next = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), 12, 0, 0));

  switch (frequency) {
    case "weekly":
      next.setUTCDate(next.getUTCDate() + 7);
      break;
    case "quarterly":
      next.setUTCMonth(next.getUTCMonth() + 3);
      break;
    case "yearly":
      next.setUTCFullYear(next.getUTCFullYear() + 1);
      break;
    case "monthly":
    default:
      next.setUTCMonth(next.getUTCMonth() + 1);
      break;
  }
  return next;
}

async function upsertNotification(businessId, payload) {
  try {
    await Notification.findOneAndUpdate(
      { businessId, dedupeKey: payload.dedupeKey },
      {
        $setOnInsert: {
          businessId,
          kind: payload.kind,
          severity: payload.severity,
          title: payload.title,
          message: payload.message,
          dedupeKey: payload.dedupeKey,
          isRead: false
        }
      },
      { upsert: true, new: true }
    );
  } catch {
    // Ignore duplicate race
  }
}

async function syncBusinessNotifications(businessId) {
  const [business, budgets, transactions] = await Promise.all([
    ensureBusinessForOwner(businessId),
    Budget.find({ userId: businessId }).lean(),
    Transaction.find({ userId: businessId }).sort({ date: -1 }).lean()
  ]);

  const prefs = business.notificationPrefs || {};
  const currentMonth = getCurrentMonthKey();
  const budgetStatuses = computeBudgetStatus(budgets, transactions, currentMonth);

  for (const b of budgetStatuses) {
    if (b.status === "exceeded" && prefs.budgetExceeded !== false) {
      await upsertNotification(businessId, {
        kind: "budget_exceeded",
        severity: "critical",
        title: `Budget Exceeded: ${b.category}`,
        message: `${b.category} spending reached ${b.utilizationPct}% (${b.spent} of ${b.monthlyLimit}) in ${currentMonth}.`,
        dedupeKey: `budget_exceeded_${b.category}_${currentMonth}`
      });
    } else if (b.status === "warning" && prefs.budgetWarning !== false) {
      await upsertNotification(businessId, {
        kind: "budget_warning",
        severity: "warning",
        title: `Budget Warning: ${b.category}`,
        message: `${b.category} reached ${b.utilizationPct}% of your monthly limit in ${currentMonth}.`,
        dedupeKey: `budget_warning_${b.category}_${currentMonth}`
      });
    }
  }

  const aggregated = aggregateMonthlyCashFlow(transactions);
  const currentCash = (business.startingCash ?? 0) + (aggregated.totals?.netCashFlow ?? 0);
  const lowThreshold = Number(prefs.lowCashThreshold ?? 100000);

  if (prefs.lowCashReserve !== false && currentCash < lowThreshold) {
    await upsertNotification(businessId, {
      kind: "low_cash",
      severity: "critical",
      title: "Low Cash Reserve Alert",
      message: `Current estimated cash reserve (${Math.round(currentCash)}) fell below your threshold (${lowThreshold}).`,
      dedupeKey: `low_cash_${currentMonth}`
    });
  }

  const largeThreshold = Number(prefs.largeTxThreshold ?? 50000);
  if (prefs.largeTransaction !== false) {
    for (const tx of transactions.slice(0, 15)) {
      if (Number(tx.amount) >= largeThreshold) {
        await upsertNotification(businessId, {
          kind: "large_transaction",
          severity: "info",
          title: `Large ${tx.type === "income" ? "Income" : "Expense"} Recorded`,
          message: `${tx.category} (${tx.amount}) recorded on ${new Date(tx.date).toISOString().slice(0, 10)}.`,
          dedupeKey: `large_tx_${tx._id}`
        });
      }
    }
  }
}

async function ensureTransactionIndexes() {
  // Deployed DBs may still carry the legacy unique+sparse index on
  // (userId, recurringId, scheduledDateKey), which rejects every
  // non-recurring transaction after the first as a duplicate null key.
  // Drop it and let Mongoose create the current partial index instead.
  const indexes = await Transaction.collection.indexes();
  for (const idx of indexes) {
    const keys = Object.keys(idx.key || {}).join(",");
    const isRecurringDedupIndex = keys === "userId,recurringId,scheduledDateKey";
    if (isRecurringDedupIndex && idx.unique && !idx.partialFilterExpression) {
      console.log(`Dropping legacy transaction index "${idx.name}"`);
      await Transaction.collection.dropIndex(idx.name);
    }
  }
  await Transaction.createIndexes();
}

async function generateDueRecurringTransactions(businessId) {
  const now = new Date();
  const todayEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59));

  const rules = await RecurringTransaction.find({
    businessId,
    enabled: true,
    nextRunDate: { $lte: todayEnd }
  });

  let generatedCount = 0;
  const createdItems = [];

  for (const rule of rules) {
    let cursor = new Date(rule.nextRunDate);
    let safetyCounter = 0;

    while (cursor <= todayEnd && safetyCounter < 12) {
      safetyCounter += 1;
      if (rule.endDate && cursor > new Date(rule.endDate)) {
        rule.enabled = false;
        break;
      }

      const dateKey = cursor.toISOString().slice(0, 10);
      const exists = await Transaction.findOne({
        userId: businessId,
        recurringId: rule._id,
        scheduledDateKey: dateKey
      }).lean();

      if (!exists) {
        const created = await Transaction.create({
          userId: businessId,
          type: rule.type,
          category: rule.category,
          amount: rule.amount,
          date: cursor,
          description: rule.description ? `${rule.description} (Recurring)` : `${rule.category} (Recurring)`,
          paymentMethod: rule.paymentMethod,
          isRecurring: true,
          recurringId: rule._id,
          scheduledDateKey: dateKey
        });
        generatedCount += 1;
        createdItems.push(created);
      }

      rule.lastGeneratedDate = cursor;
      cursor = advanceScheduleDate(cursor, rule.frequency);
    }

    rule.nextRunDate = cursor;
    await rule.save();
  }

  return { generatedCount, items: createdItems };
}

module.exports = {
  ensureBusinessForOwner,
  recordActivity,
  advanceScheduleDate,
  syncBusinessNotifications,
  generateDueRecurringTransactions,
  ensureTransactionIndexes
};
