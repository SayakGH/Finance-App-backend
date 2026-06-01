const transactionRepo = require("../repository/transactions.repo");
const walletRepo = require("../repository/wallet.repo");

exports.createTransaction = async (req, res) => {
  try {
    const { walletId, category, amount, type, date, description } = req.body;
    const userId = req.user.userId; // Ensure this matches your auth middleware

    // 1. Basic Validations
    if (!walletId || typeof amount !== "number" || !type) {
      return res
        .status(400)
        .json({ message: "Wallet ID, amount, and type are required" });
    }

    if (amount <= 0) {
      return res.status(400).json({ message: "Amount must be greater than 0" });
    }

    if (!["income", "expense"].includes(type)) {
      return res
        .status(400)
        .json({ message: "Type must be either 'income' or 'expense'" });
    }

    // 2. Fetch the wallet to ensure it exists AND belongs to the user
    const wallet = await walletRepo.getWalletById(walletId, userId);
    if (!wallet) {
      return res
        .status(404)
        .json({ message: "Wallet not found or unauthorized" });
    }

    // 3. Calculate the new balance
    let newBalance = wallet.balance;
    if (type === "income") {
      newBalance += amount;
    } else if (type === "expense") {
      newBalance -= amount;
      // Optional check: Prevent negative balances
      // if (newBalance < 0) {
      //   return res.status(400).json({ message: "Insufficient funds in wallet" });
      // }
    }

    // 4. Create the transaction
    const newTransaction = await transactionRepo.createTransaction(
      walletId,
      amount,
      type,
      category,
      description,
      userId,
      date, // Assuming you might pass a custom date, otherwise repo handles fallback
    );

    // 5. Update the wallet balance
    await walletRepo.updateWalletBalance(walletId, userId, newBalance);

    return res.status(201).json({
      message: "Transaction created successfully",
      transaction: newTransaction,
      currentBalance: newBalance,
      newWalletBalance: newBalance,
    });
  } catch (err) {
    console.error("Create Transaction error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.deleteTransaction = async (req, res) => {
  try {
    const transactionId = req.params.id;
    const userId = req.user.userId;

    // 1. Fetch the transaction FIRST so we know how much to reverse
    const transaction = await transactionRepo.getTransactionById(
      transactionId,
      userId,
    );
    if (!transaction) {
      return res
        .status(404)
        .json({ message: "Transaction not found or unauthorized" });
    }

    // 2. Fetch the associated wallet
    const wallet = await walletRepo.getWalletById(transaction.walletId, userId);
    if (!wallet) {
      return res.status(404).json({ message: "Associated wallet not found" });
    }

    // 3. Calculate the reversed balance
    let reversedBalance = wallet.balance;
    if (transaction.type === "income") {
      reversedBalance -= transaction.amount; // Reverse income by subtracting
    } else if (transaction.type === "expense") {
      reversedBalance += transaction.amount; // Reverse expense by adding back
    }

    // 4. Delete the transaction
    const deleted = await transactionRepo.deleteTransactionById(
      transactionId,
      userId,
    );
    if (!deleted) {
      return res.status(400).json({ message: "Failed to delete transaction" });
    }

    // 5. Update the wallet with the reversed balance
    await walletRepo.updateWalletBalance(
      transaction.walletId,
      userId,
      reversedBalance,
    );

    return res.status(200).json({
      message: "Transaction deleted successfully",
      currentBalance: reversedBalance,
      newWalletBalance: reversedBalance,
    });
  } catch (err) {
    console.error("Delete Transaction error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.getTransactionsByWalletId = async (req, res) => {
  try {
    const walletId = req.params.walletId;
    const userId = req.user.userId;
    const page = Math.max(
      1,
      parseInt(req.query.page || req.query.pageNo, 10) || 1,
    );
    const limit = Math.max(
      1,
      parseInt(req.query.limit || req.query.pageSize, 10) || 10,
    );

    if (!walletId) {
      return res.status(400).json({ message: "Wallet ID is required" });
    }

    // 1. Security Check: Verify the user owns this wallet before showing transactions
    const wallet = await walletRepo.getWalletById(walletId, userId);
    if (!wallet) {
      return res
        .status(404)
        .json({ message: "Wallet not found or unauthorized" });
    }

    // 2. Fetch the transactions
    const result = await transactionRepo.getTransactionsByWalletId(
      walletId,
      page,
      limit,
    );

    return res.status(200).json(result);
  } catch (err) {
    console.error("Get Transactions error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.searchTransactions = async (req, res) => {
  try {
    const userId = req.user.userId;
    const walletId = req.query.walletId;
    const search = (req.query.search || "").trim();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 10);

    if (!walletId) {
      return res.status(400).json({ message: "walletId query parameter is required" });
    }

    if (!search) {
      return res.status(400).json({ message: "search query parameter is required" });
    }

    const wallet = await walletRepo.getWalletById(walletId, userId);
    if (!wallet) {
      return res.status(404).json({ message: "Wallet not found or unauthorized" });
    }

    const result = await transactionRepo.searchTransactionsByDescription(
      userId,
      walletId,
      search,
      page,
      limit,
    );

    return res.status(200).json(result);
  } catch (err) {
    console.error("Search Transactions error:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getRecentTransactions = async (req, res) => {
  try {
    const userId = req.user.userId; // Ensure this matches your auth setup

    // Call the repo function (it defaults to 10)
    const transactions =
      await transactionRepo.getRecentTransactionsByUserId(userId);

    // Return an empty array if none found, instead of an error
    if (!transactions || transactions.length === 0) {
      return res.status(200).json({ transactions: [] });
    }

    return res.status(200).json({ transactions });
  } catch (err) {
    console.error("Get Recent Transactions error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};
