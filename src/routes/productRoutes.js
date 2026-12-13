const express = require("express");
const validateObjectId = require("../middlewares/validateObjectId");
const validate = require("../middlewares/validate");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const {
  createProductRules,
  updateProductRules,
} = require("../validators/productValidators");
const {
  getProducts,
  getCategories,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");

const router = express.Router();

router.get("/", getProducts);
router.get("/categories", getCategories);
router.get("/:id", validateObjectId, getProductById);
router.post("/", auth, authorize("admin"), createProductRules, validate, createProduct);
router.put(
  "/:id",
  auth,
  authorize("admin"),
  validateObjectId,
  updateProductRules,
  validate,
  updateProduct
);
router.delete("/:id", auth, authorize("admin"), validateObjectId, deleteProduct);

module.exports = router;