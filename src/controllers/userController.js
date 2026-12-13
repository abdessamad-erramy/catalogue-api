const User = require("../models/User");
const wrap = require("../utils/wrap");

const getUsers = wrap(async (req, res) => {
  const users = await User.find().sort("-createdAt");
  res.json(users);
});

module.exports = { getUsers };