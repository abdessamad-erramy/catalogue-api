const { body } = require("express-validator");

const registerRules = [
  body("nom")
    .isString()
    .withMessage("Name must be text")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("Name is required"),
  body("email")
    .isString()
    .withMessage("Email must be text")
    .bail()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage("Valid email is required"),
  body("password")
    .isString()
    .withMessage("Password must be text")
    .bail()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters"),
];

const loginRules = [
  body("email")
    .isString()
    .withMessage("Email must be text")
    .bail()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage("Valid email is required"),
  body("password")
    .isString()
    .withMessage("Password must be text")
    .bail()
    .notEmpty()
    .withMessage("Password is required"),
];

module.exports = { registerRules, loginRules };