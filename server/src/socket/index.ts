import { Server } from "socket.io";
import type { Server as HttpServer } from "http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { Project } from "../models/Project";
import { getJwtSecret } from "../config/jwt";
import { parseOrigins } from "../config/origins";
import { User } from "../models/User";

let io: Server | null = null;

const boardPresence = new Map<string, Map<string, Set<string>>>();

const addPresence = (projectId: string, userId: string, socketId: string) => {
  let board = boardPresence.get(projectId);
  if (!board) {
    board = new Map();
    boardPresence.set(projectId, board);
  }
  let sockets = board.get(userId);
  if (!sockets) {
    sockets = new Set();
    board.set(userId, sockets);
  }
  sockets.add(socketId);
};

const removePresence = (
  projectId: string,
  userId: string,
  socketId: string,
) => {
  const board = boardPresence.get(projectId);
  if (!board) return;
  const sockets = board.get(userId);
  if (!sockets) return;
  sockets.delete(socketId);
  if (sockets.size === 0) board.delete(userId);
  if (board.size === 0) boardPresence.delete(projectId);
};

export const broadcastPresence = async (projectId: string) => {
  if (!io) return;
  const board = boardPresence.get(projectId);
  const userIds = board ? [...board.keys()] : [];
  const users = userIds.length
    ? await User.find({ _id: { $in: userIds } }).select("name email")
    : [];
  io.to(`board:${projectId}`).emit("presence_updated", { projectId, users });
};

export const initSocket = (httpServer: HttpServer, clientUrl: string) => {
  io = new Server(httpServer, {
    cors: {
      origin: parseOrigins(clientUrl),
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Not authorized, no token"));

    try {
      const decoded = jwt.verify(
        token,
        process.env.JWT_SECRET || getJwtSecret(),
      ) as { id: string };
      socket.data.userId = decoded.id;
      next();
    } catch {
      next(new Error("Not authorized, invalid token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.data.userId}`);
    socket.join(`user:${socket.data.userId}`);

    socket.on(
      "join_board",
      async (projectId: string, ack?: (r: { ok: boolean }) => void) => {
        if (!mongoose.isValidObjectId(projectId)) return ack?.({ ok: false });

        const isMember = await Project.exists({
          _id: projectId,
          members: socket.data.userId,
        });
        if (!isMember) return ack?.({ ok: false });

        socket.join(`board:${projectId}`);
        addPresence(projectId, socket.data.userId, socket.id);
        broadcastPresence(projectId).catch(console.error);
        ack?.({ ok: true });
      },
    );

    socket.on("leave_board", (projectId: string) => {
      socket.leave(`board:${projectId}`);
      removePresence(projectId, socket.data.userId, socket.id);
      broadcastPresence(projectId).catch(console.error);
    });

    socket.on("disconnect", () => {
      const userId = socket.data.userId;
      if (!userId) return;
      for (const [projectId, board] of boardPresence) {
        if (board.get(userId)?.has(socket.id)) {
          removePresence(projectId, userId, socket.id);
          broadcastPresence(projectId).catch(console.error);
        }
      }
    });

    return io;
  });
};

export const emitToBoard = (
  projectId: string,
  event: string,
  payload: unknown,
) => {
  io?.to(`board:${projectId}`).emit(event, payload);
};

export const emitToUsers = (
  userIds: string[],
  event: string,
  payload: unknown,
) => {
  if (!io || userIds.length === 0) return;
  io.to(userIds.map((id) => `user:${id}`)).emit(event, payload);
};

export const closeBoard = (projectId: string) => {
  io?.in(`board:${projectId}`).socketsLeave(`board:${projectId}`);
};

export const kickFromBoard = async (projectId: string, userId: string) => {
  if (!io) return;
  const sockets = await io.in(`board:${projectId}`).fetchSockets();
  sockets
    .filter((s) => s.data.userId === userId)
    .forEach((s) => s.leave(`board:${projectId}`));
};
