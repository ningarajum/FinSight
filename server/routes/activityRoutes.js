const express = require("express");
const ActivityLog = require("../models/ActivityLog");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const filter = { businessId: req.businessId };
    if (req.query.entityType && req.query.entityType !== "all") {
      filter.entityType = req.query.entityType;
    }

    const activities = await ActivityLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(120)
      .lean();

    return res.json({ success: true, activities });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
