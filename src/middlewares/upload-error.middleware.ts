import multer from "multer";
import type { ErrorRequestHandler } from "express";

import { AppError } from "../utils/app-error.js";

export const uploadErrorHandler: ErrorRequestHandler = (
  error,
  _req,
  _res,
  next,
) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      next(
        new AppError(
          413,
          "FILE_TOO_LARGE",
          "The uploaded file exceeds the 5 MB limit.",
        ),
      );

      return;
    }

    if (error.code === "LIMIT_FILE_COUNT") {
      next(
        new AppError(400, "TOO_MANY_FILES", "Only one attachment is allowed."),
      );

      return;
    }

    next(
      new AppError(
        400,
        "INVALID_UPLOAD",
        "The uploaded file could not be processed.",
      ),
    );

    return;
  }

  if (error instanceof Error && error.message === "INVALID_FILE_TYPE") {
    next(new AppError(400, "INVALID_FILE_TYPE", "Only PDF files are allowed."));

    return;
  }

  next(error);
};
