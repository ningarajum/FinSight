const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const publicRoutes = require("./routes/publicRoutes");
const authRoutes = require("./routes/authRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const budgetRoutes = require("./routes/budgetRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const reportRoutes = require("./routes/reportRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const recurringRoutes = require("./routes/recurringRoutes");
const goalRoutes = require("./routes/goalRoutes");
const teamRoutes = require("./routes/teamRoutes");
const activityRoutes = require("./routes/activityRoutes");
const businessRoutes = require("./routes/businessRoutes");
const { ensureDemoUserAndData } = require("./utils/seedDemoData");
const { ensureTransactionIndexes } = require("./utils/businessHelpers");

const app = express();

// Comma separated list of allowed browser origins (set CORS_ORIGIN in production).
// When empty, every origin is allowed, which is convenient for local development.
const allowedOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true
  })
);
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    service: "FinSight Financial Analytics API",
    mongoConnected: mongoose.connection.readyState === 1
  });
});

app.use("/api/public", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/recurring", recurringRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/activity", activityRoutes);
app.use("/api/business", businessRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
});

const PORT = process.env.PORT || 5001;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/finsight_db";

mongoose
  .connect(MONGO_URI)
  .then(async () => {
    console.log("FinSight MongoDB connected");
    await ensureTransactionIndexes();
    await ensureDemoUserAndData();
    app.listen(PORT, () => {
      console.log(`FinSight API listening on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
