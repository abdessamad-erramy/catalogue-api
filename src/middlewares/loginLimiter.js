const rateLimit = require("express-rate-limit");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: { message: "Too many attempts, try again later" },
  skip: () => process.env.NODE_ENV === "test",
});

module.exports = loginLimiter;