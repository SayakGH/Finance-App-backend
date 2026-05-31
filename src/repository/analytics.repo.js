const { ScanCommand } = require("@aws-sdk/lib-dynamodb");
const { dynamoDB } = require("../config/dynamo");

const TABLE_NAME = "Finance_app_transactions";

/**
 * Get monthly breakdown of income and expenses for a given year
 * @param {string} userId - The user ID
 * @param {number} year - The year to analyze
 * @returns {Array} - Array of monthly breakdown objects
 */
const getMonthlyIncomeExpenseBreakdown = async (userId, year) => {
  if (!userId || !year) {
    throw new Error("userId and year are required parameters");
  }

  // Get all transactions for the user
  const params = {
    TableName: TABLE_NAME,
    FilterExpression: "userId = :userId",
    ExpressionAttributeValues: { ":userId": userId },
  };

  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);
    const transactions = response.Items || [];

    // Filter transactions for the specified year
    const yearlyTransactions = transactions.filter((t) => {
      const transactionYear = new Date(t.date).getFullYear();
      return transactionYear === year;
    });

    // Group by month
    const monthlyData = {};

    for (const month of [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ]) {
      monthlyData[month] = {
        month,
        income: 0,
        expense: 0,
        count: 0,
      };
    }

    // Calculate monthly totals
    yearlyTransactions.forEach((transaction) => {
      const date = new Date(transaction.date);
      const monthName = date.toLocaleString("default", { month: "long" });

      if (monthlyData[monthName]) {
        if (transaction.type === "income") {
          monthlyData[monthName].income += transaction.amount;
        } else if (transaction.type === "expense") {
          monthlyData[monthName].expense += transaction.amount;
        }
        monthlyData[monthName].count += 1;
      }
    });

    // Convert to array and sort by month
    return Object.values(monthlyData);
  } catch (err) {
    throw new Error(`DynamoDB Get Monthly Breakdown Error: ${err.message}`);
  }
};

/**
 * Get monthly category-wise breakdown of expenses for a given year
 * @param {string} userId - The user ID
 * @param {number} year - The year to analyze
 * @returns {Array} - Array of monthly category breakdown objects
 */
const getMonthlyCategoryBreakdown = async (userId, year) => {
  if (!userId || !year) {
    throw new Error("userId and year are required parameters");
  }

  const params = {
    TableName: TABLE_NAME,
    FilterExpression: "userId = :userId",
    ExpressionAttributeValues: { ":userId": userId },
  };

  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);
    const transactions = response.Items || [];

    // Filter transactions for the specified year
    const yearlyTransactions = transactions.filter((t) => {
      const transactionYear = new Date(t.date).getFullYear();
      return transactionYear === year;
    });

    // Categories to track
    const categories = [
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

    // Group by month, then by category
    const monthlyCategoryData = {};

    for (const month of [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ]) {
      monthlyCategoryData[month] = {
        month,
        categories: {},
        totalExpense: 0,
      };

      // Initialize category totals to 0
      categories.forEach((cat) => {
        monthlyCategoryData[month].categories[cat] = 0;
      });
    }

    // Calculate monthly category totals (expenses only)
    yearlyTransactions.forEach((transaction) => {
      if (transaction.type !== "expense") return;

      const date = new Date(transaction.date);
      const monthName = date.toLocaleString("default", { month: "long" });
      const category = transaction.category || "Others";

      if (monthlyCategoryData[monthName]) {
        const cat = categories.includes(category) ? category : "Others";
        monthlyCategoryData[monthName].categories[cat] += transaction.amount;
        monthlyCategoryData[monthName].totalExpense += transaction.amount;
      }
    });

    // Convert to array and sort by month
    return Object.values(monthlyCategoryData);
  } catch (err) {
    throw new Error(`DynamoDB Get Monthly Category Breakdown Error: ${err.message}`);
  }
};

/**
 * Get overall summary for a year
 * @param {string} userId - The user ID
 * @param {number} year - The year to analyze
 * @returns {Object} - Summary object with totals
 */
const getSummary = async (userId, year) => {
  if (!userId || !year) {
    throw new Error("userId and year are required parameters");
  }

  const params = {
    TableName: TABLE_NAME,
    FilterExpression: "userId = :userId",
    ExpressionAttributeValues: { ":userId": userId },
  };

  try {
    const command = new ScanCommand(params);
    const response = await dynamoDB.send(command);
    const transactions = response.Items || [];

    // Filter transactions for the specified year
    const yearlyTransactions = transactions.filter((t) => {
      const transactionYear = new Date(t.date).getFullYear();
      return transactionYear === year;
    });

    // Calculate totals
    let totalIncome = 0;
    let totalExpense = 0;
    let incomeCount = 0;
    let expenseCount = 0;

    yearlyTransactions.forEach((transaction) => {
      if (transaction.type === "income") {
        totalIncome += transaction.amount;
        incomeCount += 1;
      } else if (transaction.type === "expense") {
        totalExpense += transaction.amount;
        expenseCount += 1;
      }
    });

    return {
      totalIncome,
      totalExpense,
      savings: totalIncome - totalExpense,
      incomeCount,
      expenseCount,
      savingsRate: totalIncome > 0 ? ((totalIncome - totalExpense) / totalIncome) * 100 : 0,
    };
  } catch (err) {
    throw new Error(`DynamoDB Get Summary Error: ${err.message}`);
  }
};

module.exports = {
  getMonthlyIncomeExpenseBreakdown,
  getMonthlyCategoryBreakdown,
  getSummary,
};
