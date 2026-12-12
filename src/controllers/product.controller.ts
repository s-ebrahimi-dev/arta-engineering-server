import type { Request, Response, NextFunction } from "express";

import type { ProductService } from "../services/product.service.js";
import { toProductResponseDto } from "../mappers/product.mapper.js";
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  // GET /api/products
  getAll = async (
    _req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const products = await this.productService.getAllActiveProducts();

      res.status(200).json({
        data: products.map(toProductResponseDto),
      });
    } catch (error) {
      next(error);
    }
  };

  // GET /api/products/:slug
  getBySlug = async (
    req: Request<{ slug: string }>,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const { slug } = req.params;

      const product = await this.productService.getActiveProductBySlug(slug);

      if (!product) {
        res.status(404).json({
          error: {
            code: "PRODUCT_NOT_FOUND",
            message: "Product not found.",
          },
        });

        return;
      }

      res.status(200).json({
        data: toProductResponseDto(product),
      });
    } catch (error) {
      next(error);
    }
  };
}
