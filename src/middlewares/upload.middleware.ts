import multer from "multer";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedMimeTypes = ["application/pdf"];

export const uploadQuoteAttachment = multer({
  storage: multer.memoryStorage(),

  // Decode uploaded filenames as UTF-8.
  defParamCharset: "utf8",

  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },

  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.includes(file.mimetype)) {
      callback(new Error("INVALID_FILE_TYPE"));
      return;
    }

    callback(null, true);
  },
}).single("attachment");
