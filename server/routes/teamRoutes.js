const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { requireAuth, requireOwner } = require("../middleware/authMiddleware");
const { ensureBusinessForOwner, recordActivity } = require("../utils/businessHelpers");

const router = express.Router();
router.use(requireAuth);

function sanitizeMember(u) {
  return {
    id: u._id,
    name: u.name,
    email: u.email,
    role: u.role || "owner",
    permissions: u.permissions || User.DEFAULT_OWNER_PERMISSIONS,
    isActive: u.isActive !== false,
    createdAt: u.createdAt
  };
}

router.get("/", async (req, res) => {
  try {
    const members = await User.find({
      $or: [{ _id: req.businessId }, { businessId: req.businessId }]
    })
      .sort({ role: -1, createdAt: 1 })
      .lean();

    return res.json({ success: true, members: members.map(sanitizeMember) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.post("/invite", requireOwner, async (req, res) => {
  try {
    const { name, email, password, role, permissions } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and temporary password are required to invite a team member."
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A user with this email already exists."
      });
    }

    const business = await ensureBusinessForOwner(req.businessId);
    const assignedRole = role === "owner" ? "owner" : "accountant";
    const passwordHash = await bcrypt.hash(String(password), 10);

    const memberPermissions =
      assignedRole === "owner"
        ? User.DEFAULT_OWNER_PERMISSIONS
        : {
            manageTransactions: permissions?.manageTransactions !== false,
            manageBudgets: permissions?.manageBudgets !== false,
            manageGoals: permissions?.manageGoals !== false,
            manageTeam: false,
            editBusiness: Boolean(permissions?.editBusiness),
            runExports: permissions?.runExports !== false
          };

    const created = await User.create({
      name: String(name).trim(),
      businessName: business.businessName,
      email: normalizedEmail,
      passwordHash,
      currency: business.currency || "INR",
      startingCash: business.startingCash ?? 250000,
      businessId: req.businessId,
      role: assignedRole,
      permissions: memberPermissions
    });

    await recordActivity(req, {
      action: "INVITE_TEAM_MEMBER",
      entityType: "Team",
      summary: `Invited ${created.name} (${created.email}) as ${assignedRole}`
    });

    return res.status(201).json({ success: true, member: sanitizeMember(created) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.patch("/:id", requireOwner, async (req, res) => {
  try {
    if (String(req.params.id) === String(req.businessId)) {
      return res.status(400).json({
        success: false,
        message: "Primary business owner permissions cannot be downgraded."
      });
    }

    const target = await User.findOne({
      _id: req.params.id,
      businessId: req.businessId
    });
    if (!target) {
      return res.status(404).json({ success: false, message: "Team member not found" });
    }

    if (req.body.role === "owner" || req.body.role === "accountant") {
      target.role = req.body.role;
    }

    if (target.role === "owner") {
      target.permissions = User.DEFAULT_OWNER_PERMISSIONS;
    } else if (req.body.permissions && typeof req.body.permissions === "object") {
      target.permissions = {
        manageTransactions: Boolean(req.body.permissions.manageTransactions),
        manageBudgets: Boolean(req.body.permissions.manageBudgets),
        manageGoals: Boolean(req.body.permissions.manageGoals),
        manageTeam: Boolean(req.body.permissions.manageTeam),
        editBusiness: Boolean(req.body.permissions.editBusiness),
        runExports: Boolean(req.body.permissions.runExports)
      };
    }

    await target.save();

    await recordActivity(req, {
      action: "UPDATE_TEAM_PERMISSIONS",
      entityType: "Team",
      summary: `Updated role & permissions for ${target.name} (${target.role})`
    });

    return res.json({ success: true, member: sanitizeMember(target) });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

router.delete("/:id", requireOwner, async (req, res) => {
  try {
    if (String(req.params.id) === String(req.businessId) || String(req.params.id) === String(req.userId)) {
      return res.status(400).json({
        success: false,
        message: "Cannot remove the primary business owner."
      });
    }

    const deleted = await User.findOneAndDelete({
      _id: req.params.id,
      businessId: req.businessId
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Team member not found" });
    }

    await recordActivity(req, {
      action: "REMOVE_TEAM_MEMBER",
      entityType: "Team",
      summary: `Removed ${deleted.name} (${deleted.email}) from workspace`
    });

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
