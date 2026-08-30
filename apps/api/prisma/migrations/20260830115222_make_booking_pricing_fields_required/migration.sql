/*
  Warnings:

  - Made the column `distanceKm` on table `Booking` required. This step will fail if there are existing NULL values in that column.
  - Made the column `serviceType` on table `Booking` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Booking" ALTER COLUMN "distanceKm" SET NOT NULL,
ALTER COLUMN "serviceType" SET NOT NULL;
