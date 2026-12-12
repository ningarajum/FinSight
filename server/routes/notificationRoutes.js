const express = require("express");
const Notification = require("../models/Notification");
const { requireAuth } = require("../middleware/authMiddleware");
const { syncBusinessNotifications } = require("../utils/businessHelpers");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    await syncBusinessNotifications(req.businessId);
    const notifications = await Notification.find({ businessId: req.businessId })
      .sort({ isRead: 1, createdAt: -1 })
      .limit(100)
      .lean();

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.json({ success: true, unreadCount, notifications });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/sync", async (req, res) => {
  try {
    await syncBusinessNotifications(req.businessId);
    const notifications = await Notification.find({ businessId: req.businessId })
      .sort({ isRead: 1, createdAt: -1 })
      .limit(100)
      .lean();
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.json({ success: true, unreadCount, notifications });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.patch("/read-all", async (req, res) => {
  try {
    await Notification.updateMany({ businessId: req.businessId, isRead: false }, { isRead: true });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.patch("/:id/read", async (req, res) => {
  try {
    const nextRead = req.body?.isRead !== undefined ? Boolean(req.body.isRead) : true;
    const updated = await Notification.findOneAndUpdate(
      { _id: req.params.id, businessId: req.businessId },
      { isRead: nextRead },
      { new: true }
    );
    if (!updated) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }
    return res.json({ success: true, notification: updated });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Notification.findOneAndDelete({
      _id: req.params.id,
      businessId: req.businessId
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Notification not found" });
    }
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
