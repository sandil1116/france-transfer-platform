-- CreateEnum
CREATE TYPE "ServiceType" AS ENUM ('AIRPORT_TRANSFER', 'HOTEL_TRANSFER', 'PRIVATE_CHAUFFEUR', 'SIGHTSEEING', 'PILOT_TRANSFER');

-- CreateTable
CREATE TABLE "PricingRule" (
    "id" TEXT NOT NULL,
    "serviceType" "ServiceType" NOT NULL,
    "baseFare" DECIMAL(10,2) NOT NULL,
    "perKmRate" DECIMAL(10,2) NOT NULL,
    "minimumFare" DECIMAL(10,2) NOT NULL,
    "nightSurchargePercent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "airportFee" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PricingRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PricingRule_serviceType_key" ON "PricingRule"("serviceType");
