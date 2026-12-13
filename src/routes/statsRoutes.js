const express = require("express");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const {
  getTopCustomers,
  getSalesByCategory,
  getMonthlyRevenue,
  getMonthlyRevenueJs,
} = require("../controllers/statsController");

const router = express.Router();

router.use(auth, authorize("admin"));

router.get("/top-customers", getTopCustomers);
router.get("/sales-by-category", getSalesByCategory);
router.get("/monthly-revenue", getMonthlyRevenue);
router.get("/monthly-revenue-js", getMonthlyRevenueJs);

module.exports = router;