require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");

let queryCount = 0;
mongoose.set("debug", () => {
  queryCount += 1;
});

async function naive() {
  const orders = await Order.find().sort({ _id: 1 }).limit(20).lean();
  for (const order of orders) {
    for (const item of order.items) {
      item.productDetails = await Product.findById(item.product)
        .select("title thumbnail")
        .lean();
    }
  }
  return orders;
}

async function fixed() {
  return Order.find()
    .sort({ _id: 1 })
    .limit(20)
    .populate("items.product", "title thumbnail")
    .lean();
}

async function count(label, fn) {
  queryCount = 0;
  await fn();
  console.log(`${label}: ${queryCount} queries`);
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  await count("Naive version (N+1)", naive);
  await count("Fixed version (populate)", fixed);
  await mongoose.disconnect();
}

main();