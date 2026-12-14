const mongoose = require("mongoose");
const Message = require("../models/Message");

exports.getMessages = async (req, res) => {
  try {
    const me = req.userId;
    const other = req.params.userId;

    if (!mongoose.isValidObjectId(other)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    const messages = await Message.find({
      $or: [
        { sender: me, receiver: other },
        { sender: other, receiver: me },
      ],
    }).sort({ createdAt: 1 });

    res.json(
      messages.map((m) => ({
        id: m._id,
        from: String(m.sender),
        to: String(m.receiver),
        text: m.text,
        createdAt: m.createdAt,
      })),
    );
  } catch (err) {
    console.error("getMessages error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
};
