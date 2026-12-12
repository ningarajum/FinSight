const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Business = require("../models/Business");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const Scenario = require("../models/Scenario");
const RecurringTransaction = require("../models/RecurringTransaction");
const FinancialGoal = require("../models/FinancialGoal");
const ActivityLog = require("../models/ActivityLog");
const { syncBusinessNotifications } = require("./businessHelpers");

const DEMO_EMAIL = "demo@finsight.app";

function buildDateForMonthOffset(monthsAgo, day) {
  const now = new Date();
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, day, 12, 0, 0));
  return target;
}

function buildDemoTransactions(userId) {
  const monthlyTemplates = [
    // 5 months ago -> current month (0 months ago)
    {
      offset: 5,
      incomes: [
        { category: "Product Sales", amount: 142000, day: 6, desc: "Retail & online store orders", method: "Bank Transfer", recurring: true },
        { category: "Consulting", amount: 48000, day: 18, desc: "Client advisory retainer", method: "UPI", recurring: false }
      ],
      expenses: [
        { category: "Payroll", amount: 62000, day: 1, desc: "Team monthly salaries", method: "Bank Transfer", recurring: true },
        { category: "Rent & Utilities", amount: 24000, day: 3, desc: "Studio rent & electricity", method: "Bank Transfer", recurring: true },
        { category: "Inventory", amount: 28000, day: 10, desc: "Raw materials restock", method: "Card", recurring: false },
        { category: "Marketing", amount: 14000, day: 14, desc: "Social & search campaigns", method: "Card", recurring: false },
        { category: "Software & Tools", amount: 7500, day: 20, desc: "Cloud hosting & SaaS", method: "Card", recurring: true }
      ]
    },
    {
      offset: 4,
      incomes: [
        { category: "Product Sales", amount: 156000, day: 7, desc: "Monthly product shipments", method: "Bank Transfer", recurring: true },
        { category: "Consulting", amount: 52000, day: 19, desc: "Design sprint package", method: "Bank Transfer", recurring: false }
      ],
      expenses: [
        { category: "Payroll", amount: 62000, day: 1, desc: "Team monthly salaries", method: "Bank Transfer", recurring: true },
        { category: "Rent & Utilities", amount: 24500, day: 3, desc: "Studio rent & internet", method: "Bank Transfer", recurring: true },
        { category: "Inventory", amount: 31000, day: 11, desc: "Packaging & supplies", method: "Card", recurring: false },
        { category: "Marketing", amount: 16500, day: 15, desc: "Festival campaign ads", method: "Card", recurring: false },
        { category: "Software & Tools", amount: 7500, day: 20, desc: "Cloud hosting & SaaS", method: "Card", recurring: true }
      ]
    },
    {
      offset: 3,
      incomes: [
        { category: "Product Sales", amount: 168000, day: 8, desc: "Wholesale & storefront sales", method: "Bank Transfer", recurring: true },
        { category: "Subscriptions", amount: 34000, day: 16, desc: "Monthly care plan members", method: "UPI", recurring: true }
      ],
      expenses: [
        { category: "Payroll", amount: 65000, day: 1, desc: "Team salaries + bonus", method: "Bank Transfer", recurring: true },
        { category: "Rent & Utilities", amount: 24500, day: 3, desc: "Studio rent & power", method: "Bank Transfer", recurring: true },
        { category: "Inventory", amount: 33000, day: 12, desc: "Vendor bulk purchase", method: "Bank Transfer", recurring: false },
        { category: "Marketing", amount: 18000, day: 17, desc: "Creator collaborations", method: "UPI", recurring: false },
        { category: "Taxes & Fees", amount: 12000, day: 24, desc: "Quarterly GST filing", method: "Bank Transfer", recurring: false }
      ]
    },
    {
      offset: 2,
      incomes: [
        { category: "Product Sales", amount: 174000, day: 5, desc: "Direct-to-customer orders", method: "Bank Transfer", recurring: true },
        { category: "Consulting", amount: 61000, day: 15, desc: "Custom corporate order", method: "Bank Transfer", recurring: false },
        { category: "Subscriptions", amount: 36000, day: 22, desc: "Recurring plan renewals", method: "UPI", recurring: true }
      ],
      expenses: [
        { category: "Payroll", amount: 65000, day: 1, desc: "Team monthly salaries", method: "Bank Transfer", recurring: true },
        { category: "Rent & Utilities", amount: 25000, day: 4, desc: "Office rent & water", method: "Bank Transfer", recurring: true },
        { category: "Inventory", amount: 36000, day: 9, desc: "Seasonal stock purchase", method: "Card", recurring: false },
        { category: "Marketing", amount: 21000, day: 14, desc: "Performance marketing", method: "Card", recurring: false },
        { category: "Software & Tools", amount: 8200, day: 20, desc: "CRM & analytics tools", method: "Card", recurring: true }
      ]
    },
    {
      offset: 1,
      incomes: [
        { category: "Product Sales", amount: 189000, day: 6, desc: "Peak monthly retail orders", method: "Bank Transfer", recurring: true },
        { category: "Subscriptions", amount: 39000, day: 18, desc: "Recurring member plans", method: "UPI", recurring: true },
        { category: "Consulting", amount: 42000, day: 23, desc: "Brand strategy workshop", method: "Bank Transfer", recurring: false }
      ],
      expenses: [
        { category: "Payroll", amount: 68000, day: 1, desc: "Team monthly salaries", method: "Bank Transfer", recurring: true },
        { category: "Rent & Utilities", amount: 25000, day: 3, desc: "Studio rent & utilities", method: "Bank Transfer", recurring: true },
        { category: "Inventory", amount: 38500, day: 11, desc: "Fulfillment stock & boxes", method: "Card", recurring: false },
        { category: "Marketing", amount: 22500, day: 16, desc: "Paid ads & newsletters", method: "Card", recurring: false },
        { category: "Software & Tools", amount: 8200, day: 20, desc: "CRM & cloud stack", method: "Card", recurring: true }
      ]
    },
    {
      offset: 0,
      incomes: [
        { category: "Product Sales", amount: 196000, day: 4, desc: "Current month sales batch", method: "Bank Transfer", recurring: true },
        { category: "Subscriptions", amount: 42000, day: 8, desc: "Active recurring members", method: "UPI", recurring: true },
        { category: "Consulting", amount: 46000, day: 9, desc: "B2B onboarding contract", method: "Bank Transfer", recurring: false }
      ],
      expenses: [
        { category: "Payroll", amount: 68000, day: 1, desc: "Team monthly salaries", method: "Bank Transfer", recurring: true },
        { category: "Rent & Utilities", amount: 25500, day: 3, desc: "Studio rent & power bill", method: "Bank Transfer", recurring: true },
        { category: "Inventory", amount: 34000, day: 5, desc: "Monthly stock replenishment", method: "Card", recurring: false },
        { category: "Marketing", amount: 27000, day: 7, desc: "Year-end launch campaign", method: "Card", recurring: false },
        { category: "Software & Tools", amount: 8800, day: 8, desc: "SaaS & payment gateway fees", method: "Card", recurring: true },
        { category: "Taxes & Fees", amount: 14500, day: 9, desc: "Advance tax & compliance", method: "Bank Transfer", recurring: false }
      ]
    }
  ];

  const rows = [];
  for (const monthBlock of monthlyTemplates) {
    for (const item of monthBlock.incomes) {
      rows.push({
        userId,
        type: "income",
        category: item.category,
        amount: item.amount,
        date: buildDateForMonthOffset(monthBlock.offset, item.day),
        description: item.desc,
        paymentMethod: item.method,
        isRecurring: item.recurring
      });
    }
    for (const item of monthBlock.expenses) {
      rows.push({
        userId,
        type: "expense",
        category: item.category,
        amount: item.amount,
        date: buildDateForMonthOffset(monthBlock.offset, item.day),
        description: item.desc,
        paymentMethod: item.method,
        isRecurring: item.recurring
      });
    }
  }
  return rows;
}

async function ensureDemoUserAndData() {
  let demoUser = await User.findOne({ email: DEMO_EMAIL });

  if (!demoUser) {
    const passwordHash = await bcrypt.hash("demo1234", 10);
    demoUser = await User.create({
      name: "Aarav Sharma",
      businessName: "BrightLeaf Studio",
      email: DEMO_EMAIL,
      passwordHash,
      currency: "INR",
      startingCash: 450000,
      role: "owner",
      permissions: User.DEFAULT_OWNER_PERMISSIONS
    });
    demoUser.businessId = demoUser._id;
    await demoUser.save();
  } else if (!demoUser.businessId) {
    demoUser.businessId = demoUser._id;
    demoUser.role = "owner";
    demoUser.permissions = User.DEFAULT_OWNER_PERMISSIONS;
    await demoUser.save();
  }

  const businessExists = await Business.findOne({ ownerId: demoUser._id });
  if (!businessExists) {
    await Business.create({
      ownerId: demoUser._id,
      businessName: "BrightLeaf Studio",
      businessType: "Creative Retail & Design Studio",
      ownerName: "Aarav Sharma",
      contactEmail: "demo@finsight.app",
      contactPhone: "+91 98450 11223",
      address: "Indiranagar 100ft Road, Bengaluru 560038",
      currency: "INR",
      financialYear: "April - March",
      startingCash: 450000
    });
  }

  const demoTransactions = buildDemoTransactions(demoUser._id);
  const txCount = await Transaction.countDocuments({ userId: demoUser._id });
  if (txCount < demoTransactions.length) {
    // Top up an incomplete seed (e.g. databases where only the first demo
    // row landed) instead of skipping seeding forever once any row exists.
    const keyOf = (t) =>
      [t.type, t.category, t.amount, new Date(t.date).toISOString().slice(0, 10), t.description || ""].join("|");
    const existingKeys = new Set(
      (await Transaction.find({ userId: demoUser._id }).lean()).map(keyOf)
    );
    const missing = demoTransactions.filter((t) => !existingKeys.has(keyOf(t)));
    if (missing.length > 0) {
      await Transaction.insertMany(missing, { ordered: false });
      console.log(`Demo seed repaired: inserted ${missing.length} missing transaction(s)`);
    }
  }

  const budgetCount = await Budget.countDocuments({ userId: demoUser._id });
  if (budgetCount === 0) {
    await Budget.insertMany([
      { userId: demoUser._id, category: "Payroll", monthlyLimit: 75000, alertThreshold: 80 },
      { userId: demoUser._id, category: "Rent & Utilities", monthlyLimit: 28000, alertThreshold: 80 },
      { userId: demoUser._id, category: "Inventory", monthlyLimit: 40000, alertThreshold: 80 },
      { userId: demoUser._id, category: "Marketing", monthlyLimit: 25000, alertThreshold: 80 },
      { userId: demoUser._id, category: "Software & Tools", monthlyLimit: 10000, alertThreshold: 80 },
      { userId: demoUser._id, category: "Taxes & Fees", monthlyLimit: 20000, alertThreshold: 80 }
    ]);
  }

  const scenarioCount = await Scenario.countDocuments({ userId: demoUser._id });
  if (scenarioCount === 0) {
    await Scenario.insertMany([
      {
        userId: demoUser._id,
        name: "20% Expense Spike",
        revenueDeltaPct: 0,
        expenseDeltaPct: 20,
        fixedCostDelta: 0,
        horizonMonths: 6,
        notes: "Stress test supplier & ad cost inflation by +20%"
      },
      {
        userId: demoUser._id,
        name: "Seasonal Slowdown (-25% Rev)",
        revenueDeltaPct: -25,
        expenseDeltaPct: 5,
        fixedCostDelta: 0,
        horizonMonths: 6,
        notes: "Evaluate cash cushion under a 25% demand dip"
      }
    ]);
  }

  const recurringCount = await RecurringTransaction.countDocuments({ businessId: demoUser._id });
  if (recurringCount === 0) {
    const now = new Date();
    const nextMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 12, 0, 0));
    const nextWeek = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 5, 12, 0, 0));
    await RecurringTransaction.insertMany([
      {
        businessId: demoUser._id,
        createdBy: demoUser._id,
        type: "expense",
        category: "Payroll",
        amount: 68000,
        description: "Monthly studio team payroll",
        paymentMethod: "Bank Transfer",
        frequency: "monthly",
        startDate: buildDateForMonthOffset(2, 1),
        nextRunDate: nextMonth,
        enabled: true
      },
      {
        businessId: demoUser._id,
        createdBy: demoUser._id,
        type: "expense",
        category: "Rent & Utilities",
        amount: 25500,
        description: "Studio rent & fiber internet",
        paymentMethod: "Bank Transfer",
        frequency: "monthly",
        startDate: buildDateForMonthOffset(2, 3),
        nextRunDate: nextMonth,
        enabled: true
      },
      {
        businessId: demoUser._id,
        createdBy: demoUser._id,
        type: "income",
        category: "Subscriptions",
        amount: 42000,
        description: "Member care plan renewals",
        paymentMethod: "UPI",
        frequency: "weekly",
        startDate: buildDateForMonthOffset(1, 8),
        nextRunDate: nextWeek,
        enabled: true
      }
    ]);
  }

  const goalCount = await FinancialGoal.countDocuments({ businessId: demoUser._id });
  if (goalCount === 0) {
    const now = new Date();
    await FinancialGoal.insertMany([
      {
        businessId: demoUser._id,
        title: "6-Month Operating Cash Reserve",
        goalType: "cash_reserve",
        targetAmount: 1200000,
        manualContribution: 0,
        autoSyncFromRecords: true,
        targetDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 6, 1, 12, 0, 0)),
        notes: "Emergency runway cushion synced from starting cash + net cash flow"
      },
      {
        businessId: demoUser._id,
        title: "Studio Expansion Equipment Fund",
        goalType: "savings",
        targetAmount: 650000,
        manualContribution: 50000,
        autoSyncFromRecords: true,
        targetDate: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 4, 15, 12, 0, 0)),
        notes: "Equipment upgrade target funded from positive monthly profit"
      }
    ]);
  }

  const activityCount = await ActivityLog.countDocuments({ businessId: demoUser._id });
  if (activityCount === 0) {
    await ActivityLog.insertMany([
      {
        businessId: demoUser._id,
        actorId: demoUser._id,
        actorName: "Aarav Sharma",
        actorRole: "owner",
        action: "CREATE_BUSINESS",
        entityType: "Business",
        summary: "Initialized BrightLeaf Studio workspace with 6-month ledger & budgets"
      },
      {
        businessId: demoUser._id,
        actorId: demoUser._id,
        actorName: "Aarav Sharma",
        actorRole: "owner",
        action: "SAVE_SCENARIO",
        entityType: "Scenario",
        summary: "Saved stress-test scenario \"20% Expense Spike\""
      }
    ]);
  }

  await syncBusinessNotifications(demoUser._id);

  return demoUser;
}

module.exports = { ensureDemoUserAndData, buildDemoTransactions, DEMO_EMAIL };
