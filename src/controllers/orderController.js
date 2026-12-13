const Product = require("../models/Product");
const Order = require("../models/Order");
const wrap = require("../utils/wrap");

const createOrder = wrap(async (req, res) => {
  const quantities = new Map();
  for (const item of req.body.items) {
    const id = String(item.productId);
    quantities.set(id, (quantities.get(id) || 0) + Number(item.quantity));
  }

  const ids = [...quantities.keys()];
  const products = await Product.find({ _id: { $in: ids } });

  if (products.length !== ids.length) {
    return res.status(404).json({ message: "Product not found" });
  }

  const items = products.map((p) => ({
    product: p._id,
    title: p.title,
    price: p.price,
    quantity: quantities.get(p.id),
  }));

  const done = [];
  for (const item of items) {
    const updated = await Product.findOneAndUpdate(
      { _id: item.product, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } }
    );

    if (!updated) {
      for (const d of done) {
        await Product.updateOne({ _id: d.product }, { $inc: { stock: d.quantity } });
      }
      return res
        .status(400)
        .json({ message: `Insufficient stock for ${item.title}` });
    }

    done.push(item);
  }

  const total =
    Math.round(items.reduce((sum, i) => sum + i.price * i.quantity, 0) * 100) / 100;

  const order = await Order.create({ user: req.user.id, items, total });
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
