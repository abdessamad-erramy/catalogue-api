const { body } = require("express-validator");

const createOrderRules = [
  body("items").isArray({ min: 1 }).withMessage("Items must be a non-empty array"),
  body("items.*.productId").isMongoId().withMessage("Invalid product id"),
  body("items.*.quantity")
    .isInt({ min: 1 })
    .withMessage("Quantity must be an integer of at least 1"),
];

module.exports = { createOrderRules };