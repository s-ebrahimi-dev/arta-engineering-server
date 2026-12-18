-- CreateEnum
CREATE TYPE "QuoteRequestEmailType" AS ENUM ('ADMIN_NOTIFICATION', 'CUSTOMER_CONFIRMATION');

-- CreateTable
CREATE TABLE "quote_request_email_outbox" (
    "id" UUID NOT NULL,
    "quote_request_id" UUID NOT NULL,
    "type" "QuoteRequestEmailType" NOT NULL,
    "status" "EmailOutboxStatus" NOT NULL DEFAULT 'PENDING',
    "recipient_email" VARCHAR(254) NOT NULL,
    "reply_to_email" VARCHAR(254),
    "subject" VARCHAR(255) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "next_attempt_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "locked_at" TIMESTAMPTZ(3),
    "sent_at" TIMESTAMPTZ(3),
    "provider_message_id" VARCHAR(255),
    "last_error" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_request_email_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quote_request_email_outbox_quote_request_id_type_created_at_idx" ON "quote_request_email_outbox"("quote_request_id", "type", "created_at");

-- CreateIndex
CREATE INDEX "quote_request_email_outbox_status_next_attempt_at_idx" ON "quote_request_email_outbox"("status", "next_attempt_at");

-- AddForeignKey
ALTER TABLE "quote_request_email_outbox" ADD CONSTRAINT "quote_request_email_outbox_quote_request_id_fkey" FOREIGN KEY ("quote_request_id") REFERENCES "quote_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;
