import type { Request, Response, NextFunction } from "express";

import type { QuoteRequestService } from "../services/quote-request.service.js";
import type { CreateQuoteRequestBody } from "../validators/quote-request.validator.js";

import {
  mapQuoteRequestLocale,
  mapQuoteRequestType,
} from "../mappers/quote-request.mapper.js";

export class QuoteRequestController {
  constructor(private readonly quoteRequestService: QuoteRequestService) {}

  // POST /api/quote-requests
  create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const body = req.body as CreateQuoteRequestBody;

      const input = {
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email,
        phone: body.phone || null,
        companyName: body.companyName || null,
        country: body.country || null,
        jobTitle: body.jobTitle || null,

        productSlug: body.productSlug,
        quantity: body.quantity,

        requestType: mapQuoteRequestType(body.requestType),
        technicalRequirements: body.technicalRequirements || null,
        locale: mapQuoteRequestLocale(body.locale),

        attachment: req.file
          ? {
              buffer: req.file.buffer,
              originalFilename: req.file.originalname,
              mimeType: req.file.mimetype,
              fileSize: req.file.size,
            }
          : null,
      };

      const result = await this.quoteRequestService.createQuoteRequest(input);

      res.status(201).json({
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
