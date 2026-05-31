const analyticsRepo = require("../repository/analytics.repo");

// Categories array
const CATEGORIES = [
  "Food",
  "Groceries",
  "Shopping",
  "Clothes",
  "Transport",
  "Utilities",
  "Outings",
  "Subscriptions",
  "Health",
  "Education",
  "Others",
];

/**
 * Get monthly breakdown of income and expenses
 * Query params: year (optional, defaults to current year)
 */
exports.getMonthlyIncomeExpenseBreakdown = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { year } = req.query;
    const currentYear = year ? parseInt(year, 10) : new Date().getFullYear();

    if (isNaN(currentYear)) {
      return res
        .status(400)
        .json({ message: "Invalid year parameter. Must be a number." });
    }

    const breakdown = await analyticsRepo.getMonthlyIncomeExpenseBreakdown(
      userId,
      currentYear,
    );

    return res.status(200).json({
      year: currentYear,
      monthlyBreakdown: breakdown,
    });
  } catch (err) {
    console.error("Get Monthly Income/Expense Breakdown error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

/**
 * Get monthly category-wise breakdown of expenses
 * Query params: year (optional, defaults to current year)
 */
exports.getMonthlyCategoryBreakdown = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { year } = req.query;
    const currentYear = year ? parseInt(year, 10) : new Date().getFullYear();

    if (isNaN(currentYear)) {
      return res
        .status(400)
        .json({ message: "Invalid year parameter. Must be a number." });
    }

    const breakdown = await analyticsRepo.getMonthlyCategoryBreakdown(
      userId,
      currentYear,
    );

    return res.status(200).json({
      year: currentYear,
      categories: CATEGORIES,
      monthlyCategoryBreakdown: breakdown,
    });
  } catch (err) {
    console.error("Get Monthly Category Breakdown error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

/**
 * Get overall summary with total income, expenses, and savings for a period
 * Query params: year (optional, defaults to current year)
 */
exports.getSummary = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { year } = req.query;
    const currentYear = year ? parseInt(year, 10) : new Date().getFullYear();

    if (isNaN(currentYear)) {
      return res
        .status(400)
        .json({ message: "Invalid year parameter. Must be a number." });
    }

    const summary = await analyticsRepo.getSummary(userId, currentYear);

    return res.status(200).json({
      year: currentYear,
      summary,
    });
  } catch (err) {
    console.error("Get Summary error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};
