const express = require("express");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const { requireAuth, requirePermission } = require("../middleware/authMiddleware");
const {
  aggregateMonthlyCashFlow,
  computeBudgetStatus,
  getCurrentMonthKey
} = require("../utils/analyticsEngine");
const { ensureBusinessForOwner, recordActivity } = require("../utils/businessHelpers");

const router = express.Router();
router.use(requireAuth);

function resolveDateWindow(query) {
  const now = new Date();
  const period = query.period || "monthly";
  let startDate;
  let endDate;

  if (query.startDate || query.endDate) {
    startDate = query.startDate ? new Date(`${query.startDate}T00:00:00.000Z`) : new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
    endDate = query.endDate ? new Date(`${query.endDate}T23:59:59.999Z`) : now;
    return { period: "custom", startDate, endDate };
  }

  if (period === "quarterly") {
    const qStartMonth = Math.floor(now.getUTCMonth() / 3) * 3;
    startDate = new Date(Date.UTC(now.getUTCFullYear(), qStartMonth, 1, 0, 0, 0));
    endDate = new Date(Date.UTC(now.getUTCFullYear(), qStartMonth + 3, 0, 23, 59, 59, 999));
  } else if (period === "annual") {
    startDate = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0));
    endDate = new Date(Date.UTC(now.getUTCFullYear(), 11, 31, 23, 59, 59, 999));
  } else {
    startDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));
    endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999));
  }

  return { period, startDate, endDate };
}

async function buildReportPayload(businessId, query) {
  const { period, startDate, endDate } = resolveDateWindow(query);

  const [business, transactions, budgets] = await Promise.all([
    ensureBusinessForOwner(businessId),
    Transaction.find({
      userId: businessId,
      date: { $gte: startDate, $lte: endDate }
    })
      .sort({ date: -1 })
      .lean(),
    Budget.find({ userId: businessId }).lean()
  ]);

  const aggregated = aggregateMonthlyCashFlow(transactions);
  const targetMonth = startDate.toISOString().slice(0, 7) || getCurrentMonthKey();

  // Compute budget vs actual across the selected date window
  const spentInRange = new Map();
  for (const tx of transactions) {
    if (tx.type === "expense") {
      spentInRange.set(tx.category, (spentInRange.get(tx.category) || 0) + Number(tx.amount || 0));
    }
  }
  const monthSpan = Math.max(
    1,
    (endDate.getUTCFullYear() - startDate.getUTCFullYear()) * 12 +
      (endDate.getUTCMonth() - startDate.getUTCMonth()) +
      1
  );

  const budgetComparison =
    period === "monthly"
      ? computeBudgetStatus(budgets, transactions, targetMonth)
      : budgets.map((b) => {
          const proratedLimit = Math.round(Number(b.monthlyLimit) * monthSpan);
          const spent = Math.round(spentInRange.get(b.category) || 0);
          const utilizationPct = proratedLimit > 0 ? Math.round((spent / proratedLimit) * 10000) / 100 : 0;
          const status =
            utilizationPct >= 100
              ? "exceeded"
              : utilizationPct >= (b.alertThreshold || 80)
                ? "warning"
                : "healthy";
          return {
            _id: b._id,
            category: b.category,
            monthlyLimit: proratedLimit,
            spent,
            remaining: proratedLimit - spent,
            utilizationPct,
            status
          };
        });

  return {
    businessName: business.businessName,
    currency: business.currency || "INR",
    period,
    startDate: startDate.toISOString().slice(0, 10),
    endDate: endDate.toISOString().slice(0, 10),
    transactionCount: transactions.length,
    totals: aggregated.totals,
    monthlyCashFlow: aggregated.monthly,
    categoryBreakdown: aggregated.categoryBreakdown,
    budgetComparison
  };
}

function buildSimplePdfBuffer(lines) {
  const safeText = (str) =>
    String(str)
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");

  const commands = ["BT", "/F1 11 Tf", "48 760 Td", "15 TL"];
  lines.slice(0, 44).forEach((line, idx) => {
    if (idx === 0) {
      commands.push(`/F1 14 Tf (${safeText(line)}) Tj T* /F1 10 Tf`);
    } else {
      commands.push(`(${safeText(line)}) Tj T*`);
    }
  });
  commands.push("ET");

  const streamContent = commands.join("\n");
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${Buffer.byteLength(streamContent, "utf8")} >> stream\n${streamContent}\nendstream endobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefStart = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, "utf8");
}

router.get("/summary", async (req, res) => {
  try {
    const report = await buildReportPayload(req.businessId, req.query);
    return res.json({ success: true, report });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get("/export/csv", requirePermission("runExports"), async (req, res) => {
  try {
    const report = await buildReportPayload(req.businessId, req.query);
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

    const rows = [
      ["FinSight Financial Statement", report.businessName, `${report.startDate} to ${report.endDate}`].map(esc).join(","),
      ["Total Income", report.totals.totalIncome, "Total Expenses", report.totals.totalExpense, "Net Cash Flow", report.totals.netCashFlow].map(esc).join(","),
      "",
      ["Category Spending", "Amount", "Share (%)"].map(esc).join(","),
      ...report.categoryBreakdown.expense.map((c) => [c.category, c.amount, c.sharePct].map(esc).join(",")),
      "",
      ["Budget Category", "Limit", "Spent", "Remaining", "Utilization (%)", "Status"].map(esc).join(","),
      ...report.budgetComparison.map((b) =>
        [b.category, b.monthlyLimit, b.spent, b.remaining, b.utilizationPct, b.status].map(esc).join(",")
      )
    ];

    await recordActivity(req, {
      action: "EXPORT_REPORT_CSV",
      entityType: "Report",
      summary: `Exported ${report.period} CSV statement (${report.startDate} to ${report.endDate})`
    });

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename=finsight-report-${report.period}.csv`);
    return res.send(rows.join("\n"));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.get("/export/pdf", requirePermission("runExports"), async (req, res) => {
  try {
    const report = await buildReportPayload(req.businessId, req.query);
    const ccy = report.currency === "USD" ? "USD " : "INR ";

    const lines = [
      `FinSight Financial Statement - ${report.businessName}`,
      `Period: ${report.period.toUpperCase()} (${report.startDate} to ${report.endDate})`,
      `Transactions Included: ${report.transactionCount}`,
      "----------------------------------------------------------------",
      `Total Income:    ${ccy}${report.totals.totalIncome}`,
      `Total Expenses:  ${ccy}${report.totals.totalExpense}`,
      `Net Cash Flow:   ${ccy}${report.totals.netCashFlow}`,
      `Profit Margin:   ${report.totals.profitMarginPct}%`,
      "----------------------------------------------------------------",
      "CATEGORY EXPENSE BREAKDOWN:",
      ...report.categoryBreakdown.expense.slice(0, 10).map(
        (c) => `  - ${c.category}: ${ccy}${c.amount} (${c.sharePct}%)`
      ),
      "----------------------------------------------------------------",
      "BUDGET VS ACTUAL:",
      ...report.budgetComparison.slice(0, 10).map(
        (b) => `  - ${b.category}: Spent ${ccy}${b.spent} / Cap ${ccy}${b.monthlyLimit} (${b.utilizationPct}% - ${b.status})`
      ),
      "----------------------------------------------------------------",
      "MONTHLY CASH FLOW:",
      ...report.monthlyCashFlow.slice(0, 12).map(
        (m) => `  - ${m.month}: In ${ccy}${m.income} | Out ${ccy}${m.expense} | Net ${ccy}${m.netCashFlow}`
      )
    ];

    await recordActivity(req, {
      action: "EXPORT_REPORT_PDF",
      entityType: "Report",
      summary: `Exported ${report.period} PDF statement (${report.startDate} to ${report.endDate})`
    });

    const pdfBuffer = buildSimplePdfBuffer(lines);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=finsight-report-${report.period}.pdf`);
    return res.send(pdfBuffer);
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
