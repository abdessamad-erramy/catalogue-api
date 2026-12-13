require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const connectDB = require("../config/db");
const Product = require("../models/Product");
const User = require("../models/User");
const Review = require("../models/Review");
const Order = require("../models/Order");

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem(list) {
  return list[randomInt(0, list.length - 1)];
}

function randomDate() {
  const now = new Date();
  const start = new Date();
  start.setMonth(start.getMonth() - 12);
  const time = start.getTime() + Math.random() * (now.getTime() - start.getTime());
  return new Date(time);
}

const comments = [
  "Very good product",
  "Good quality for the price",
  "Fast delivery, I recommend it",
  "Not bad, but could be better",
  "Perfect, exactly what I wanted",
  "Average product",
];

async function seed() {
  await connectDB();

  await Promise.all([
    Product.init(),
    User.init(),
    Review.init(),
    Order.init(),
  ]);

  await Promise.all([
    Review.deleteMany(),
    Order.deleteMany(),
    Product.deleteMany(),
    User.deleteMany(),
  ]);

  const response = await fetch("https://dummyjson.com/products?limit=100");
  const data = await response.json();

  const products = await Product.insertMany(
    data.products.map((p) => ({
      title: p.title,
      description: p.description,
      category: p.category,
      price: p.price,
      stock: p.stock,
      rating: 0,
      ratingCount: 0,
      thumbnail: p.thumbnail,
    }))
  );

  const adminHash = await bcrypt.hash("Admin1234", 10);
  await User.create({
    nom: "Admin",
    email: "admin@test.com",
    password: adminHash,
    role: "admin",
  });

  const userHash = await bcrypt.hash("Password123", 10);
  const userList = [];
  for (let i = 1; i <= 50; i++) {
    userList.push({
      nom: `User ${i}`,
      email: `user${i}@test.com`,
      password: userHash,
      role: "user",
      createdAt: randomDate(),
    });
  }
  const users = await User.insertMany(userList);

  const pairs = new Set();
  const reviews = [];
  while (reviews.length < 300) {
    const user = randomItem(users);
    const product = randomItem(products);
    const key = `${user._id}-${product._id}`;
    if (pairs.has(key)) continue;
    pairs.add(key);
    reviews.push({
      product: product._id,
      user: user._id,
      rating: randomInt(1, 5),
      comment: randomItem(comments),
      createdAt: randomDate(),
    });
  }
  await Review.insertMany(reviews);

  const stats = await Review.aggregate([
    {
      $group: {
        _id: "$product",
        average: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);
  for (const s of stats) {
    await Product.updateOne(
      { _id: s._id },
      { rating: Math.round(s.average * 10) / 10, ratingCount: s.count }
    );
  }

  const orders = [];
  for (let i = 0; i < 200; i++) {
    const user = randomItem(users);
    const items = [];
    const lines = randomInt(1, 3);
    for (let j = 0; j < lines; j++) {
      const product = randomItem(products);
      items.push({
        product: product._id,
        title: product.title,
        price: product.price,
        quantity: randomInt(1, 3),
      });
    }
    const total =
      Math.round(
        items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100
      ) / 100;
    orders.push({
      user: user._id,
      items,
      total,
      status: randomItem(["pending", "paid", "shipped"]),
      createdAt: randomDate(),
    });
  }
  await Order.insertMany(orders);

  console.log(`${products.length} products`);
  console.log(`${users.length + 1} users (admin: admin@test.com / Admin1234)`);
  console.log(`${reviews.length} reviews`);
  console.log(`${orders.length} orders`);
  console.log(await Review.listIndexes());

  await mongoose.disconnect();
}

seed();