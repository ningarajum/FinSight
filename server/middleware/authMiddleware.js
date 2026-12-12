const jwt = require("jsonwebtoken");
const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET || "finsight_dev_secret_change_in_prod";

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication token required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(decoded.userId).lean();
    if (!user || user.isActive === false) {
      return res.status(401).json({ success: false, message: "User session is inactive or invalid" });
    }

    req.userId = user._id;
    req.businessId = user.businessId || user._id;
    req.userRole = user.role || "owner";
    req.userPermissions =
      req.userRole === "owner"
        ? User.DEFAULT_OWNER_PERMISSIONS
        : {
            manageTransactions: Boolean(user.permissions?.manageTransactions),
            manageBudgets: Boolean(user.permissions?.manageBudgets),
            manageGoals: Boolean(user.permissions?.manageGoals),
            manageTeam: Boolean(user.permissions?.manageTeam),
            editBusiness: Boolean(user.permissions?.editBusiness),
            runExports: Boolean(user.permissions?.runExports)
          };
    req.user = user;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired session token" });
  }
}

function requireOwner(req, res, next) {
  if (req.userRole !== "owner") {
    return res.status(403).json({
      success: false,
      message: "Owner role required for this operation."
    });
  }
  return next();
}

function requirePermission(permissionKey) {
  return (req, res, next) => {
    if (req.userRole === "owner" || req.userPermissions?.[permissionKey]) {
      return next();
    }
    return res.status(403).json({
      success: false,
      message: `Permission denied: missing ${permissionKey} capability.`
    });
  };
}

module.exports = { requireAuth, requireOwner, requirePermission, JWT_SECRET };
