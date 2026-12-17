import { Router } from "express";

import { ContactInquiryController } from "../controllers/contact-inquiry.controller.js";

import { PrismaContactInquiryRepository } from "../repositories/prisma-contact-inquiry.repository.js";

import { ContactInquiryService } from "../services/contact-inquiry.service.js";

import { validateBody } from "../middlewares/validate.middleware.js";

import { createContactInquirySchema } from "../validators/contact-inquiry.validator.js";

// Dependencies
const contactInquiryRepository = new PrismaContactInquiryRepository();

// Service
const contactInquiryService = new ContactInquiryService(
  contactInquiryRepository,
  {
    adminEmail: process.env.CONTACT_INQUIRY_ADMIN_EMAIL ?? "",
  },
);

// Controller
const contactInquiryController = new ContactInquiryController(
  contactInquiryService,
);

const router = Router();

// POST /api/contact-inquiries
router.post(
  "/",
  validateBody(createContactInquirySchema),
  contactInquiryController.create,
);

export default router;
