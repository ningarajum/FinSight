const mongoose = require("mongoose");

const businessSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    businessName: { type: String, default: "My Small Business", trim: true },
    businessType: { type: String, default: "Small Business / Services", trim: true },
    ownerName: { type: String, default: "", trim: true },
    contactEmail: { type: String, default: "", trim: true },
    contactPhone: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    currency: { type: String, enum: ["INR", "USD"], default: "INR" },
    financialYear: { type: String, default: "April - March", trim: true },
    startingCash: { type: Number, default: 250000, min: 0 },
    notificationPrefs: {
      budgetWarning: { type: Boolean, default: true },
      budgetExceeded: { type: Boolean, default: true },
      lowCashReserve: { type: Boolean, default: true },
      largeTransaction: { type: Boolean, default: true },
      lowCashThreshold: { type: Number, default: 100000, min: 0 },
      largeTxThreshold: { type: Number, default: 50000, min: 1 }
    },
    securityPrefs: {
      sessionTimeoutHours: { type: Number, default: 168, min: 1 },
      requireTwoFactorNote: { type: Boolean, default: false }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Business", businessSchema);
