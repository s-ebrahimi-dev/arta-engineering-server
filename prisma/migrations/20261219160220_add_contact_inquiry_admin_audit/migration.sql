-- AlterEnum
ALTER TYPE "ContactInquiryStatusChangeSource" ADD VALUE 'ADMIN_DASHBOARD';

-- AlterTable
ALTER TABLE "contact_inquiry_status_events" ADD COLUMN     "admin_user_id" UUID;

-- CreateIndex
CREATE INDEX "contact_inquiry_status_events_admin_user_id_created_at_idx" ON "contact_inquiry_status_events"("admin_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "contact_inquiry_status_events" ADD CONSTRAINT "contact_inquiry_status_events_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
