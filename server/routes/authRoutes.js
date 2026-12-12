const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Budget = require("../models/Budget");
const { requireAuth, requirePermission, JWT_SECRET } = require("../middleware/authMiddleware");
const { ensureBusinessForOwner, recordActivity } = require("../utils/businessHelpers");
const { ensureDemoUserAndData } = require("../utils/seedDemoData");

const router = express.Router();

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    businessName: user.businessName,
    email: user.email,
    currency: user.currency,
    startingCash: user.startingCash,
    businessId: user.businessId || user._id,
    role: user.role || "owner",
    permissions:
      (user.role || "owner") === "owner"
        ? User.DEFAULT_OWNER_PERMISSIONS
        : user.permissions
  };
}

function signToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "7d" });
}

router.post("/register", async (req, res) => {
  try {
    const { name, businessName, email, password, currency, startingCash } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Name, email, and password are required." });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ success: false, message: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      businessName: businessName ? String(businessName).trim() : "My Small Business",
      email: normalizedEmail,
      passwordHash,
      currency: currency === "USD" ? "USD" : "INR",
      startingCash: Number(startingCash) >= 0 ? Number(startingCash) : 250000,
      role: "owner",
      permissions: User.DEFAULT_OWNER_PERMISSIONS
    });

    user.businessId = user._id;
    await user.save();

    await ensureBusinessForOwner(user._id);

    // Seed starter budget categories so new accounts have ready-to-edit budgets
    await Budget.insertMany([
      { userId: user._id, category: "Payroll", monthlyLimit: 60000, alertThreshold: 80 },
      { userId: user._id, category: "Rent & Utilities", monthlyLimit: 25000, alertThreshold: 80 },
      { userId: user._id, category: "Marketing", monthlyLimit: 20000, alertThreshold: 80 }
    ]);

    return res.status(201).json({
      success: true,
      token: signToken(user._id),
      user: sanitizeUser(user)
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required." });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user || user.isActive === false) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ success: false, message: "Invalid email or password." });
    }

    return res.json({
      success: true,
      token: signToken(user._id),
      user: sanitizeUser(user)
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/demo", async (req, res) => {
  try {
    const demoUser = await ensureDemoUserAndData();
    return res.json({
      success: true,
      token: signToken(demoUser._id),
      user: sanitizeUser(demoUser)
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.patch("/settings", requireAuth, requirePermission("editBusiness"), async (req, res) => {
  try {
    const { businessName, currency, startingCash } = req.body;
    const business = await ensureBusinessForOwner(req.businessId);

    if (typeof businessName === "string" && businessName.trim()) {
      business.businessName = businessName.trim();
    }
    if (currency === "INR" || currency === "USD") {
      business.currency = currency;
    }
    if (startingCash !== undefined && !Number.isNaN(Number(startingCash)) && Number(startingCash) >= 0) {
      business.startingCash = Number(startingCash);
    }
    await business.save();

    await User.updateMany(
      { $or: [{ _id: req.businessId }, { businessId: req.businessId }] },
      {
        businessName: business.businessName,
        currency: business.currency,
        startingCash: business.startingCash
      }
    );

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    await recordActivity(req, {
      action: "UPDATE_SETTINGS",
      entityType: "Settings",
      summary: `Updated workspace currency (${business.currency}) / cash reserve (${business.startingCash})`
    });

    return res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.patch("/profile", requireAuth, async (req, res) => {
  try {
    const { name, email } = req.body;
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (typeof name === "string" && name.trim()) {
      user.name = name.trim();
    }
    if (typeof email === "string" && email.trim()) {
      const normalized = email.toLowerCase().trim();
      if (normalized !== user.email) {
        const conflict = await User.findOne({ email: normalized });
        if (conflict) {
          return res.status(409).json({ success: false, message: "Email already in use." });
        }
        user.email = normalized;
      }
    }

    await user.save();

    await recordActivity(req, {
      action: "UPDATE_USER_PROFILE",
      entityType: "Settings",
      summary: `Updated profile details for ${user.name}`
    });

    return res.json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/change-password", requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || String(newPassword).length < 6) {
      return res.status(400).json({
        success: false,
        message: "Current password and a new password (min 6 characters) are required."
      });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const valid = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ success: false, message: "Current password is incorrect." });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await user.save();

    await recordActivity(req, {
      action: "CHANGE_PASSWORD",
      entityType: "Settings",
      summary: `Changed account password for ${user.email}`
    });

    return res.json({ success: true, message: "Password updated successfully." });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
