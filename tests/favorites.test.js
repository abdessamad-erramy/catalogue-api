const request = require("supertest");
const app = require("../app");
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

describe("favorites", () => {
  test("adds a favorite without duplicates", async () => {
    const { token } = await createUserWithToken();
    const [product] = await createProducts();
    const url = `/api/v1/users/me/favorites/${product._id}`;
    await request(app).post(url).set(bearer(token));
    await request(app).post(url).set(bearer(token));
    const res = await request(app)
      .get("/api/v1/users/me/favorites")
      .set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe("iPhone 15");
  });

  test("removes a favorite", async () => {
    const { token } = await createUserWithToken();
    const [product] = await createProducts();
    const url = `/api/v1/users/me/favorites/${product._id}`;
    await request(app).post(url).set(bearer(token));
    const removed = await request(app).delete(url).set(bearer(token));
    expect(removed.status).toBe(204);
    const res = await request(app)
      .get("/api/v1/users/me/favorites")
      .set(bearer(token));
    expect(res.body).toHaveLength(0);
  });
});