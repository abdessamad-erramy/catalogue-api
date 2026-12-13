const Product = require("../models/Product");
const wrap = require("../utils/wrap");

const listFields =
  "title description category price stock rating ratingCount thumbnail";

const getProducts = wrap(async (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  const filter = {};

  if (req.query.category) {
    filter.category = String(req.query.category);
  }

  if (req.query.q) {
    const safe = String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.title = { $regex: safe, $options: "i" };
  }

  if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
    filter.price = {};

    if (req.query.minPrice !== undefined) {
      const min = Number(req.query.minPrice);
      if (Number.isNaN(min)) {
        return res.status(400).json({ message: "Invalid minPrice" });
      }
      filter.price.$gte = min;
    }

    if (req.query.maxPrice !== undefined) {
      const max = Number(req.query.maxPrice);
      if (Number.isNaN(max)) {
        return res.status(400).json({ message: "Invalid maxPrice" });
      }
      filter.price.$lte = max;
    }
  }

  if (req.query.inStock === "true") {
    filter.stock = { $gt: 0 };
  }

  const allowedSorts = ["price", "-price", "rating", "-rating"];
  const sort = allowedSorts.includes(req.query.sort)
    ? req.query.sort
    : "-createdAt";

  const [data, total] = await Promise.all([
    Product.find(filter)
      .select(listFields)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({ data, page, total, pages: Math.ceil(total / limit) });
});

const getCategories = wrap(async (req, res) => {
  const categories = await Product.distinct("category");
  res.json(categories);
});

const getProductById = wrap(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  res.json(product);
});

const createProduct = wrap(async (req, res) => {
  const product = await Product.create(req.body);
  res.status(201).json(product);
});

const updateProduct = wrap(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  res.json(product);
});

const deleteProduct = wrap(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    return res.status(404).json({ message: "Product not found" });
  }
  res.status(204).send();
});

module.exports = {
  getProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};