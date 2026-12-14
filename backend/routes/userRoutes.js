const express = require("express");
const router = express.Router();
const { getUsers } = require("../controllers/userController");
const verifyAccessToken = require("../middleware/authMiddleware");

router.get("/", verifyAccessToken, getUsers);

module.exports = router;
