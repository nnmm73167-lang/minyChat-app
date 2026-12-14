const express = require("express");
const router = express.Router();
const { getMessages } = require("../controllers/messageController");
const verifyAccessToken = require("../middleware/authMiddleware");

router.get("/:userId", verifyAccessToken, getMessages);

module.exports = router;
