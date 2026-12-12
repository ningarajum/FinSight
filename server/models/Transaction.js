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
    // No null default: nulls here would all collide in the dedup index below.
    recurringId: { type: mongoose.Schema.Types.ObjectId, ref: "RecurringTransaction", default: undefined },
    scheduledDateKey: { type: String, default: undefined }
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, date: -1 });
// Dedup guard for generated recurring entries only. Partial filter keeps
// ordinary transactions (no recurringId/scheduledDateKey) out of the index.
transactionSchema.index(
  { userId: 1, recurringId: 1, scheduledDateKey: 1 },
  {
    unique: true,
    partialFilterExpression: {
      recurringId: { $type: "objectId" },
      scheduledDateKey: { $type: "string" }
    }
  }
);

module.exports = mongoose.model("Transaction", transactionSchema);
