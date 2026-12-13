const express = require("express");
const auth = require("../middlewares/auth");
const authorize = require("../middlewares/authorize");
const { getUsers } = require("../controllers/userController");

const router = express.Router();

router.get("/", auth, authorize("admin"), getUsers);

module.exports = router;