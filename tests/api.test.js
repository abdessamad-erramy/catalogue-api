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

beforeAll(async () => {
  if (
    !process.env.MONGO_URI_TEST ||
    process.env.MONGO_URI_TEST === process.env.MONGO_URI
  ) {
    throw new Error("MONGO_URI_TEST must be set and different from MONGO_URI");
  }
  await mongoose.connect(process.env.MONGO_URI_TEST);
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany(),
    Product.deleteMany(),
    Order.deleteMany(),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
});

async function createUserWithToken(role = "user", email = "user@test.com") {
  const hashed = await bcrypt.hash("Password123", 10);
  await User.create({ nom: "Test", email, password: hashed, role });
  const res = await request(app)
    .post("/api/v1/auth/login")
    .send({ email, password: "Password123" });
  return res.body.token;
}

function createProducts() {
  return Product.insertMany([
    { title: "iPhone 15", category: "smartphones", price: 900, stock: 10, rating: 4.5 },
    { title: "Galaxy S24", category: "smartphones", price: 800, stock: 5, rating: 4.2 },
    { title: "Lipstick", category: "beauty", price: 20, stock: 50, rating: 4.0 },
  ]);
}

describe("GET /products", () => {
  test("returns 200 with data, page, total and pages", async () => {
    await createProducts();
    const res = await request(app).get("/api/v1/products");
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.total).toBe(3);
    expect(res.body.page).toBe(1);
    expect(res.body.pages).toBe(1);
  });

  test("paginates results", async () => {
    await createProducts();
    const res = await request(app).get("/api/v1/products?page=1&limit=2");
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pages).toBe(2);
  });

  test("filters by category", async () => {
    await createProducts();
    const res = await request(app).get("/api/v1/products?category=beauty");
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe("Lipstick");
  });
});

describe("GET /products/:id", () => {
  test("returns 200 for an existing product", async () => {
    const [p] = await createProducts();
    const res = await request(app).get(`/api/v1/products/${p._id}`);
    expect(res.status).toBe(200);
    expect(res.body.title).toBe("iPhone 15");
  });

  test("returns 404 for an unknown product", async () => {
    const id = new mongoose.Types.ObjectId();
    const res = await request(app).get(`/api/v1/products/${id}`);
    expect(res.status).toBe(404);
  });
});

describe("POST /auth/register", () => {
  const body = { nom: "Ali", email: "ali@test.com", password: "Password123" };

  test("returns 201 and no password", async () => {
    const res = await request(app).post("/api/v1/auth/register").send(body);
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("ali@test.com");
    expect(res.body.user.password).toBeUndefined();
  });

  test("returns 400 for invalid data", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ nom: "Ali", email: "bad", password: "123" });
    expect(res.status).toBe(400);
  });

  test("returns 409 for a duplicate email", async () => {
    await request(app).post("/api/v1/auth/register").send(body);
    const res = await request(app).post("/api/v1/auth/register").send(body);
    expect(res.status).toBe(409);
  });
});

describe("POST /auth/login", () => {
  test("returns 200 with a token", async () => {
    await request(app).post("/api/v1/auth/register").send({
      nom: "Ali",
      email: "ali@test.com",
      password: "Password123",
    });
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "ali@test.com", password: "Password123" });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test("returns 401 for a wrong password", async () => {
    await request(app).post("/api/v1/auth/register").send({
      nom: "Ali",
      email: "ali@test.com",
      password: "Password123",
    });
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "ali@test.com", password: "WrongPassword1" });
    expect(res.status).toBe(401);
  });
});

describe("POST /products", () => {
  const product = { title: "New", category: "test", price: 10, stock: 3 };

  test("returns 401 without a token", async () => {
    const res = await request(app).post("/api/v1/products").send(product);
    expect(res.status).toBe(401);
  });

  test("returns 403 with a user account", async () => {
    const token = await createUserWithToken("user");
    const res = await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${token}`)
      .send(product);
    expect(res.status).toBe(403);
  });

  test("returns 201 with an admin account", async () => {
    const token = await createUserWithToken("admin", "admin@test.com");
    const res = await request(app)
      .post("/api/v1/products")
      .set("Authorization", `Bearer ${token}`)
      .send(product);
    expect(res.status).toBe(201);
    expect(res.body.title).toBe("New");
  });
});

describe("POST /orders", () => {
  test("creates an order and decrements the stock", async () => {
    const token = await createUserWithToken();
    const [p] = await createProducts();
    const res = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ productId: p._id.toString(), quantity: 2 }] });
    expect(res.status).toBe(201);
    expect(res.body.total).toBe(1800);
    const updated = await Product.findById(p._id);
    expect(updated.stock).toBe(8);
  });

  test("returns 400 when the stock is insufficient", async () => {
    const token = await createUserWithToken();
    const [p] = await createProducts();
    const res = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({ items: [{ productId: p._id.toString(), quantity: 100 }] });
    expect(res.status).toBe(400);
    const unchanged = await Product.findById(p._id);
    expect(unchanged.stock).toBe(10);
  });
});