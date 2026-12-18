import nodemailer from "nodemailer";

import type {
  EmailProvider,
  EmailSendResult,
  OutgoingEmail,
} from "./email.provider.js";

type EtherealAccount = Awaited<ReturnType<typeof nodemailer.createTestAccount>>;

export class EtherealEmailProvider implements EmailProvider {
  private readonly transporter: ReturnType<typeof nodemailer.createTransport>;

  private readonly fromEmail: string;

  private constructor(account: EtherealAccount) {
    this.fromEmail = account.user;

    this.transporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,

      auth: {
        user: account.user,
        pass: account.pass,
      },

      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }

  // Create Ethereal Test Provider
  static async create(): Promise<EtherealEmailProvider> {
    const account = await nodemailer.createTestAccount();

    console.log("Ethereal test account created successfully.");

    return new EtherealEmailProvider(account);
  }

  // Send Test Email
  async send(message: OutgoingEmail): Promise<EmailSendResult> {
    const info = await this.transporter.sendMail({
      from: {
        name: "Arta Engineering",
        address: this.fromEmail,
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

    const previewUrl = nodemailer.getTestMessageUrl(info);

    return {
      messageId: info.messageId,
      ...(typeof previewUrl === "string" ? { previewUrl } : {}),
    };
  }

  // Close SMTP Transport
  close(): void {
    this.transporter.close();
  }
}
