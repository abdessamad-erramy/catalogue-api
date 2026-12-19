const request = require("supertest");
const app = require("../app");
const Product = require("../src/models/Product");
const Review = require("../src/models/Review");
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

describe("POST /products/:id/reviews", () => {
  test("returns 201 when the review is created", async () => {
    const { token } = await createUserWithToken();
    const [product] = await createProducts();
    const res = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(bearer(token))
      .send({ rating: 5, comment: "Great" });
    expect(res.status).toBe(201);
    expect(res.body.rating).toBe(5);
  });

  test("returns 400 when the rating is 6", async () => {
    const { token } = await createUserWithToken();
    const [product] = await createProducts();
    const res = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(bearer(token))
      .send({ rating: 6 });
    expect(res.status).toBe(400);
  });

  test("returns 401 without a token", async () => {
    const [product] = await createProducts();
    const res = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .send({ rating: 4 });
    expect(res.status).toBe(401);
  });

  test("returns 409 for a duplicate review", async () => {
    const { token } = await createUserWithToken();
    const [product] = await createProducts();
    const url = `/api/v1/products/${product._id}/reviews`;
    await request(app).post(url).set(bearer(token)).send({ rating: 4 });
    const res = await request(app).post(url).set(bearer(token)).send({ rating: 5 });
    expect(res.status).toBe(409);
  });

  test("recalculates rating and ratingCount", async () => {
    const first = await createUserWithToken("user", "a@test.com");
    const second = await createUserWithToken("user", "b@test.com");
    const [product] = await createProducts();
    const url = `/api/v1/products/${product._id}/reviews`;
    await request(app).post(url).set(bearer(first.token)).send({ rating: 5 });
    await request(app).post(url).set(bearer(second.token)).send({ rating: 3 });
    const updated = await Product.findById(product._id);
    expect(updated.rating).toBe(4);
    expect(updated.ratingCount).toBe(2);
  });
});

describe("DELETE /reviews/:id", () => {
  test("returns 403 for another user", async () => {
    const owner = await createUserWithToken("user", "owner@test.com");
    const other = await createUserWithToken("user", "other@test.com");
    const [product] = await createProducts();
    const created = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(bearer(owner.token))
      .send({ rating: 4 });
    const res = await request(app)
      .delete(`/api/v1/reviews/${created.body._id}`)
      .set(bearer(other.token));
    expect(res.status).toBe(403);
  });

  test("returns 204 for the owner and resets the rating", async () => {
    const owner = await createUserWithToken();
    const [product] = await createProducts();
    const created = await request(app)
      .post(`/api/v1/products/${product._id}/reviews`)
      .set(bearer(owner.token))
      .send({ rating: 4 });
    const res = await request(app)
      .delete(`/api/v1/reviews/${created.body._id}`)
      .set(bearer(owner.token));
    expect(res.status).toBe(204);
    const updated = await Product.findById(product._id);
    expect(updated.rating).toBe(0);
    expect(updated.ratingCount).toBe(0);
  });
});

describe("GET /products/:id/reviews", () => {
  test("paginates with a cursor and ends with a null nextCursor", async () => {
    const [product] = await createProducts();
    for (const email of ["a@test.com", "b@test.com", "c@test.com"]) {
      const { user } = await createUserWithToken("user", email);
      await Review.create({
        product: product._id,
        user: user._id,
        rating: 4,
        comment: "ok",
      });
    }
    const base = `/api/v1/products/${product._id}/reviews`;
    const first = await request(app).get(`${base}?limit=2`);
    expect(first.status).toBe(200);
    expect(first.body.data).toHaveLength(2);
    expect(first.body.nextCursor).not.toBeNull();
    const second = await request(app).get(
      `${base}?limit=2&cursor=${first.body.nextCursor}`
    );
    expect(second.body.data).toHaveLength(1);
    expect(second.body.nextCursor).toBeNull();
  });

  test("returns 400 for an invalid cursor", async () => {
    const [product] = await createProducts();
    const res = await request(app).get(
      `/api/v1/products/${product._id}/reviews?cursor=abc`
    );
    expect(res.status).toBe(400);
  });
});