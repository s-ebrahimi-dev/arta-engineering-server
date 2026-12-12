import "dotenv/config";

import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client.js";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured.");
}

const pool = new Pool({
  connectionString,
});

const adapter = new PrismaPg(pool);

const prisma = new PrismaClient({
  adapter,
});

// Initial product records
const products = [
  {
    slug: "industrial-centrifugal-pump",
    category: "PUMPS",
  },
  {
    slug: "industrial-gate-valve",
    category: "VALVES",
  },
  {
    slug: "pressure-transmitter",
    category: "INSTRUMENTATION",
  },
  {
    slug: "electromagnetic-flow-meter",
    category: "INSTRUMENTATION",
  },
  {
    slug: "industrial-electric-motor",
    category: "ELECTRICAL_EQUIPMENT",
  },
  {
    slug: "industrial-temperature-sensor",
    category: "INSTRUMENTATION",
  },
] as const;

async function main() {
  for (const product of products) {
    await prisma.product.upsert({
      where: {
        slug: product.slug,
      },
      update: {
        category: product.category,
      },
      create: {
        slug: product.slug,
        category: product.category,
      },
    });
  }

  console.log(
    `Successfully seeded ${products.length} products.`,
  );
}

try {
  await main();
} catch (error) {
  console.error("Product seeding failed:", error);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
  await pool.end();
}