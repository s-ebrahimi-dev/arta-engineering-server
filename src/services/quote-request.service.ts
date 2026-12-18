import type { ProductRepository } from "../repositories/product.repository.js";
import { AppError } from "../utils/app-error.js";
import type {
  CreateQuoteRequestRecord,
  QuoteRequestRepository,
} from "../repositories/quote-request.repository.js";
import type { StoreQuoteAttachmentInput } from "../features/quote-attachments/quote-attachment.storage.js";
import type { QuoteAttachmentStorage } from "../features/quote-attachments/quote-attachment.storage.js";
import { validateQuoteAttachment } from "../features/quote-attachments/quote-attachment.validator.js";
export interface CreateQuoteRequestInput extends Omit<
  CreateQuoteRequestRecord,
  "productId" | "referenceCode" | "attachments" | "emails"
> {
  productSlug: string;
  attachment: StoreQuoteAttachmentInput | null;
}
interface QuoteRequestServiceConfig {
  adminEmail: string;
}
export class QuoteRequestService {
  constructor(
    private readonly quoteRequestRepository: QuoteRequestRepository,
    private readonly productRepository: ProductRepository,
    private readonly quoteAttachmentStorage: QuoteAttachmentStorage,
    private readonly config: QuoteRequestServiceConfig,
  ) {
    if (!config.adminEmail.trim()) {
      throw new Error("QUOTE_REQUEST_ADMIN_EMAIL is not configured.");
    }
  }

  async createQuoteRequest(input: CreateQuoteRequestInput) {
    const product = await this.productRepository.findActiveBySlug(
      input.productSlug,
    );

    if (!product) {
      throw new AppError(
        404,
        "PRODUCT_NOT_FOUND",
        "The requested product was not found.",
      );
    }

    let storedAttachment = null;

    if (input.attachment) {
      validateQuoteAttachment(input.attachment.buffer);

      storedAttachment = await this.quoteAttachmentStorage.store(
        input.attachment,
      );
    }

    const referenceCode = this.generateReferenceCode();
    const emails = [
      {
        type: "ADMIN_NOTIFICATION" as const,
        recipientEmail: this.config.adminEmail.trim(),
        replyToEmail: input.email,
        subject: `[${referenceCode}] New Quote Request`,
      },
      {
        type: "CUSTOMER_CONFIRMATION" as const,
        recipientEmail: input.email,
        replyToEmail: null,
        subject:
          input.locale === "FA"
            ? `تأیید دریافت درخواست پیش‌فاکتور - ${referenceCode}`
            : `Quote Request Received - ${referenceCode}`,
      },
    ];

    const { productSlug, attachment, ...requestData } = input;

    const attachments = storedAttachment ? [storedAttachment] : [];

    try {
      return await this.quoteRequestRepository.create({
        ...requestData,
        productId: product.id,
        referenceCode,
        attachments,
        emails,
      });
    } catch (error) {
      if (storedAttachment) {
        try {
          await this.quoteAttachmentStorage.remove(storedAttachment.storageKey);
        } catch (cleanupError) {
          console.error(
            "Failed to remove quote attachment after request creation failed:",
            cleanupError,
          );
        }
      }

      throw error;
    }
  }

  private generateReferenceCode() {
    const year = new Date().getFullYear();
    const randomCode = crypto
      .randomUUID()
      .replace(/-/g, "")
      .slice(0, 8)
      .toUpperCase();

    return `ART-${year}-${randomCode}`;
  }
}
