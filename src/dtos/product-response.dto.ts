export type ProductCategoryDto =
  | "PUMPS"
  | "VALVES"
  | "INSTRUMENTATION"
  | "ELECTRICAL_EQUIPMENT";

export interface ProductResponseDto {
  id: string;
  slug: string;
  category: ProductCategoryDto;
  isActive: boolean;
}
