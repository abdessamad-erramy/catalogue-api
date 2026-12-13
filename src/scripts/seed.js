require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const connectDB = require("../config/db");
const Product = require("../models/Product");
const User = require("../models/User");

async function seed() {
  await connectDB();

  const response = await fetch("https://dummyjson.com/products?limit=30");
  const data = await response.json();

  const products = data.products.map((p) => ({
    title: p.title,
    description: p.description,
    category: p.category,
    price: p.price,
    stock: p.stock,
    rating: p.rating,
    thumbnail: p.thumbnail,
  }));

  await Product.deleteMany();
  await Product.insertMany(products);

  await User.deleteMany({ email: "admin@test.com" });
  const hashed = await bcrypt.hash("Admin1234", 10);
  await User.create({
    nom: "Admin",
    email: "admin@test.com",
    password: hashed,
    role: "admin",
  });

  console.log(`${products.length} products inserted`);
  console.log("Admin created: admin@test.com / Admin1234");

  await mongoose.disconnect();
}

seed();