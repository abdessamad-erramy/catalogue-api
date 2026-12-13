const mongoose = require("mongoose");
const Review = require("../models/Review");
const Product = require("../models/Product");
const wrap = require("../utils/wrap");

async function updateProductRating(productId) {
  const result = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(String(productId)) } },
    {
      $group: {
        _id: "$product",
        average: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  const rating = result.length ? Math.round(result[0].average * 10) / 10 : 0;
  const ratingCount = result.length ? result[0].count : 0;

  await Product.findByIdAndUpdate(productId, { rating, ratingCount });
}

const createReview = wrap(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }

  let review;
  try {
    review = await Review.create({
      product: product._id,
      user: req.user.id,
      rating: req.body.rating,
      comment: req.body.comment,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "You already reviewed this product" });
    }
    throw error;
  }

  await updateProductRating(product._id);

  res.status(201).json(review);
});

const getReviews = wrap(async (req, res) => {
  const exists = await Product.exists({ _id: req.params.id });
  if (!exists) {
    return res.status(404).json({ message: "Product not found" });
  }

  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
  const filter = { product: req.params.id };

  if (req.query.cursor !== undefined) {
    const cursor = req.query.cursor;
    if (typeof cursor !== "string" || !/^[0-9a-fA-F]{24}$/.test(cursor)) {
      return res.status(400).json({ message: "Invalid cursor" });
    }
    filter._id = { $lt: cursor };
  }

  const reviews = await Review.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .populate("user", "nom")
    .lean();

  const hasMore = reviews.length > limit;
  const data = hasMore ? reviews.slice(0, limit) : reviews;
  const nextCursor = hasMore ? data[data.length - 1]._id : null;

  res.json({ data, nextCursor });
});

const deleteReview = wrap(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return res.status(404).json({ message: "Review not found" });
  }

  const isOwner = review.user.toString() === req.user.id;
  if (!isOwner && req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  await review.deleteOne();
  await updateProductRating(review.product);

  res.status(204).send();
});

module.exports = { createReview, getReviews, deleteReview };