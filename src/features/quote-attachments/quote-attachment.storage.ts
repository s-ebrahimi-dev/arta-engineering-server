export interface StoreQuoteAttachmentInput {
  buffer: Buffer;
  originalFilename: string;
  mimeType: string;
  fileSize: number;
}

export interface StoredQuoteAttachment {
  originalFilename: string;
  storedFilename: string;
  storageKey: string;
  mimeType: string;
  fileSize: bigint;
}

export interface QuoteAttachmentStorage {
  store(input: StoreQuoteAttachmentInput): Promise<StoredQuoteAttachment>;

  read(storageKey: string): Promise<Buffer>;

  remove(storageKey: string): Promise<void>;
}
