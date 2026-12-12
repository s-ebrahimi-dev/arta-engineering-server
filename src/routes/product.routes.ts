import { Router } from "express";

import { ProductController } from "../controllers/product.controller.js";
import { PrismaProductRepository } from "../repositories/prisma-product.repository.js";
import { ProductService } from "../services/product.service.js";

const router = Router();

// Dependency construction
const productRepository = new PrismaProductRepository();

const productService = new ProductService(productRepository);

const productController = new ProductController(productService);

// Product routes
router.get("/", productController.getAll);

router.get("/:slug", productController.getBySlug);

export default router;
