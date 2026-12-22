
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

import {
  getFareCents,
  type LocationId,
  type TripType,
} from "../src/public-reservations/transfer-fares";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is missing. Check apps/api/.env."
  );
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString,
  }),
});

type LocationSeed = {
  code: LocationId;
  label: string;
  shortName: string;
  pickupOrder: number;
  dropoffOrder: number;
  isActive: boolean;
};

// These codes match your existing reservation form.
// We keep their original display names and ordering.
const locations: LocationSeed[] = [
  {
    code: "CDG",
    label: "Charles de Gaulle Airport (CDG)",
    shortName: "CDG Airport",
    pickupOrder: 1,
    dropoffOrder: 4,
    isActive: true,
  },
  {
    code: "ORLY",
    label: "Orly Airport",
    shortName: "Orly Airport",
    pickupOrder: 2,
    dropoffOrder: 5,
    isActive: true,
  },
  {
    code: "BEAUVAIS",
    label: "Beauvais Airport",
    shortName: "Beauvais Airport",
    pickupOrder: 3,
    dropoffOrder: 6,
    isActive: true,
  },
  {
    code: "DISNEY",
    label: "Disneyland Paris",
    shortName: "Disneyland Paris",
    pickupOrder: 4,
    dropoffOrder: 1,
    isActive: true,
  },
  {
    code: "PARIS",
    label: "Paris City (Hotels & Railway Stations)",
    shortName: "Paris City",
    pickupOrder: 5,
    dropoffOrder: 2,
    isActive: true,
  },
  {
    code: "LA_DEFENSE",
    label: "La Défense",
    shortName: "La Défense",
    pickupOrder: 6,
    dropoffOrder: 3,
    isActive: true,
  },
];

const tripTypes: TripType[] = [
  "oneWay",
  "bothWays",
];

// The client uses one shared bracket for 1-3
// passengers, then individual brackets for 4-24.
const brackets = [
  3,
  ...Array.from(
    { length: 21 },
    (_, index) => index + 4,
  ),
];

type FareSeed = {
  pickupCode: string;
  dropoffCode: string;
  tripType: string;
  passengerBracket: number;
  fareCents: number;
  currency: string;
  isActive: boolean;
};

async function main() {
  console.log("Starting VsTransfer catalogue import...");

  // Never overwrite names or settings already
  // changed by an administrator.
  const locationResult =
    await prisma.transferLocation.createMany({
      data: locations,
      skipDuplicates: true,
    });

  console.log(
    `New locations inserted: ${locationResult.count}`
  );

  const fares: FareSeed[] = [];

  for (const pickup of locations) {
    for (const dropoff of locations) {
      if (pickup.code === dropoff.code) {
        continue;
      }

      for (const tripType of tripTypes) {
        const firstFare = getFareCents(
          pickup.code,
          dropoff.code,
          3,
          tripType,
        );

        // No published rate for this route/trip.
        if (firstFare === null) {
          continue;
        }

        for (const bracket of brackets) {
          const fareCents = getFareCents(
            pickup.code,
            dropoff.code,
            bracket,
            tripType,
          );

          // Never invent or interpolate missing
          // rates. Detect incomplete tables.
          if (
            fareCents === null ||
            !Number.isSafeInteger(fareCents) ||
            fareCents <= 0
          ) {
            throw new Error(
              `Incomplete or invalid price: ` +
                `${pickup.code} -> ${dropoff.code}, ` +
                `${tripType}, bracket ${bracket}`
            );
          }

          fares.push({
            pickupCode: pickup.code,
            dropoffCode: dropoff.code,
            tripType,
            passengerBracket: bracket,
            fareCents,
            currency: "EUR",
            isActive: true,
          });
        }
      }
    }
  }

  if (fares.length === 0) {
    throw new Error(
      "No rates found. Existing fare code was not imported."
    );
  }

  // Skip existing records instead of overwriting
  // administrator changes on subsequent runs.
  const result =
    await prisma.transferFare.createMany({
      data: fares,
      skipDuplicates: true,
    });

  const totalLocations =
    await prisma.transferLocation.count();

  const totalFares =
    await prisma.transferFare.count();

  console.log("====================================");
  console.log("VSTRANSFER CATALOGUE IMPORT COMPLETE");
  console.log("====================================");
  console.log(`Source fare entries: ${fares.length}`);
  console.log(`New fare entries: ${result.count}`);
  console.log(`Database locations: ${totalLocations}`);
  console.log(`Database fare entries: ${totalFares}`);
  console.log(
    "Existing prices have not been overwritten."
  );
}

main()
  .catch((error: unknown) => {
    console.error("Catalogue import failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
