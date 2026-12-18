-- CreateEnum
CREATE TYPE "PublicReservationStatus" AS ENUM ('PENDING', 'CONFIRMED', 'CANCELLED');

-- CreateTable
CREATE TABLE "PublicReservationRequest" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "status" "PublicReservationStatus" NOT NULL DEFAULT 'PENDING',
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "comments" TEXT,
    "pickupCode" TEXT NOT NULL,
    "dropoffCode" TEXT NOT NULL,
    "tripType" TEXT NOT NULL,
    "adults" INTEGER NOT NULL,
    "children" INTEGER NOT NULL,
    "infants" INTEGER NOT NULL,
    "fareCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "outboundJourney" JSONB NOT NULL,
    "returnJourney" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PublicReservationRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PublicReservationRequest_reference_key" ON "PublicReservationRequest"("reference");

-- CreateIndex
CREATE INDEX "PublicReservationRequest_status_createdAt_idx" ON "PublicReservationRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "PublicReservationRequest_customerEmail_idx" ON "PublicReservationRequest"("customerEmail");
