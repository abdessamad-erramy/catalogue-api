const request = require("supertest");
const app = require("../app");
const User = require("../src/models/User");
const Order = require("../src/models/Order");
const {
  connect,
  clear,
  disconnect,
  createUserWithToken,
  createProducts,
  bearer,
} = require("./helpers");

beforeAll(connect);
beforeEach(clear);
afterAll(disconnect);

async function createPaidOrders(count) {
  const [product] = await createProducts();
  for (let i = 0; i < count; i++) {
    const customer = await User.create({
      nom: `Customer ${i}`,
      email: `customer${i}@test.com`,
      password: "not-a-real-hash",
    });
    await Order.create({
      user: customer._id,
      items: [
        {
          product: product._id,
          title: product.title,
          price: product.price,
          quantity: 1,
        },
      ],
      total: product.price + i,
      status: "paid",
    });
  }
}

describe("GET /stats/*", () => {
  test("returns 403 with a user account", async () => {
    const { token } = await createUserWithToken("user");
    const res = await request(app)
      .get("/api/v1/stats/top-customers")
      .set(bearer(token));
    expect(res.status).toBe(403);
  });

  test("top-customers returns at most 5 customers and no password", async () => {
    await createPaidOrders(7);
    const { token } = await createUserWithToken("admin", "admin@test.com");
    const res = await request(app)
      .get("/api/v1/stats/top-customers")
      .set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeLessThanOrEqual(5);
    expect(JSON.stringify(res.body)).not.toContain("password");
  });

  test("sales-by-category returns revenue per category", async () => {
    await createPaidOrders(2);
    const { token } = await createUserWithToken("admin", "admin@test.com");
    const res = await request(app)
      .get("/api/v1/stats/sales-by-category")
      .set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body[0].category).toBe("smartphones");
    expect(res.body[0].revenue).toBeGreaterThan(0);
  });

  test("monthly-revenue returns months and rejects a bad year", async () => {
    await createPaidOrders(2);
    const { token } = await createUserWithToken("admin", "admin@test.com");
    const ok = await request(app)
      .get("/api/v1/stats/monthly-revenue")
      .set(bearer(token));
    expect(ok.status).toBe(200);
    expect(ok.body[0].month).toMatch(/^\d{4}-\d{2}$/);
    const bad = await request(app)
      .get("/api/v1/stats/monthly-revenue?year=abc")
      .set(bearer(token));
    expect(bad.status).toBe(400);
  });
});