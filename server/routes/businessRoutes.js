const express = require("express");
const User = require("../models/User");
const { requireAuth, requirePermission } = require("../middleware/authMiddleware");
const { ensureBusinessForOwner, recordActivity } = require("../utils/businessHelpers");

const router = express.Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
  try {
    const business = await ensureBusinessForOwner(req.businessId);
    return res.json({ success: true, business });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.put("/", requirePermission("editBusiness"), async (req, res) => {
  try {
    const business = await ensureBusinessForOwner(req.businessId);
    const {
      businessName,
      businessType,
      ownerName,
      contactEmail,
      contactPhone,
      address,
      currency,
      financialYear,
      startingCash,
      notificationPrefs,
      securityPrefs
    } = req.body;

    if (typeof businessName === "string" && businessName.trim()) {
      business.businessName = businessName.trim();
    }
    if (typeof businessType === "string") business.businessType = businessType.trim();
    if (typeof ownerName === "string") business.ownerName = ownerName.trim();
    if (typeof contactEmail === "string") business.contactEmail = contactEmail.trim();
    if (typeof contactPhone === "string") business.contactPhone = contactPhone.trim();
    if (typeof address === "string") business.address = address.trim();
    if (currency === "INR" || currency === "USD") business.currency = currency;
    if (typeof financialYear === "string" && financialYear.trim()) {
      business.financialYear = financialYear.trim();
    }
    if (startingCash !== undefined && !Number.isNaN(Number(startingCash)) && Number(startingCash) >= 0) {
      business.startingCash = Number(startingCash);
    }
    if (notificationPrefs && typeof notificationPrefs === "object") {
      business.notificationPrefs = {
        ...business.notificationPrefs?.toObject?.(),
        ...notificationPrefs
      };
    }
    if (securityPrefs && typeof securityPrefs === "object") {
      business.securityPrefs = {
        ...business.securityPrefs?.toObject?.(),
        ...securityPrefs
      };
    }

    await business.save();

    // Keep linked business users synchronized with primary businessName, currency, and startingCash
    await User.updateMany(
      { $or: [{ _id: req.businessId }, { businessId: req.businessId }] },
      {
        businessName: business.businessName,
        currency: business.currency,
        startingCash: business.startingCash
      }
    );

    await recordActivity(req, {
      action: "UPDATE_BUSINESS_PROFILE",
      entityType: "Business",
      summary: `Updated business profile & preferences for ${business.businessName}`
    });

    const refreshedUser = await User.findById(req.userId).lean();
    return res.json({
      success: true,
      business,
      user: {
        id: refreshedUser._id,
        name: refreshedUser.name,
        businessName: refreshedUser.businessName,
        email: refreshedUser.email,
        currency: refreshedUser.currency,
        startingCash: refreshedUser.startingCash,
        businessId: refreshedUser.businessId || refreshedUser._id,
        role: refreshedUser.role || "owner",
        permissions: refreshedUser.permissions
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
