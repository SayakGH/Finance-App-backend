const router = require("express").Router();
const auth = require("../middlewares/auth.middleware");

const { login, register } = require("../controllers/auth.controller");

router.post("/login", login);
router.post("/register", register);

module.exports = router;
