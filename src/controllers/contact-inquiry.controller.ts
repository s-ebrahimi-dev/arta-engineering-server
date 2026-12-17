import type { Request, Response, NextFunction } from "express";

import { AppError } from "../utils/app-error.js";

import type { ContactInquiryService } from "../services/contact-inquiry.service.js";

import type {
  CreateContactInquiryBody,
  TrackContactInquiryBody,
} from "../validators/contact-inquiry.validator.js";

export class ContactInquiryController {
  constructor(private readonly contactInquiryService: ContactInquiryService) {}

  // POST /api/contact-inquiries
  create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const body = req.body as CreateContactInquiryBody;

      const input = {
        fullName: body.fullName,
        email: body.email,
        companyName: body.companyName?.trim() || null,
        subject: body.subject,
        message: body.message,

        locale: body.locale === "fa" ? ("FA" as const) : ("EN" as const),
      };

      const result = await this.contactInquiryService.createInquiry(input);

      res.status(201).json({
        data: {
          trackingCode: result.trackingCode,
          status: result.status,
          createdAt: result.createdAt,
        },
      });
    } catch (error) {
      next(error);
    }
  };

  // POST /api/contact-inquiries/track
  track = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const body = req.body as TrackContactInquiryBody;

      const result = await this.contactInquiryService.trackInquiry({
        trackingCode: body.trackingCode,
        email: body.email,
      });

      if (!result) {
        throw new AppError(
          404,
          "CONTACT_INQUIRY_NOT_FOUND",
          "No inquiry was found with the provided tracking information.",
        );
      }

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
