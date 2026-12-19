require("dotenv").config();
const dns = require("dns");
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const mongoose = require("mongoose");
const Product = require("../models/Product");
const Review = require("../models/Review");

mongoose.set("autoIndex", false);

const categories = [
  "beauty",
  "furniture",
  "groceries",
  "smartphones",
  "laptops",
  "fragrances",
  "tops",
  "sports",
  "motorcycle",
  "vehicles",
];

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function buildProduct(i) {
  return {
    title: `Product ${i}`,
    description: "Generated for the benchmark",
    category: categories[randomInt(0, categories.length - 1)],
    price: randomInt(1, 100000) / 100,
    stock: randomInt(0, 200),
    rating: randomInt(0, 50) / 10,
    thumbnail: "",
  };
}

async function insertInBatches(Model, total, build) {
  const batchSize = 5000;
  for (let start = 0; start < total; start += batchSize) {
    const batch = [];
    const end = Math.min(start + batchSize, total);
    for (let i = start; i < end; i++) {
      batch.push(build(i));
    }
    await Model.insertMany(batch);
  }
}

function readPlan(raw) {
  const result = Array.isArray(raw) ? raw[0] : raw;
  let node = result.queryPlanner.winningPlan;
  if (node.queryPlan) {
    node = node.queryPlan;
  }

  const stages = [];
  let indexName = "-";
  while (node) {
    stages.push(node.stage);
    if (node.indexName) {
      indexName = node.indexName;
    }
    node = node.inputStage || (node.inputStages ? node.inputStages[0] : null);
  }

  const stats = result.executionStats;
  return {
    stages: stages.join(" > "),
    index: indexName,
    totalDocsExamined: stats.totalDocsExamined,
    nReturned: stats.nReturned,
    executionTimeMillis: stats.executionTimeMillis,
  };
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI, { dbName: "catalogue_bench" });

  try {
    await Product.collection.drop();
  } catch (error) {}
  try {
    await Review.collection.drop();
  } catch (error) {}

  console.log("Inserting 50000 products...");
  console.time("insert products");
  await insertInBatches(Product, 50000, buildProduct);
  console.timeEnd("insert products");

  const productQuery = () =>
    Product.find({ category: "beauty", price: { $gte: 100, $lte: 800 } })
      .sort({ price: 1 })
      .explain("executionStats");

  const before = readPlan(await productQuery());

  await Product.collection.createIndex({ category: 1, price: 1 });

  const after = readPlan(await productQuery());

  console.log("Products: category + price between 100 and 800, sorted by price");
  console.table({ "without index": before, "with index": after });

  const products = await Product.find().limit(10).select("_id").lean();

  console.log("Inserting 20000 reviews...");
  await insertInBatches(Review, 20000, (i) => ({
    product: products[i % products.length]._id,
    user: new mongoose.Types.ObjectId(),
    rating: randomInt(1, 5),
    comment: "Generated for the benchmark",
  }));
  await Review.syncIndexes();

  const target = products[0]._id;
  const marker = await Review.findOne({ product: target })
    .sort({ _id: -1 })
    .skip(100)
    .select("_id")
    .lean();

  const reviewPlan = await Review.find({
    product: target,
    _id: { $lt: marker._id },
  })
    .sort({ _id: -1 })
    .limit(11)
    .explain("executionStats");

  console.log("Reviews: cursor pagination query");
  console.table({ "review cursor query": readPlan(reviewPlan) });

  await mongoose.disconnect();
}

main();