import { prisma } from "../config/database.js";

export class PrismaProductRepository {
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