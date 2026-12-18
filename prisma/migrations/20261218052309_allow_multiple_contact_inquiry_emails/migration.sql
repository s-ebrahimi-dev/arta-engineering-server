-- DropIndex
DROP INDEX "email_outbox_contact_inquiry_id_type_key";

-- CreateIndex
CREATE INDEX "email_outbox_contact_inquiry_id_type_created_at_idx" ON "email_outbox"("contact_inquiry_id", "type", "created_at");
