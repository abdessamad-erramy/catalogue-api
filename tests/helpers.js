require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const request = require("supertest");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const app = require("../app");
const User = require("../src/models/User");
const Product = require("../src/models/Product");
const Order = require("../src/models/Order");
const Review = require("../src/models/Review");

async function connect() {
  if (
    !process.env.MONGO_URI_TEST ||
    process.env.MONGO_URI_TEST === process.env.MONGO_URI
  ) {
    throw new Error("MONGO_URI_TEST must be set and different from MONGO_URI");
  }
  await mongoose.connect(process.env.MONGO_URI_TEST);
  await Promise.all([
    User.init(),
    Product.init(),
    Order.init(),
    Review.init(),
  ]);
}

async function clear() {
  await Promise.all([
    User.deleteMany(),
    Product.deleteMany(),
    Order.deleteMany(),
    Review.deleteMany(),
  ]);
}

async function disconnect() {
  await mongoose.disconnect();
}

async function createUserWithToken(role = "user", email = "user@test.com") {
  const hashed = await bcrypt.hash("Password123", 10);
  const user = await User.create({
    nom: "Test",
    email,
    password: hashed,
    role,
  });
  const res = await request(app)
    .post("/api/v1/auth/login")
    .send({ email, password: "Password123" });
  return { token: res.body.token, user };
}

function createProducts() {
  return Product.insertMany([
    { title: "iPhone 15", category: "smartphones", price: 900, stock: 10, rating: 4.5 },
    { title: "Galaxy S24", category: "smartphones", price: 800, stock: 5, rating: 4.2 },
    { title: "Lipstick", category: "beauty", price: 20, stock: 50, rating: 4.0 },
  ]);
}

function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

module.exports = {
  connect,
  clear,
  disconnect,
  createUserWithToken,
  createProducts,
  bearer,
};