import { prisma } from "../config/database.js";

import type { ProductRepository } from "./product.repository.js";

export class PrismaProductRepository implements ProductRepository {
  async findAllActive() {
    return prisma.product.findMany({
      where: {
        isActive: true,
      },

      orderBy: {
        slug: "asc",
      },

      select: {
        id: true,
        slug: true,
        category: true,
        isActive: true,
      },
    });
  }

  async findActiveBySlug(slug: string) {
    return prisma.product.findFirst({
      where: {
        slug,
        isActive: true,
      },

      select: {
        id: true,
        slug: true,
        category: true,
        isActive: true,
      },
    });
  }
}