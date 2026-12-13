const express = require("express");
const validate = require("../middlewares/validate");
const auth = require("../middlewares/auth");
const loginLimiter = require("../middlewares/loginLimiter");
const { registerRules, loginRules } = require("../validators/authValidators");
const { register, login, me } = require("../controllers/authController");

const router = express.Router();

router.post("/register", registerRules, validate, register);
router.post("/login", loginLimiter, loginRules, validate, login);
router.get("/me", auth, me);

module.exports = router;