// Outgoing Email Attachment
export interface OutgoingEmailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
}

// Outgoing Email Message
export interface OutgoingEmail {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
  attachments?: OutgoingEmailAttachment[];
}

// Email Sending Result
export interface EmailSendResult {
  messageId: string;
  previewUrl?: string;
}

// Email Provider Contract
export interface EmailProvider {
  send(message: OutgoingEmail): Promise<EmailSendResult>;

  close?(): void;
}