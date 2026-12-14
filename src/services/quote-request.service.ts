import type { ProductRepository } from "../repositories/product.repository.js";
import { AppError } from "../utils/app-error.js";
import type {
  CreateQuoteRequestRecord,
  QuoteRequestRepository,
} from "../repositories/quote-request.repository.js";

export interface CreateQuoteRequestInput extends Omit<
  CreateQuoteRequestRecord,
  "productId" | "referenceCode"
> {
  productSlug: string;
}

export class QuoteRequestService {
  constructor(
    private readonly quoteRequestRepository: QuoteRequestRepository,
    private readonly productRepository: ProductRepository,
  ) {}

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
    const referenceCode = this.generateReferenceCode();

    const { productSlug, ...requestData } = input;

    return this.quoteRequestRepository.create({
      ...requestData,
      productId: product.id,
      referenceCode,
    });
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
