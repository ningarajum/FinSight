const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["income", "expense"], required: true },
    category: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: Date, required: true, index: true },
    description: { type: String, default: "", trim: true },
    paymentMethod: {
      type: String,
      enum: ["Bank Transfer", "UPI", "Card", "Cash"],
      default: "Bank Transfer"
    },
    isRecurring: { type: Boolean, default: false },
    recurringId: { type: mongoose.Schema.Types.ObjectId, ref: "RecurringTransaction", default: null },
    scheduledDateKey: { type: String, default: null }
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index(
  { userId: 1, recurringId: 1, scheduledDateKey: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model("Transaction", transactionSchema);
