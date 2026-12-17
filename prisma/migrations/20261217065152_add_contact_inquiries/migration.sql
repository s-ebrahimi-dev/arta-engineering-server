-- CreateEnum
CREATE TYPE "ContactInquiryStatus" AS ENUM ('RECEIVED', 'UNDER_REVIEW', 'REPLIED', 'CLOSED');

-- CreateEnum
CREATE TYPE "ContactInquiryEmailType" AS ENUM ('ADMIN_NOTIFICATION', 'CUSTOMER_CONFIRMATION');

-- CreateEnum
CREATE TYPE "EmailOutboxStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED');

-- CreateEnum
CREATE TYPE "ContactInquiryStatusChangeSource" AS ENUM ('SYSTEM', 'ADMIN_EMAIL_LINK');

-- CreateTable
CREATE TABLE "contact_inquiries" (
    "id" UUID NOT NULL,
    "tracking_code" VARCHAR(32) NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "company_name" VARCHAR(150),
    "subject" VARCHAR(180) NOT NULL,
    "message" TEXT NOT NULL,
    "locale" "RequestLocale" NOT NULL DEFAULT 'EN',
    "status" "ContactInquiryStatus" NOT NULL DEFAULT 'RECEIVED',
    "admin_action_nonce" VARCHAR(64) NOT NULL,
    "admin_action_expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "contact_inquiries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_inquiry_status_events" (
    "id" UUID NOT NULL,
    "contact_inquiry_id" UUID NOT NULL,
    "from_status" "ContactInquiryStatus",
    "to_status" "ContactInquiryStatus" NOT NULL,
    "source" "ContactInquiryStatusChangeSource" NOT NULL DEFAULT 'SYSTEM',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_inquiry_status_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_outbox" (
    "id" UUID NOT NULL,
    "contact_inquiry_id" UUID NOT NULL,
    "type" "ContactInquiryEmailType" NOT NULL,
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

    CONSTRAINT "email_outbox_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "contact_inquiries_tracking_code_key" ON "contact_inquiries"("tracking_code");

-- CreateIndex
CREATE INDEX "contact_inquiries_status_created_at_idx" ON "contact_inquiries"("status", "created_at");

-- CreateIndex
CREATE INDEX "contact_inquiry_status_events_contact_inquiry_id_created_at_idx" ON "contact_inquiry_status_events"("contact_inquiry_id", "created_at");

-- CreateIndex
CREATE INDEX "email_outbox_status_next_attempt_at_idx" ON "email_outbox"("status", "next_attempt_at");

-- CreateIndex
CREATE UNIQUE INDEX "email_outbox_contact_inquiry_id_type_key" ON "email_outbox"("contact_inquiry_id", "type");

-- AddForeignKey
ALTER TABLE "contact_inquiry_status_events" ADD CONSTRAINT "contact_inquiry_status_events_contact_inquiry_id_fkey" FOREIGN KEY ("contact_inquiry_id") REFERENCES "contact_inquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_outbox" ADD CONSTRAINT "email_outbox_contact_inquiry_id_fkey" FOREIGN KEY ("contact_inquiry_id") REFERENCES "contact_inquiries"("id") ON DELETE CASCADE ON UPDATE CASCADE;
