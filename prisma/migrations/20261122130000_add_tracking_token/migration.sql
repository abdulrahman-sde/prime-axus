-- AlterTable
ALTER TABLE "order" ADD COLUMN     "trackingToken" TEXT;

-- CreateTable
CREATE TABLE "tracking_attempt" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tracking_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "order_trackingToken_key" ON "order"("trackingToken");

-- CreateIndex
CREATE INDEX "tracking_attempt_key_createdAt_idx" ON "tracking_attempt"("key", "createdAt");
