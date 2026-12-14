import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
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

export class LocalQuoteAttachmentStorage implements QuoteAttachmentStorage {
  async store(
    input: StoreQuoteAttachmentInput,
  ): Promise<StoredQuoteAttachment> {
    await mkdir(UPLOAD_DIRECTORY, { recursive: true });

    const storedFilename = `${randomUUID()}.pdf`;
    const filePath = path.join(UPLOAD_DIRECTORY, storedFilename);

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

  async remove(storageKey: string): Promise<void> {
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.pdf$/i.test(
        storageKey,
      )
    ) {
      throw new Error("INVALID_STORAGE_KEY");
    }

    const filePath = path.join(UPLOAD_DIRECTORY, storageKey);

    await unlink(filePath);
  }
}
