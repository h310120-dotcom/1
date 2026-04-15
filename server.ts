import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const PORT = 3000;

  // Setup Socket.io
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Socket.io logic for collaborative canvas
  io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    // Broadcast drawing data to all OTHER clients
    socket.on("drawing-data", (data) => {
      socket.broadcast.emit("drawing-data", data);
    });

    // Broadcast cursor position to all OTHER clients
    socket.on("cursor-move", (data) => {
      socket.broadcast.emit("cursor-move", { ...data, id: socket.id });
    });

    // Handle clear canvas (admin only in a real app, here we just broadcast)
    socket.on("clear-canvas", () => {
      io.emit("clear-canvas"); // Emit to ALL clients including sender
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
      // Notify others to remove this user's cursor
      socket.broadcast.emit("cursor-remove", socket.id);
    });
  });

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
