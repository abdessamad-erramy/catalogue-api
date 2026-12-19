const request = require("supertest");
const app = require("../app");
const Product = require("../src/models/Product");
const Order = require("../src/models/Order");
const {
  connect,
  clear,
  disconnect,
  createUserWithToken,
  bearer,
} = require("./helpers");

beforeAll(connect);
beforeEach(clear);
afterAll(disconnect);

describe("POST /orders transaction", () => {
  test("cancels everything when the second product is out of stock", async () => {
    const { token } = await createUserWithToken();
    const [first, second] = await Product.insertMany([
      { title: "First", category: "test", price: 10, stock: 10 },
      { title: "Second", category: "test", price: 20, stock: 1 },
    ]);
    const res = await request(app)
      .post("/api/v1/orders")
      .set(bearer(token))
      .send({
        items: [
          { productId: first._id.toString(), quantity: 2 },
          { productId: second._id.toString(), quantity: 5 },
        ],
      });
    expect(res.status).toBe(400);
    expect(await Order.countDocuments()).toBe(0);
    const unchanged = await Product.findById(first._id);
    expect(unchanged.stock).toBe(10);
  });

  test("commits the order and both stocks when everything is available", async () => {
    const { token } = await createUserWithToken();
    const [first, second] = await Product.insertMany([
      { title: "First", category: "test", price: 10, stock: 10 },
      { title: "Second", category: "test", price: 20, stock: 5 },
    ]);
    const res = await request(app)
      .post("/api/v1/orders")
      .set(bearer(token))
      .send({
        items: [
          { productId: first._id.toString(), quantity: 2 },
          { productId: second._id.toString(), quantity: 3 },
        ],
      });
    expect(res.status).toBe(201);
    expect(res.body.total).toBe(80);
    expect((await Product.findById(first._id)).stock).toBe(8);
    expect((await Product.findById(second._id)).stock).toBe(2);
  });
});