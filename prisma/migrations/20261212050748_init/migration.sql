-- CreateEnum
CREATE TYPE "ProductCategory" AS ENUM ('PUMPS', 'VALVES', 'INSTRUMENTATION', 'ELECTRICAL_EQUIPMENT');

-- CreateEnum
CREATE TYPE "QuoteRequestType" AS ENUM ('QUOTATION', 'TECHNICAL_CONSULTATION', 'PRODUCT_AVAILABILITY', 'OTHER');

-- CreateEnum
CREATE TYPE "QuoteRequestStatus" AS ENUM ('NEW', 'UNDER_REVIEW', 'QUOTED', 'CLOSED');

-- CreateEnum
CREATE TYPE "RequestLocale" AS ENUM ('FA', 'EN');

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "category" "ProductCategory" NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_requests" (
    "id" UUID NOT NULL,
    "reference_code" VARCHAR(30) NOT NULL,
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "phone" VARCHAR(30),
    "company_name" VARCHAR(150),
    "country" VARCHAR(100),
    "job_title" VARCHAR(100),
    "product_id" UUID,
    "quantity" INTEGER,
    "request_type" "QuoteRequestType" NOT NULL,
    "technical_requirements" TEXT,
    "locale" "RequestLocale" NOT NULL DEFAULT 'EN',
    "status" "QuoteRequestStatus" NOT NULL DEFAULT 'NEW',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "quote_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_request_attachments" (
    "id" UUID NOT NULL,
    "quote_request_id" UUID NOT NULL,
    "original_filename" VARCHAR(255) NOT NULL,
    "stored_filename" VARCHAR(255) NOT NULL,
    "storage_key" VARCHAR(500) NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "file_size" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_request_attachments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_category_idx" ON "products"("category");

-- CreateIndex
CREATE UNIQUE INDEX "quote_requests_reference_code_key" ON "quote_requests"("reference_code");

-- CreateIndex
CREATE INDEX "quote_requests_product_id_idx" ON "quote_requests"("product_id");

-- CreateIndex
CREATE INDEX "quote_requests_status_created_at_idx" ON "quote_requests"("status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "quote_request_attachments_storage_key_key" ON "quote_request_attachments"("storage_key");

-- CreateIndex
CREATE INDEX "quote_request_attachments_quote_request_id_idx" ON "quote_request_attachments"("quote_request_id");

-- AddForeignKey
ALTER TABLE "quote_requests" ADD CONSTRAINT "quote_requests_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request_attachments" ADD CONSTRAINT "quote_request_attachments_quote_request_id_fkey" FOREIGN KEY ("quote_request_id") REFERENCES "quote_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
