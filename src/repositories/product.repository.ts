export type ProductCategory =
  | "PUMPS"
  | "VALVES"
  | "INSTRUMENTATION"
  | "ELECTRICAL_EQUIPMENT";

export interface ProductRecord {
  id: string;
  slug: string;
  category: ProductCategory;
  isActive: boolean;
}

export interface ProductRepository {
  findAllActive(): Promise<ProductRecord[]>;

  findActiveBySlug(
    slug: string,
  ): Promise<ProductRecord | null>;
}