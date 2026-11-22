-- AlterTable
ALTER TABLE "product" ADD COLUMN     "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "discountPercent" INTEGER;
