/*
  Warnings:

  - A unique constraint covering the columns `[idempotency_key]` on the table `contact_inquiries` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "contact_inquiries" ADD COLUMN     "idempotency_key" VARCHAR(64),
ADD COLUMN     "request_hash" CHAR(64);

-- CreateIndex
CREATE UNIQUE INDEX "contact_inquiries_idempotency_key_key" ON "contact_inquiries"("idempotency_key");
