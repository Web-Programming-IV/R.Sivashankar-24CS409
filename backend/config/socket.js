import { Server } from "socket.io";

let io = null;

export function initSocket(httpServer, allowedOrigins) {
  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins.length > 0 ? allowedOrigins : true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    const { userId, role } = socket.handshake.auth || {};

    if (role === "admin") {
      socket.join("role:admin");
    }
    if (role === "student" && userId) {
      socket.join(`student:${userId}`);
    }
    socket.join("library:all");

    socket.on("disconnect", () => {
      // client disconnected
    });
  });

  return io;
}

export function getIO() {
  return io;
}

export function emitLibraryEvent(event, payload, room = "library:all") {
  if (!io) return;
  io.to(room).emit(event, { ...payload, timestamp: new Date().toISOString() });
}

export function emitNotificationEvent(notification) {
  if (!io || !notification) return;
  const data = notification.toObject ? notification.toObject() : notification;
  if (data.recipientType === "admin") {
    io.to("role:admin").emit("notification:new", data);
  } else if (data.recipientType === "student" && data.student) {
    io.to(`student:${String(data.student)}`).emit("notification:new", data);
  } else {
    io.to("library:all").emit("notification:new", data);
  }
}
