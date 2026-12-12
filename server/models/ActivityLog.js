const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    businessId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    actorName: { type: String, default: "System" },
    actorRole: { type: String, default: "owner" },
    action: { type: String, required: true, trim: true },
    entityType: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true }
  },
  { timestamps: true }
);

activityLogSchema.index({ businessId: 1, createdAt: -1 });

module.exports = mongoose.model("ActivityLog", activityLogSchema);
