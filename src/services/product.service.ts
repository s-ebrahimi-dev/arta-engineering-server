import type { ProductRepository } from "../repositories/product.repository.js";

export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
  ) {}

  async getAllActiveProducts() {
    return this.productRepository.findAllActive();
  }

  async getActiveProductBySlug(slug: string) {
    return this.productRepository.findActiveBySlug(slug);
  }
}