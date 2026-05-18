import "dotenv/config";
import cors from "cors";
import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";

const app = express();
const origin = process.env.FRONTEND_ORIGIN ?? "http://localhost:3000";

app.use(cors({ origin, credentials: true }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "campusfix-ai-realtime" });
});

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin,
    credentials: true
  }
});

io.on("connection", (socket) => {
  socket.on("issue:join", (issueId: string) => socket.join(`issue:${issueId}`));
  socket.on("bus:join", (busId: string) => socket.join(`bus:${busId}`));

  socket.on("issue:update", (payload) => {
    io.emit("issue:update", payload);
    if (payload?.id) io.to(`issue:${payload.id}`).emit("issue:update", payload);
  });

  socket.on("issue:vote", (payload) => {
    io.emit("issue:vote", payload);
  });

  socket.on("issue:comment", (payload) => {
    io.emit("issue:comment", payload);
    if (payload?.issueId) io.to(`issue:${payload.issueId}`).emit("issue:comment", payload);
  });

  socket.on("notification:new", (payload) => {
    io.emit("notification:new", payload);
  });

  socket.on("bus:location", (payload) => {
    io.emit("bus:location", payload);
    if (payload?.busId) io.to(`bus:${payload.busId}`).emit("bus:location", payload);
  });

  socket.on("trip:update", (payload) => {
    io.emit("trip:update", payload);
  });
});

const port = Number(process.env.PORT ?? 4000);
httpServer.listen(port, () => {
  console.log(`CAMPUSFIX AI realtime server listening on ${port}`);
});
