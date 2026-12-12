const mongoose = require("mongoose");

const financialGoalSchema = new mongoose.Schema(
  {
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true },
    goalType: {
      type: String,
      enum: ["cash_reserve", "savings", "revenue_milestone"],
      default: "cash_reserve"
    },
    targetAmount: { type: Number, required: true, min: 1 },
    manualContribution: { type: Number, default: 0, min: 0 },
    autoSyncFromRecords: { type: Boolean, default: true },
    targetDate: { type: Date, required: true },
    notes: { type: String, default: "", trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("FinancialGoal", financialGoalSchema);
