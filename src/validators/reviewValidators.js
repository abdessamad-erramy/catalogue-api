const { body, param } = require("express-validator");

const createReviewRules = [
  body("rating")
    .isInt({ min: 1, max: 5 })
    .withMessage("Rating must be an integer between 1 and 5"),
  body("comment")
    .optional()
    .isString()
    .withMessage("Comment must be text")
    .isLength({ max: 500 })
    .withMessage("Comment must be 500 characters maximum"),
];

const favoriteParamRules = [
  param("productId").isMongoId().withMessage("Invalid product id"),
];

module.exports = { createReviewRules, favoriteParamRules };