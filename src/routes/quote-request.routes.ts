import { Router } from "express";

import { QuoteRequestController } from "../controllers/quote-request.controller.js";
import { PrismaQuoteRequestRepository } from "../repositories/prisma-quote-request.repository.js";
import { PrismaProductRepository } from "../repositories/prisma-product.repository.js";
import { QuoteRequestService } from "../services/quote-request.service.js";

import { LocalQuoteAttachmentStorage } from "../features/quote-attachments/local-quote-attachment.storage.js";

import { uploadQuoteAttachment } from "../middlewares/upload.middleware.js";
import { uploadErrorHandler } from "../middlewares/upload-error.middleware.js";

import { validateBody } from "../middlewares/validate.middleware.js";
import { createQuoteRequestSchema } from "../validators/quote-request.validator.js";

const router = Router();

// Dependencies
const quoteRequestRepository = new PrismaQuoteRequestRepository();
const productRepository = new PrismaProductRepository();
const quoteAttachmentStorage = new LocalQuoteAttachmentStorage();

// Service
const quoteRequestService = new QuoteRequestService(
  quoteRequestRepository,
  productRepository,
  quoteAttachmentStorage,
  {
    adminEmail: process.env.CONTACT_INQUIRY_ADMIN_EMAIL?.trim() ?? "",
  },
);

// Controller
const quoteRequestController = new QuoteRequestController(quoteRequestService);

// POST /api/quote-requests
router.post(
  "/",
  uploadQuoteAttachment,
  uploadErrorHandler,
  validateBody(createQuoteRequestSchema),
  quoteRequestController.create,
);

export default router;
