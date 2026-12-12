import type { ProductRecord } from "../repositories/product.repository.js";

import type { ProductResponseDto } from "../dtos/product-response.dto.js";

export function toProductResponseDto(
  product: ProductRecord,
): ProductResponseDto {
  return {
    id: product.id,
    slug: product.slug,
    category: product.category,
    isActive: product.isActive,
  };
}