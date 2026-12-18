import type { OutgoingEmail } from "../../contact-inquiries/email/email.provider.js";

export type QuoteRequestEmailType =
  | "ADMIN_NOTIFICATION"
  | "CUSTOMER_CONFIRMATION";

export type QuoteRequestEmailLocale = "FA" | "EN";

export interface QuoteRequestEmailContext {
  type: QuoteRequestEmailType;
  recipientEmail: string;
  replyToEmail: string | null;
  emailSubject: string;

  quoteRequest: {
    referenceCode: string;

    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
    companyName: string | null;
    country: string | null;
    jobTitle: string | null;

    productSlug: string;
    productCategory:
      | "PUMPS"
      | "VALVES"
      | "INSTRUMENTATION"
      | "ELECTRICAL_EQUIPMENT";

    quantity: number | null;

    requestType:
      | "QUOTATION"
      | "TECHNICAL_CONSULTATION"
      | "PRODUCT_AVAILABILITY"
      | "OTHER";

    technicalRequirements: string | null;

    locale: QuoteRequestEmailLocale;

    attachments: Array<{
      originalFilename: string;
      storageKey: string;
      mimeType: string;
    }>;
  };
}

export class QuoteRequestEmailService {
  buildEmail(context: QuoteRequestEmailContext): OutgoingEmail {
    if (context.type === "ADMIN_NOTIFICATION") {
      return this.buildAdminNotification(context);
    }

    return this.buildCustomerConfirmation(context);
  }

  // Admin Notification
  private buildAdminNotification(
    context: QuoteRequestEmailContext,
  ): OutgoingEmail {
    const { quoteRequest } = context;

    const isPersian = quoteRequest.locale === "FA";

    const requestTypeLabels = {
      FA: {
        QUOTATION: "درخواست پیش‌فاکتور",
        TECHNICAL_CONSULTATION: "مشاوره فنی",
        PRODUCT_AVAILABILITY: "استعلام موجودی",
        OTHER: "سایر",
      },
      EN: {
        QUOTATION: "Quotation",
        TECHNICAL_CONSULTATION: "Technical Consultation",
        PRODUCT_AVAILABILITY: "Product Availability",
        OTHER: "Other",
      },
    };

    const categoryLabels = {
      FA: {
        PUMPS: "پمپ‌ها",
        VALVES: "شیرآلات صنعتی",
        INSTRUMENTATION: "ابزار دقیق",
        ELECTRICAL_EQUIPMENT: "تجهیزات الکتریکی",
      },
      EN: {
        PUMPS: "Pumps",
        VALVES: "Valves",
        INSTRUMENTATION: "Instrumentation",
        ELECTRICAL_EQUIPMENT: "Electrical Equipment",
      },
    };

    const content = isPersian
      ? {
          title: "درخواست پیش‌فاکتور جدید",
          description: "یک درخواست جدید از طریق وب‌سایت ثبت شده است.",
          customer: "نام مشتری",
          email: "ایمیل",
          phone: "تلفن",
          company: "شرکت",
          country: "کشور",
          jobTitle: "سمت شغلی",
          referenceCode: "کد پیگیری",
          product: "شناسه محصول",
          category: "دسته‌بندی محصول",
          quantity: "تعداد",
          requestType: "نوع درخواست",
          technicalRequirements: "نیازمندی‌های فنی",
          attachments: "فایل‌های پیوست",
          noAttachments: "بدون فایل پیوست",
          missingValue: "ثبت نشده",
          footer:
            "برای پاسخ به مشتری می‌توانید مستقیماً به این ایمیل پاسخ دهید.",
        }
      : {
          title: "New Quote Request",
          description: "A new request has been submitted through the website.",
          customer: "Customer",
          email: "Email",
          phone: "Phone",
          company: "Company",
          country: "Country",
          jobTitle: "Job Title",
          referenceCode: "Reference Code",
          product: "Product Slug",
          category: "Product Category",
          quantity: "Quantity",
          requestType: "Request Type",
          technicalRequirements: "Technical Requirements",
          attachments: "Attachments",
          noAttachments: "No attachments",
          missingValue: "Not provided",
          footer: "Reply directly to this email to contact the customer.",
        };

    const labels = isPersian ? requestTypeLabels.FA : requestTypeLabels.EN;

    const categories = isPersian ? categoryLabels.FA : categoryLabels.EN;

    const customerName = `${quoteRequest.firstName} ${quoteRequest.lastName}`;

    const attachmentNames = quoteRequest.attachments.length
      ? quoteRequest.attachments
          .map((attachment) => attachment.originalFilename)
          .join(", ")
      : content.noAttachments;

    const rows = [
      this.createInfoRow(content.referenceCode, quoteRequest.referenceCode),
      this.createInfoRow(content.customer, customerName),
      this.createInfoRow(content.email, quoteRequest.email),
      this.createInfoRow(
        content.phone,
        quoteRequest.phone || content.missingValue,
      ),
      this.createInfoRow(
        content.company,
        quoteRequest.companyName || content.missingValue,
      ),
      this.createInfoRow(
        content.country,
        quoteRequest.country || content.missingValue,
      ),
      this.createInfoRow(
        content.jobTitle,
        quoteRequest.jobTitle || content.missingValue,
      ),
      this.createInfoRow(content.product, quoteRequest.productSlug),
      this.createInfoRow(
        content.category,
        categories[quoteRequest.productCategory],
      ),
      this.createInfoRow(
        content.quantity,
        quoteRequest.quantity?.toString() || content.missingValue,
      ),
      this.createInfoRow(content.requestType, labels[quoteRequest.requestType]),
      this.createInfoRow(content.attachments, attachmentNames),
    ].join("");

    const technicalRequirements = quoteRequest.technicalRequirements?.trim();

    const html = this.createEmailLayout(
      `
        <h2>${content.title}</h2>

        <p>${content.description}</p>

        <table style="width:100%;border-collapse:collapse;">
          ${rows}
        </table>

        ${
          technicalRequirements
            ? `
              <h3 style="margin-top:28px;">
                ${content.technicalRequirements}
              </h3>

              <div style="
                padding:16px;
                background:#f5f5f5;
                border-radius:8px;
                line-height:1.8;
                white-space:pre-wrap;
              ">${this.escapeHtml(technicalRequirements)}</div>
            `
            : ""
        }

        <p style="margin-top:28px;color:#666;font-size:13px;">
          ${content.footer}
        </p>
      `,
      quoteRequest.locale,
    );

    const text = [
      content.title,
      "",
      `${content.referenceCode}: ${quoteRequest.referenceCode}`,
      `${content.customer}: ${customerName}`,
      `${content.email}: ${quoteRequest.email}`,
      `${content.phone}: ${quoteRequest.phone || content.missingValue}`,
      `${content.company}: ${quoteRequest.companyName || content.missingValue}`,
      `${content.country}: ${quoteRequest.country || content.missingValue}`,
      `${content.jobTitle}: ${quoteRequest.jobTitle || content.missingValue}`,
      `${content.product}: ${quoteRequest.productSlug}`,
      `${content.category}: ${categories[quoteRequest.productCategory]}`,
      `${content.quantity}: ${quoteRequest.quantity ?? content.missingValue}`,
      `${content.requestType}: ${labels[quoteRequest.requestType]}`,
      "",
      `${content.technicalRequirements}:`,
      technicalRequirements || content.missingValue,
      "",
      `${content.attachments}:`,
      attachmentNames,
      "",
      content.footer,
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
    context: QuoteRequestEmailContext,
  ): OutgoingEmail {
    const { quoteRequest } = context;

    const content =
      quoteRequest.locale === "FA"
        ? {
            title: "درخواست شما دریافت شد",
            greeting: `سلام ${quoteRequest.firstName} عزیز،`,
            description:
              "درخواست پیش‌فاکتور شما با موفقیت دریافت شد. تیم آرتا مهندسی پس از بررسی اطلاعات با شما تماس خواهد گرفت.",
            referenceCode: "کد مرجع درخواست شما",
            instruction:
              "لطفاً این کد را برای پیگیری‌های بعدی نزد خود نگه دارید.",
            footer: "این ایمیل برای تأیید دریافت درخواست شما ارسال شده است.",
          }
        : {
            title: "Your Quote Request Has Been Received",
            greeting: `Hello ${quoteRequest.firstName},`,
            description:
              "Your quote request has been received successfully. Our team will review your information and contact you.",
            referenceCode: "Your Reference Code",
            instruction: "Please keep this code for future reference.",
            footer:
              "This email confirms that we have received your quote request.",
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
            ${content.referenceCode}
          </p>

          <strong style="
            display:block;
            direction:ltr;
            word-break:break-all;
            font-size:17px;
            color:#151b23;
          ">
            ${this.escapeHtml(quoteRequest.referenceCode)}
          </strong>
        </div>

        <p>${content.instruction}</p>

        <p style="color:#666;font-size:13px;">
          ${content.footer}
        </p>
      `,
      quoteRequest.locale,
    );

    const text = [
      content.title,
      "",
      content.greeting,
      "",
      content.description,
      "",
      `${content.referenceCode}:`,
      quoteRequest.referenceCode,
      "",
      content.instruction,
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
    locale: QuoteRequestEmailLocale,
  ): string {
    const isPersian = locale === "FA";

    return `
      <!DOCTYPE html>
      <html lang="${isPersian ? "fa" : "en"}" dir="${isPersian ? "rtl" : "ltr"}">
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
