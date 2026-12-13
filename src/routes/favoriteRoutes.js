const express = require("express");
const auth = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const { favoriteParamRules } = require("../validators/reviewValidators");
const {
  getFavorites,
  addFavorite,
  removeFavorite,
} = require("../controllers/favoriteController");

const router = express.Router();

router.use(auth);

router.get("/", getFavorites);
router.post("/:productId", favoriteParamRules, validate, addFavorite);
router.delete("/:productId", favoriteParamRules, validate, removeFavorite);

module.exports = router;