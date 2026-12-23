import "dotenv/config";
import http from "node:http";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { connectDB } from "./config/db.js";
import { initSocket } from "./config/socket.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import bookRoutes from "./routes/bookRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import circulationRoutes from "./routes/circulationRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import recommendationRoutes from "./routes/recommendationRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import rewardRoutes from "./routes/rewardRoutes.js";
import searchRoutes from "./routes/searchRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { seedDatabaseIfEmpty } from "./seed.js";
import { mountDemoFallbackRoutes } from "./demoFallback.js";

const app = express();
const httpServer = http.createServer(app);
const PORT = Number(process.env.PORT || 5000);

const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",").map((s) => s.trim()).filter(Boolean)
  : ["http://localhost:5173", "http://127.0.0.1:5173"];

initSocket(httpServer, process.env.FRONTEND_URL ? allowedOrigins : []);

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: process.env.FRONTEND_URL ? allowedOrigins : true,
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

let dbMode = "initializing";

app.get("/", (_req, res) => {
  res.json({
    message: "Welcome to Smart Library Management System!",
    status: "online",
    version: "2.1.0",
    realtime: "Socket.IO enabled",
    database: dbMode,
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    database: dbMode,
    isRealMongoDB: dbMode === "mongodb",
    service: "Smart Library Management System API",
    timestamp: new Date().toISOString(),
  });
});

async function startServer() {
  try {
    await connectDB();
    await seedDatabaseIfEmpty();
    dbMode = "mongodb";

    app.use("/api/auth", authRoutes);
    app.use("/api/dashboard", dashboardRoutes);
    app.use("/api/books", bookRoutes);
    app.use("/api/students", studentRoutes);
    app.use("/api/circulation", circulationRoutes);
    app.use("/api/ai", aiRoutes);
    app.use("/api/recommendations", recommendationRoutes);
    app.use("/api/notifications", notificationRoutes);
    app.use("/api/rewards", rewardRoutes);
    app.use("/api/search", searchRoutes);
  } catch (err) {
    if (process.env.ALLOW_LOCAL_FALLBACK === "false") {
      console.error("Failed to connect to MongoDB:", err.message);
      process.exit(1);
    }
    console.warn(`MongoDB unavailable (${err.message}). Starting in Local Demo Mode (JSON persistence)...`);
    console.warn("To use MongoDB Atlas/local MongoDB instead, update MONGODB_URI in backend/.env.");
    dbMode = "local-demo";
    await mountDemoFallbackRoutes(app);
  }

  app.use(notFound);
  app.use(errorHandler);

  httpServer.listen(PORT, () => {
    console.log(`Smart Library API + Socket.IO running on http://localhost:${PORT} [${dbMode}]`);
  });
}

const isDirectRun = process.argv[1] && process.argv[1].endsWith("server.js");
if (isDirectRun) {
  startServer();
}

export { app, httpServer, startServer };
