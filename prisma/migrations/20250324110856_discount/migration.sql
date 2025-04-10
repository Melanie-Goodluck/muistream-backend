-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "discountApplied" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isDiscount" BOOLEAN NOT NULL DEFAULT false;
