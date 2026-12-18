import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";

import type {
  QuoteAttachmentStorage,
  StoreQuoteAttachmentInput,
  StoredQuoteAttachment,
} from "./quote-attachment.storage.js";

const UPLOAD_DIRECTORY = path.resolve(
  process.cwd(),
  "uploads",
  "quote-attachments",
);

function getFilePath(storageKey: string): string {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i.test(
      storageKey,
    )
  ) {
    throw new Error("INVALID_STORAGE_KEY");
  }

  return path.join(UPLOAD_DIRECTORY, storageKey);
}

export class LocalQuoteAttachmentStorage implements QuoteAttachmentStorage {
  // Store Attachment
  async store(
    input: StoreQuoteAttachmentInput,
  ): Promise<StoredQuoteAttachment> {
    await mkdir(UPLOAD_DIRECTORY, { recursive: true });

    const storedFilename = `${randomUUID()}.pdf`;
    const filePath = getFilePath(storedFilename);

    await writeFile(filePath, input.buffer, {
      flag: "wx",
    });

    return {
      originalFilename: path.basename(input.originalFilename),
      storedFilename,
      storageKey: storedFilename,
      mimeType: "application/pdf",
      fileSize: BigInt(input.fileSize),
    };
  }

  // Read Attachment
  async read(storageKey: string): Promise<Buffer> {
    const filePath = getFilePath(storageKey);

    return readFile(filePath);
  }

  // Remove Attachment
  async remove(storageKey: string): Promise<void> {
    const filePath = getFilePath(storageKey);

    await unlink(filePath);
  }
}
