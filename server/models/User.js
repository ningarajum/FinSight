const mongoose = require("mongoose");

const DEFAULT_OWNER_PERMISSIONS = {
  manageTransactions: true,
  manageBudgets: true,
  manageGoals: true,
  manageTeam: true,
  editBusiness: true,
  runExports: true
};

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    businessName: { type: String, default: "My Small Business", trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    currency: { type: String, enum: ["INR", "USD"], default: "INR" },
    startingCash: { type: Number, default: 250000, min: 0 },
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: "User", index: true },
    role: { type: String, enum: ["owner", "accountant"], default: "owner" },
    permissions: {
      manageTransactions: { type: Boolean, default: true },
      manageBudgets: { type: Boolean, default: true },
      manageGoals: { type: Boolean, default: true },
      manageTeam: { type: Boolean, default: true },
      editBusiness: { type: Boolean, default: true },
      runExports: { type: Boolean, default: true }
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

userSchema.statics.DEFAULT_OWNER_PERMISSIONS = DEFAULT_OWNER_PERMISSIONS;

module.exports = mongoose.model("User", userSchema);
