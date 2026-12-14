import { AppError } from "../../utils/app-error.js";

const PDF_SIGNATURE = Buffer.from("%PDF-");

export function validateQuoteAttachment(buffer: Buffer): void {
  if (buffer.length < PDF_SIGNATURE.length) {
    throw new AppError(
      400,
      "INVALID_FILE_CONTENT",
      "The uploaded file is not a valid PDF.",
    );
  }

  const signature = buffer.subarray(0, PDF_SIGNATURE.length);

  if (!signature.equals(PDF_SIGNATURE)) {
    throw new AppError(
      400,
      "INVALID_FILE_CONTENT",
      "The uploaded file is not a valid PDF.",
    );
  }
}
