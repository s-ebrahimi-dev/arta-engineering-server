-- CreateEnum
CREATE TYPE "QuoteRequestStatusChangeSource" AS ENUM ('SYSTEM', 'ADMIN_DASHBOARD');

-- CreateTable
CREATE TABLE "quote_request_status_events" (
    "id" UUID NOT NULL,
    "quote_request_id" UUID NOT NULL,
    "from_status" "QuoteRequestStatus",
    "to_status" "QuoteRequestStatus" NOT NULL,
    "source" "QuoteRequestStatusChangeSource" NOT NULL,
    "admin_user_id" UUID,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_request_status_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quote_request_status_events_quote_request_id_created_at_idx" ON "quote_request_status_events"("quote_request_id", "created_at");

-- CreateIndex
CREATE INDEX "quote_request_status_events_admin_user_id_created_at_idx" ON "quote_request_status_events"("admin_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "quote_request_status_events" ADD CONSTRAINT "quote_request_status_events_quote_request_id_fkey" FOREIGN KEY ("quote_request_id") REFERENCES "quote_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quote_request_status_events" ADD CONSTRAINT "quote_request_status_events_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
