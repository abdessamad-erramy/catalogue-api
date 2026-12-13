const { body } = require("express-validator");

const createProductRules = [
  body("title").trim().notEmpty().withMessage("Title is required"),
  body("description").optional().isString().withMessage("Description must be text"),
  body("category").trim().notEmpty().withMessage("Category is required"),
  body("price")
    .isFloat({ min: 0 })
    .withMessage("Price must be a number greater than or equal to 0"),
  body("stock")
    .isInt({ min: 0 })
    .withMessage("Stock must be an integer greater than or equal to 0"),
  body("rating")
    .optional()
    .isFloat({ min: 0, max: 5 })
    .withMessage("Rating must be between 0 and 5"),
  body("thumbnail").optional().isString().withMessage("Thumbnail must be text"),
];

const updateProductRules = [
  body("title").optional().trim().notEmpty().withMessage("Title cannot be empty"),
  body("description").optional().isString().withMessage("Description must be text"),
  body("category").optional().trim().notEmpty().withMessage("Category cannot be empty"),
  body("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Price must be a number greater than or equal to 0"),
  body("stock")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Stock must be an integer greater than or equal to 0"),
  body("rating")
    .optional()
    .isFloat({ min: 0, max: 5 })
    .withMessage("Rating must be between 0 and 5"),
  body("thumbnail").optional().isString().withMessage("Thumbnail must be text"),
];

module.exports = { createProductRules, updateProductRules };