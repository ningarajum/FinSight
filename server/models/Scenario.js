const mongoose = require("mongoose");

const scenarioSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    revenueDeltaPct: { type: Number, default: 0 },
    expenseDeltaPct: { type: Number, default: 0 },
    fixedCostDelta: { type: Number, default: 0 },
    horizonMonths: { type: Number, default: 6, min: 1, max: 24 },
    notes: { type: String, default: "", trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Scenario", scenarioSchema);
