const mongoose = require("mongoose");
const Product = require("../models/Product");
const Order = require("../models/Order");
const wrap = require("../utils/wrap");

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

const createOrder = wrap(async (req, res) => {
  const quantities = new Map();
  for (const item of req.body.items) {
    const id = String(item.productId).toLowerCase();
    quantities.set(id, (quantities.get(id) || 0) + Number(item.quantity));
  }

  const ids = [...quantities.keys()];
  const session = await mongoose.startSession();
  let order;

  try {
    await session.withTransaction(async () => {
      const products = await Product.find({ _id: { $in: ids } }).session(session);
      const byId = new Map(products.map((p) => [p.id, p]));
      const items = [];

      for (const id of ids) {
        const product = byId.get(id);
        if (!product) {
          throw httpError(404, "Product not found");
        }

        const quantity = quantities.get(id);
        const updated = await Product.findOneAndUpdate(
          { _id: product._id, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { session }
        );

        if (!updated) {
          throw httpError(400, `Insufficient stock for ${product.title}`);
        }

        items.push({
          product: product._id,
          title: product.title,
          price: product.price,
          quantity,
        });
      }

      const total =
        Math.round(
          items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100
        ) / 100;

      const created = await Order.create(
        [{ user: req.user.id, items, total }],
        { session }
      );
      order = created[0];
    });
  } finally {
    await session.endSession();
  }

  res.status(201).json(order);
});

const getOrders = wrap(async (req, res) => {
  const filter = req.user.role === "admin" ? {} : { user: req.user.id };
  const orders = await Order.find(filter)
    .sort("-createdAt")
    .populate("user", "nom email");
  res.json(orders);
});

const getOrderById = wrap(async (req, res) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (order.user.toString() !== req.user.id && req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  res.json(order);
});

module.exports = { createOrder, getOrders, getOrderById };