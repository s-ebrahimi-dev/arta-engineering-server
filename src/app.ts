import express from "express";
import { prisma } from "./config/database.js";

const app = express();

app.use(express.json());

// Application health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    message: "Arta Engineering API is running.",
  });
});

// Database health check
app.get("/api/health/database", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    console.error("Database health check failed:", error);

    res.status(503).json({
      status: "error",
      database: "disconnected",
    });
  }
});

export default app;