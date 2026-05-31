const express = require("express");
const router = express.Router();

const {
  getTransactionsByWalletId,
  createTransaction,
  deleteTransaction,
  getRecentTransactions,
} = require("../controllers/transactions.controller");
const auth = require("../middlewares/auth.middleware");

router.get("/recent", auth, getRecentTransactions);
router.get("/:walletId", auth, getTransactionsByWalletId);
router.post("/", auth, createTransaction);
router.delete("/:id", auth, deleteTransaction);

module.exports = router;
