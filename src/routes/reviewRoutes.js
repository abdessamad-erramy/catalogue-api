const express = require("express");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const validateObjectId = require("../middlewares/validateObjectId");
const { createReviewRules } = require("../validators/reviewValidators");
const {
  createReview,
  getReviews,
  deleteReview,
} = require("../controllers/reviewController");

const router = express.Router();

router.get("/products/:id/reviews", validateObjectId, getReviews);
router.post(
  "/products/:id/reviews",
  auth,
  validateObjectId,
  createReviewRules,
  validate,
  createReview
);
router.delete("/reviews/:id", auth, validateObjectId, deleteReview);

module.exports = router;