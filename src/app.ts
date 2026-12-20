import express from "express";
import { prisma } from "./config/database.js";
import productRoutes from "./routes/product.routes.js";
import contactInquiryRoutes from "./routes/contact-inquiry.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { notFoundHandler } from "./middlewares/not-found.middleware.js";
import cors, { type CorsOptions } from "cors";
import quoteRequestRoutes from "./routes/quote-request.routes.js";
import adminAuthRoutes from "./routes/admin-auth.routes.js";
import adminQuoteRequestRoutes from "./routes/admin-quote-request.routes.js";
import adminContactInquiryRoutes from "./routes/admin-contact-inquiry.routes.js";
import { isAllowedClientOrigin } from "./config/client-origin.config.js";
import "dotenv/config";
const app = express();
const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (!origin || isAllowedClientOrigin(origin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  },

  credentials: true,

  methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

  allowedHeaders: ["Content-Type", "Authorization"],
  exposedHeaders: ["Content-Disposition"],
};

app.use(cors(corsOptions));
app.use(express.json());
app.use("/api/products", productRoutes);
app.use("/api/quote-requests", quoteRequestRoutes);
app.use("/api/contact-inquiries", contactInquiryRoutes);
app.use("/api/admin-auth", adminAuthRoutes);
app.use("/api/admin/quote-requests", adminQuoteRequestRoutes);
app.use("/api/admin/contact-inquiries", adminContactInquiryRoutes);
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
app.use(notFoundHandler);

app.use(errorHandler);
export default app;
