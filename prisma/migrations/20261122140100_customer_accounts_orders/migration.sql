-- New sign-ups are customers. Existing users keep their current role.
ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'CUSTOMER';

-- Link orders to customer accounts and store a contact phone.
ALTER TABLE "order" ADD COLUMN "customerPhone" TEXT;
ALTER TABLE "order" ADD COLUMN "userId" TEXT;
ALTER TABLE "order" ADD COLUMN "checkoutKey" TEXT;

CREATE UNIQUE INDEX "order_checkoutKey_key" ON "order"("checkoutKey");

CREATE INDEX "order_userId_idx" ON "order"("userId");

ALTER TABLE "order" ADD CONSTRAINT "order_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
