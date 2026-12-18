import type {
  ContactInquiryEmailType,
  ContactInquiryLocale,
} from "../types.js";

import type { OutgoingEmail } from "./email.provider.js";
import { createHmac } from "node:crypto";
export interface ContactInquiryEmailContext {
  type: ContactInquiryEmailType;

  recipientEmail: string;
  replyToEmail: string | null;
  emailSubject: string;

  inquiry: {
    id: string;
    adminActionNonce: string;
    adminActionExpiresAt: Date;

    trackingCode: string;
    fullName: string;
    email: string;
    companyName: string | null;
    subject: string;
    message: string;
    locale: ContactInquiryLocale;
  };
}

export interface InquiryEmailServiceConfig {
  publicSiteUrl: string;
  adminActionSecret: string;
}

export class InquiryEmailService {
  private readonly publicSiteUrl: string;
  private readonly adminActionSecret: string;
  private createAdminActionUrl(
    inquiry: ContactInquiryEmailContext["inquiry"],
  ): string {
    const payload = [
      inquiry.id,
      inquiry.adminActionNonce,
      inquiry.adminActionExpiresAt.toISOString(),
    ].join(".");

    const token = createHmac("sha256", this.adminActionSecret)
      .update(payload)
      .digest("hex");

    const locale = inquiry.locale === "FA" ? "fa" : "en";

    const actionUrl = new URL(
      `/${locale}/admin/contact-inquiry-action`,
      this.publicSiteUrl,
    );

    // Store admin action parameters in URL Fragment.
    actionUrl.hash = new URLSearchParams({
      trackingCode: inquiry.trackingCode,
      token,
    }).toString();

    return actionUrl.toString();
  }

  constructor(config: InquiryEmailServiceConfig) {
    this.publicSiteUrl = new URL(config.publicSiteUrl).origin;
    this.adminActionSecret = config.adminActionSecret;
  }

  buildEmail(context: ContactInquiryEmailContext): OutgoingEmail {
    const { inquiry } = context;

    if (context.type === "ADMIN_NOTIFICATION") {
      return this.buildAdminNotification(context);
    }

    return this.buildCustomerConfirmation(context);
  }

  // Admin Notification
  private buildAdminNotification(
    context: ContactInquiryEmailContext,
  ): OutgoingEmail {
    const { inquiry } = context;

    // Generate secure admin action URL
    const adminActionUrl = this.createAdminActionUrl(inquiry);

    // HTML Email
    const html = this.createEmailLayout(`
    <h2>New Contact Inquiry</h2>

    <p>A new inquiry has been submitted through the website.</p>

    <table style="width:100%;border-collapse:collapse;">
      ${this.createInfoRow("Tracking Code", inquiry.trackingCode)}
      ${this.createInfoRow("Customer", inquiry.fullName)}
      ${this.createInfoRow("Email", inquiry.email)}
      ${this.createInfoRow("Company", inquiry.companyName || "—")}
      ${this.createInfoRow("Subject", inquiry.subject)}
    </table>

    <h3 style="margin-top:28px;">Message</h3>

    <div style="
      padding:16px;
      background:#f5f5f5;
      border-radius:8px;
      line-height:1.8;
    ">
      ${this.escapeHtml(inquiry.message).replace(/\r?\n/g, "<br>")}
    </div>

    <p style="margin-top:28px;color:#666;font-size:13px;">
      Reply directly to this email to contact the customer.
    </p>

    <div style="margin-top:28px;text-align:center;">
      <a
        href="${this.escapeHtml(adminActionUrl)}"
        style="
          display:inline-block;
          padding:12px 24px;
          background-color:#1f0a19;
          color:#ffffff;
          text-decoration:none;
          border-radius:6px;
          font-weight:bold;
        "
      >
        Review Inquiry & Update Status
      </a>
    </div>
  `);

    // Plain Text Email
    const text = [
      "New Contact Inquiry",
      "",
      `Tracking Code: ${inquiry.trackingCode}`,
      `Customer: ${inquiry.fullName}`,
      `Email: ${inquiry.email}`,
      `Company: ${inquiry.companyName || "—"}`,
      `Subject: ${inquiry.subject}`,
      "",
      "Message:",
      inquiry.message,
      "",
      "Admin Action:",
      adminActionUrl,
    ].join("\n");

    return {
      to: context.recipientEmail,
      replyTo: context.replyToEmail ?? undefined,
      subject: context.emailSubject,
      text,
      html,
    };
  }

  // Customer Confirmation
  private buildCustomerConfirmation(
    context: ContactInquiryEmailContext,
  ): OutgoingEmail {
    const { inquiry } = context;

    const locale = inquiry.locale === "FA" ? "fa" : "en";

    const trackingUrl = new URL(
      `/${locale}/track-inquiry`,
      this.publicSiteUrl,
    ).toString();

    const isPersian = locale === "fa";

    const content = isPersian
      ? {
          title: "درخواست شما دریافت شد",
          greeting: `سلام ${inquiry.fullName} عزیز،`,
          description:
            "پیام شما با موفقیت دریافت شد. تیم آرتا مهندسی درخواست شما را بررسی خواهد کرد.",
          trackingLabel: "کد پیگیری درخواست شما",
          instruction:
            "برای مشاهده آخرین وضعیت درخواست خود، کد پیگیری و آدرس ایمیل ثبت‌شده را وارد کنید.",
          button: "پیگیری درخواست",
          footer: "این ایمیل برای تأیید دریافت درخواست شما ارسال شده است.",
        }
      : {
          title: "Your Inquiry Has Been Received",
          greeting: `Hello ${inquiry.fullName},`,
          description:
            "Your message has been received successfully. Our team will review your inquiry.",
          trackingLabel: "Your Tracking Code",
          instruction:
            "Use your tracking code and email address to check the latest status of your inquiry.",
          button: "Track Your Inquiry",
          footer: "This email confirms that we have received your inquiry.",
        };

    const html = this.createEmailLayout(
      `
      <h2>${content.title}</h2>

      <p>${this.escapeHtml(content.greeting)}</p>

      <p>${content.description}</p>

      <div style="
        margin:24px 0;
        padding:20px;
        background:#f5f5f5;
        border-radius:8px;
        text-align:center;
      ">
        <p style="font-size:13px;color:#666;">
          ${content.trackingLabel}
        </p>

        <strong style="
          display:block;
          direction:ltr;
          word-break:break-all;
          font-size:17px;
          color:#151b23;
        ">
          ${this.escapeHtml(inquiry.trackingCode)}
        </strong>
      </div>

      <p>${content.instruction}</p>

      <div style="text-align:center;margin:28px 0;">
        <a
          href="${this.escapeHtml(trackingUrl)}"
          style="
            display:inline-block;
            padding:13px 24px;
            border-radius:8px;
            background:#b4774a;
            color:#ffffff;
            text-decoration:none;
            font-weight:bold;
          "
        >
          ${content.button}
        </a>
      </div>

      <p style="color:#666;font-size:13px;">
        ${content.footer}
      </p>
    `,
      locale,
    );

    const text = [
      content.title,
      "",
      content.greeting,
      "",
      content.description,
      "",
      `${content.trackingLabel}:`,
      inquiry.trackingCode,
      "",
      content.instruction,
      trackingUrl,
      "",
      content.footer,
    ].join("\n");

    return {
      to: context.recipientEmail,
      subject: context.emailSubject,
      text,
      html,
    };
  }

  // Email HTML Layout
  private createEmailLayout(
    content: string,
    locale: "fa" | "en" = "en",
  ): string {
    return `
      <!DOCTYPE html>
      <html lang="${locale}" dir="${locale === "fa" ? "rtl" : "ltr"}">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>

        <body style="
          margin:0;
          padding:24px;
          background:#f3f1ec;
          font-family:Arial,sans-serif;
          color:#151b23;
        ">
          <div style="
            max-width:620px;
            margin:0 auto;
            padding:32px;
            background:#ffffff;
            border-radius:12px;
          ">
            <div style="
              padding-bottom:20px;
              border-bottom:2px solid #b4774a;
            ">
              <strong style="font-size:20px;color:#151b23;">
                ARTA ENGINEERING
              </strong>
            </div>

            <div style="padding-top:24px;line-height:1.9;">
              ${content}
            </div>

            <div style="
              margin-top:32px;
              padding-top:20px;
              border-top:1px solid #eeeeee;
              color:#777777;
              font-size:12px;
              text-align:center;
            ">
              © ${new Date().getFullYear()} Arta Engineering
            </div>
          </div>
        </body>
      </html>
    `;
  }

  // Information Table Row
  private createInfoRow(label: string, value: string): string {
    return `
      <tr>
        <td style="
          padding:10px;
          border-bottom:1px solid #eeeeee;
          font-weight:bold;
          width:35%;
        ">
          ${this.escapeHtml(label)}
        </td>

        <td style="
          padding:10px;
          border-bottom:1px solid #eeeeee;
          word-break:break-word;
        ">
          ${this.escapeHtml(value)}
        </td>
      </tr>
    `;
  }

  // Escape Untrusted HTML Content
  private escapeHtml(value: string): string {
    return value.replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };

      return entities[character];
    });
  }
}
