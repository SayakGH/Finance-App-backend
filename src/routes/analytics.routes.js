const express = require("express");
const router = express.Router();

const {
  getMonthlyIncomeExpenseBreakdown,
  getMonthlyCategoryBreakdown,
  getSummary,
} = require("../controllers/analytics.controller");
const auth = require("../middlewares/auth.middleware");

// Get monthly income and expense breakdown
// Query params: year (optional, defaults to current year)
router.get("/monthly-breakdown", auth, getMonthlyIncomeExpenseBreakdown);

// Get monthly category-wise breakdown of expenses
// Query params: year (optional, defaults to current year)
router.get("/category-breakdown", auth, getMonthlyCategoryBreakdown);

// Get overall summary for a year
// Query params: year (optional, defaults to current year)
router.get("/summary", auth, getSummary);

module.exports = router;
