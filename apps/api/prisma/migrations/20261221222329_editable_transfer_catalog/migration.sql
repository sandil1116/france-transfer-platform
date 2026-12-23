-- CreateTable
CREATE TABLE "TransferLocation" (
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "pickupOrder" INTEGER NOT NULL DEFAULT 0,
    "dropoffOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransferLocation_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "TransferFare" (
    "id" TEXT NOT NULL,
    "pickupCode" TEXT NOT NULL,
    "dropoffCode" TEXT NOT NULL,
    "tripType" TEXT NOT NULL,
    "passengerBracket" INTEGER NOT NULL,
    "fareCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'EUR',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransferFare_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TransferFareAudit" (
    "id" TEXT NOT NULL,
    "pickupCode" TEXT NOT NULL,
    "dropoffCode" TEXT NOT NULL,
    "tripType" TEXT NOT NULL,
    "passengerBracket" INTEGER NOT NULL,
    "oldFareCents" INTEGER NOT NULL,
    "newFareCents" INTEGER NOT NULL,
    "changedByUserId" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TransferFareAudit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TransferLocation_isActive_pickupOrder_idx" ON "TransferLocation"("isActive", "pickupOrder");

-- CreateIndex
CREATE INDEX "TransferLocation_isActive_dropoffOrder_idx" ON "TransferLocation"("isActive", "dropoffOrder");

-- CreateIndex
CREATE INDEX "TransferFare_pickupCode_dropoffCode_tripType_isActive_idx" ON "TransferFare"("pickupCode", "dropoffCode", "tripType", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "TransferFare_pickupCode_dropoffCode_tripType_passengerBrack_key" ON "TransferFare"("pickupCode", "dropoffCode", "tripType", "passengerBracket");

-- CreateIndex
CREATE INDEX "TransferFareAudit_changedAt_idx" ON "TransferFareAudit"("changedAt");

-- CreateIndex
CREATE INDEX "TransferFareAudit_changedByUserId_idx" ON "TransferFareAudit"("changedByUserId");

-- CreateIndex
CREATE INDEX "TransferFareAudit_pickupCode_dropoffCode_tripType_idx" ON "TransferFareAudit"("pickupCode", "dropoffCode", "tripType");

-- AddForeignKey
ALTER TABLE "TransferFare" ADD CONSTRAINT "TransferFare_pickupCode_fkey" FOREIGN KEY ("pickupCode") REFERENCES "TransferLocation"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferFare" ADD CONSTRAINT "TransferFare_dropoffCode_fkey" FOREIGN KEY ("dropoffCode") REFERENCES "TransferLocation"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
