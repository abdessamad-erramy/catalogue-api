const request = require("supertest");
const app = require("../app");
const { connect, clear, disconnect } = require("./helpers");

beforeAll(connect);
beforeEach(clear);
afterAll(disconnect);

describe("NoSQL injection", () => {
  test("rejects an operator in the login body", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: { $ne: null }, password: "x" });
    expect(res.status).toBe(400);
  });

  test("rejects a key containing a dot", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ "a.b": "x", nom: "A", email: "a@test.com", password: "Password123" });
    expect(res.status).toBe(400);
  });

  test("rejects an operator in a nested object", async () => {
    const res = await request(app)
      .post("/api/v1/orders")
      .send({ items: [{ productId: { $gt: "" }, quantity: 1 }] });
    expect(res.status).toBe(400);
  });
});