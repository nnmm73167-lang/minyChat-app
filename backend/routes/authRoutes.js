const express = require("express");
const router = express.Router();
const {
  googleLogin,
  refresh,
  logout,
  getMe,
} = require("../controllers/authController");
const verifyAccessToken = require("../middleware/authMiddleware");

router.post("/google", googleLogin);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", verifyAccessToken, getMe);

module.exports = router;
