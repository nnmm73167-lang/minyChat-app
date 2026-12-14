const User = require("../models/User");

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.userId } }).select(
      "name email photoURL",
    );
    res.json(users);
  } catch (err) {
    console.error("getUsers error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};
