const router = require("express").Router();
const auth = require("../middlewares/auth.middleware");

const {
  createWallet,
  getWallets,
  deleteWallet,
} = require("../controllers/wallet.controller");

router.post("/", auth, createWallet);
router.get("/", auth, getWallets);
router.delete("/:id", auth, deleteWallet);

module.exports = router;
