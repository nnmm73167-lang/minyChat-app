require("dotenv").config();
const express = require("express");
const { createServer } = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const jwt = require("jsonwebtoken");
const userRoutes = require("./routes/userRoutes");
const messageRoutes = require("./routes/messageRoutes");
const authRoutes = require("./routes/authRoutes");
const Message = require("./models/Message");

const app = express();
const port = 3000;

app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: "http://localhost:5173" },
});

// GUARD: token check
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) return next(new Error("no token"));

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    socket.userId = String(decoded.id);
    next();
  } catch (err) {
    next(new Error("unauthorized"));
  }
});

io.on("connection", (socket) => {
  console.log("user connected:", socket.userId, socket.id);

  // user ko apne ghar (personal room) me daalo
  socket.join(socket.userId);

  socket.on("private:message", async ({ to, text }) => {
    try {
      if (!to || !text || !text.trim()) return;

      const msg = await Message.create({
        sender: socket.userId,
        receiver: to,
        text,
      });

      // receiver ke ghar + sender ke ghar dono me bhejo
      io.to(to).to(socket.userId).emit("private:message", {
        id: msg._id,
        from: socket.userId,
        to,
        text: msg.text,
        createdAt: msg.createdAt,
      });
    } catch (err) {
      console.error("message error:", err.message);
      socket.emit("private:error", { message: "Message send nahi hua" });
    }
  });

  socket.on("disconnect", (reason) => {
    console.log("user left:", socket.userId, reason);
  });
});

app.get("/", (req, res) => res.send("Hello World!"));

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    httpServer.listen(port, () =>
      console.log(`Server running on port ${port}`),
    );
  })
  .catch((err) => console.error(err));
