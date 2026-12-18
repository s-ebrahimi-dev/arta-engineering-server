import nodemailer from "nodemailer";

import type {
  EmailProvider,
  EmailSendResult,
  OutgoingEmail,
} from "./email.provider.js";

import type { SmtpEmailConfig } from "../../../config/email.config.js";

export class SmtpEmailProvider implements EmailProvider {
  private readonly transporter: ReturnType<typeof nodemailer.createTransport>;

  constructor(private readonly config: SmtpEmailConfig) {
    this.transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,

      ...(config.user && config.password
        ? {
            auth: {
              user: config.user,
              pass: config.password,
            },
          }
        : {}),

      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }

  async send(message: OutgoingEmail): Promise<EmailSendResult> {
    const info = await this.transporter.sendMail({
      from: {
        name: this.config.fromName,
        address: this.config.fromEmail,
      },

      to: message.to,

      ...(message.replyTo ? { replyTo: message.replyTo } : {}),

      subject: message.subject,
      text: message.text,
      html: message.html,

      ...(message.attachments?.length
        ? {
            attachments: message.attachments.map((attachment) => ({
              filename: attachment.filename,
              content: attachment.content,
              contentType: attachment.contentType,
            })),
          }
        : {}),
    });

    return {
      messageId: info.messageId,
    };
  }

  close(): void {
    this.transporter.close();
  }
}
