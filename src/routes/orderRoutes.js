const express = require("express");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const validateObjectId = require("../middlewares/validateObjectId");
const { createOrderRules } = require("../validators/orderValidators");
const {
  createOrder,
  getOrders,
  getOrderById,
} = require("../controllers/orderController");

const router = express.Router();

router.use(auth);

router.post("/", createOrderRules, validate, createOrder);
router.get("/", getOrders);
router.get("/:id", validateObjectId, getOrderById);

module.exports = router;