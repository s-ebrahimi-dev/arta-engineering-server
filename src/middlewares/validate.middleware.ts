import type { RequestHandler } from "express";
import type { ObjectSchema } from "joi";

export function validateBody<T>(schema: ObjectSchema<T>): RequestHandler {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      convert: true,
    });

    if (error) {
      res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "The submitted data is invalid.",
          details: error.details.map((detail) => ({
            field: detail.path.join("."),
            message: detail.message,
          })),
        },
      });

      return;
    }

    req.body = value;

    next();
  };
}
