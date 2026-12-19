const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const sanitize = require("./src/middlewares/sanitize");
const authRoutes = require("./src/routes/authRoutes");
const productRoutes = require("./src/routes/productRoutes");
const orderRoutes = require("./src/routes/orderRoutes");
const userRoutes = require("./src/routes/userRoutes");
const reviewRoutes = require("./src/routes/reviewRoutes");
const favoriteRoutes = require("./src/routes/favoriteRoutes");
const statsRoutes = require("./src/routes/statsRoutes");
const notFound = require("./src/middlewares/notFound");
const errorHandler = require("./src/middlewares/errorHandler");

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(express.json({ limit: "10kb" }));
app.use(sanitize);

app.get("/api/v1/health", (req, res) => {
  res.json({ status: "OK" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/products", productRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/users/me/favorites", favoriteRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/stats", statsRoutes);
app.use("/api/v1", reviewRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;