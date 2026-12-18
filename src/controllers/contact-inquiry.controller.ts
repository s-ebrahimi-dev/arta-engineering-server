import type { Request, Response, NextFunction } from "express";

import { AppError } from "../utils/app-error.js";

import type { ContactInquiryService } from "../services/contact-inquiry.service.js";

import type {
  CreateContactInquiryBody,
  TrackContactInquiryBody,
  PreviewContactInquiryAdminActionBody,
  UpdateContactInquiryStatusBody,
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
        idempotencyKey: body.idempotencyKey,
        fullName: body.fullName,
        email: body.email,
        companyName: body.companyName?.trim() || null,
        subject: body.subject,
        message: body.message,

        locale: body.locale === "fa" ? ("FA" as const) : ("EN" as const),
      };

      const result = await this.contactInquiryService.createInquiry(input);

      // Same key with different request content
      if (result.outcome === "conflict") {
        res.status(409).json({
          error: {
            code: "IDEMPOTENCY_KEY_REUSED",
            message:
              "This idempotency key has already been used with different request data.",
          },
        });

        return;
      }

      res.status(result.outcome === "created" ? 201 : 200).json({
        data: {
          trackingCode: result.record.trackingCode,
          status: result.record.status,
          createdAt: result.record.createdAt,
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
  // POST /api/contact-inquiries/admin-action/preview
  previewAdminAction = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const body = req.body as PreviewContactInquiryAdminActionBody;

      const result = await this.contactInquiryService.previewAdminAction({
        trackingCode: body.trackingCode,
        token: body.token,
      });

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
  // POST /api/contact-inquiries/admin-action
  updateStatusFromAdminAction = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const body = req.body as UpdateContactInquiryStatusBody;

      const result =
        await this.contactInquiryService.updateStatusFromAdminAction({
          trackingCode: body.trackingCode,
          token: body.token,
          status: body.status,
        });

      res.status(200).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
