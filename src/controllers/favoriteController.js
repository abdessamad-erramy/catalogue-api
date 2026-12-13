const User = require("../models/User");
const Product = require("../models/Product");
const wrap = require("../utils/wrap");

const getFavorites = wrap(async (req, res) => {
  const user = await User.findById(req.user.id).populate(
    "favorites",
    "title price thumbnail"
  );

  if (!user) {
    return res.status(401).json({ message: "User no longer exists" });
  }

  res.json(user.favorites);
});

const addFavorite = wrap(async (req, res) => {
  const exists = await Product.exists({ _id: req.params.productId });
  if (!exists) {
    return res.status(404).json({ message: "Product not found" });
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $addToSet: { favorites: req.params.productId } },
    { new: true }
  );

  res.json({ favorites: user.favorites });
});

const removeFavorite = wrap(async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, {
    $pull: { favorites: req.params.productId },
  });

  res.status(204).send();
});

module.exports = { getFavorites, addFavorite, removeFavorite };