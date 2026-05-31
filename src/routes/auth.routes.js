const router = require("express").Router();
const auth = require("../middlewares/auth.middleware");

const {
  login,
  register,
  validateToken,
  logout,
  updateUser,
} = require("../controllers/auth.controller");

router.post("/login", login);
router.post("/register", register);
router.get("/validate", validateToken);
router.post("/logout", auth, logout);
router.patch("/update", auth, updateUser);

module.exports = router;
