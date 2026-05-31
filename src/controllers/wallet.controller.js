const walletRepo = require("../repository/wallet.repo");

exports.createWallet = async (req, res) => {
  try {
    const { name, balance } = req.body;
    const userId = req.user.userId;

    if (!name) {
      return res.status(400).json({ message: "Wallet name is required" });
    }

    if (typeof balance !== "number" || balance < 0) {
      return res.status(400).json({ message: "Valid balance is required" });
    }

    const newWallet = await walletRepo.createWallet(name, balance, userId);
    res.status(201).json({ message: "Wallet created", wallet: newWallet });
  } catch (err) {
    console.error("Create Wallet error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getWallets = async (req, res) => {
  try {
    const userId = req.user.userId;

    const wallets = await walletRepo.getWalletsByUserId(userId);
    res.status(200).json({ wallets });
  } catch (err) {
    console.error("Get Wallets error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.deleteWallet = async (req, res) => {
  try {
    const walletId = req.params.id;
    const userId = req.user.userId;

    const deleted = await walletRepo.deleteWalletById(walletId, userId);

    if (!deleted) {
      return res
        .status(404)
        .json({ message: "Wallet not found or not authorized" });
    }

    res.status(200).json({ message: "Wallet deleted" });
  } catch (err) {
    console.error("Delete Wallet error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
