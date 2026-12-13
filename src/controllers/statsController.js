const Order = require("../models/Order");
const wrap = require("../utils/wrap");

const paidStatuses = ["paid", "shipped"];

function parseYear(value) {
  if (value === undefined) return undefined;
  const year = Number(value);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return null;
  return year;
}

function buildMatch(year) {
  const match = { status: { $in: paidStatuses } };

  if (year !== undefined) {
    match.createdAt = {
      $gte: new Date(Date.UTC(year, 0, 1)),
      $lt: new Date(Date.UTC(year + 1, 0, 1)),
    };
  }

  return match;
}

const getTopCustomers = wrap(async (req, res) => {
  const result = await Order.aggregate([
    { $match: { status: { $in: paidStatuses } } },
    {
      $group: {
        _id: "$user",
        totalSpent: { $sum: "$total" },
        ordersCount: { $sum: 1 },
      },
    },
    { $sort: { totalSpent: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    {
      $project: {
        _id: 0,
        userId: "$_id",
        nom: "$user.nom",
        email: "$user.email",
        totalSpent: { $round: ["$totalSpent", 2] },
        ordersCount: 1,
      },
    },
  ]);

  res.json(result);
});

const getSalesByCategory = wrap(async (req, res) => {
  const result = await Order.aggregate([
    { $match: buildMatch() },
    { $unwind: "$items" },
    {
      $lookup: {
        from: "products",
        localField: "items.product",
        foreignField: "_id",
        as: "product",
      },
    },
    { $unwind: "$product" },
    {
      $group: {
        _id: "$product.category",
        revenue: {
          $sum: { $multiply: ["$items.price", "$items.quantity"] },
        },
        itemsSold: { $sum: "$items.quantity" },
      },
    },
    { $sort: { revenue: -1 } },
    {
      $project: {
        _id: 0,
        category: "$_id",
        revenue: { $round: ["$revenue", 2] },
        itemsSold: 1,
      },
    },
  ]);

  res.json(result);
});

const getMonthlyRevenue = wrap(async (req, res) => {
  const year = parseYear(req.query.year);
  if (year === null) {
    return res.status(400).json({ message: "Invalid year" });
  }

  const result = await Order.aggregate([
    { $match: buildMatch(year) },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
        revenue: { $sum: "$total" },
        ordersCount: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        month: "$_id",
        revenue: { $round: ["$revenue", 2] },
        ordersCount: 1,
      },
    },
  ]);

  res.json(result);
});

const getMonthlyRevenueJs = wrap(async (req, res) => {
  const year = parseYear(req.query.year);
  if (year === null) {
    return res.status(400).json({ message: "Invalid year" });
  }

  const orders = await Order.find(buildMatch(year))
    .select("total createdAt")
    .lean();

  const months = orders.reduce((acc, order) => {
    const month = order.createdAt.toISOString().slice(0, 7);
    if (!acc[month]) {
      acc[month] = { month, revenue: 0, ordersCount: 0 };
    }
    acc[month].revenue += order.total;
    acc[month].ordersCount += 1;
    return acc;
  }, {});

  const result = Object.values(months)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({ ...m, revenue: Math.round(m.revenue * 100) / 100 }));

  res.json(result);
});

module.exports = {
  getTopCustomers,
  getSalesByCategory,
  getMonthlyRevenue,
  getMonthlyRevenueJs,
};