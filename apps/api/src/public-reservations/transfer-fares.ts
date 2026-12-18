
export type LocationId =
  | "CDG"
  | "ORLY"
  | "BEAUVAIS"
  | "DISNEY"
  | "PARIS"
  | "LA_DEFENSE";

export type TripType = "oneWay" | "bothWays";

type FareTable = {
  oneWay: string;
  bothWays?: string;
};

// Official company fares.
// Index 0 = 1-3 passengers.
// Indices 1-21 = 4-24 passengers.
// Both Ways values are already total return fares.

const FARES: Record<string, FareTable> = {
  "CDG|PARIS": {
    oneWay: "75 75 90 90 100 110 180 180 180 180 180 200 210 220 245 255 270 280 285 300 315 330",
    bothWays: "150 150 164 180 200 220 310 320 330 345 360 400 420 435 490 510 540 560 570 600 630 660",
  },
  "CDG|ORLY": {
    oneWay: "100 115 120 132 140 140 280 240 255 270 280 280 280 280 390 405 410 415 420 420 420 420",
    bothWays: "200 200 210 230 240 255 410 425 435 460 475 495 505 510 690 700 705 715 720 735 745 750",
  },
  "CDG|DISNEY": {
    oneWay: "70 75 82 86 90 95 155 160 165 172 176 180 185 190 255 258 262 267 270 275 280 285",
    bothWays: "140 150 164 172 180 190 310 320 330 344 352 360 370 380 510 516 524 534 540 550 560 570",
  },
  "CDG|LA_DEFENSE": {
    oneWay: "70 70 75 75 90 90 140 140 150 150 160 160 180 180 225 225 240 240 240 255 255 255",
    bothWays: "140 140 150 150 180 180 255 270 285 285 300 300 315 315 450 450 465 465 480 495 510 510",
  },
  "ORLY|PARIS": {
    oneWay: "70 70 75 75 90 100 140 150 150 150 160 160 180 200 225 225 240 240 270 270 290 300",
    bothWays: "140 140 150 150 180 200 280 280 300 300 320 320 390 400 450 450 480 480 540 540 580 600",
  },
  "ORLY|DISNEY": {
    oneWay: "75 79 82 90 95 100 155 160 180 180 180 190 195 200 250 255 265 275 285 250 295 300",
    bothWays: "150 158 164 180 190 200 309 320 330 338 360 380 390 400 500 510 529 550 570 579 590 600",
  },
  "BEAUVAIS|PARIS": {
    oneWay: "140 140 140 150 150 150 280 280 290 290 300 300 300 300 420 420 435 435 435 450 450 450",
    bothWays: "280 280 280 290 300 300 560 560 560 580 585 600 600 600 790 810 810 830 842 860 875 900",
  },
  "BEAUVAIS|DISNEY": {
    oneWay: "140 150 160 165 180 185 300 316 320 325 340 347 360 370 465 480 491 510 527 533 543 555",
    bothWays: "280 300 320 330 360 370 600 632 640 650 680 694 720 740 930 960 982 1020 1054 1066 1085 1110",
  },
  "DISNEY|CDG": {
    oneWay: "70 75 82 86 90 95 155 160 165 172 176 180 185 190 255 258 262 267 270 275 280 285",
    bothWays: "140 150 164 172 180 190 310 320 330 344 352 360 370 380 510 516 524 534 540 550 560 570",
  },
  "DISNEY|ORLY": {
    oneWay: "75 79 82 90 95 100 155 160 165 169 180 190 195 200 250 255 265 275 285 290 295 300",
    bothWays: "150 158 162 169 190 200 309 320 330 338 360 380 390 400 500 510 529 550 570 579 590 600",
  },
  "DISNEY|PARIS": {
    oneWay: "79 86 90 96 100 110 172 180 185 190 195 200 205 213 281 285 290 295 300 309 320 330",
    bothWays: "140 140 150 160 180 180 320 340 340 340 360 380 380 380 510 510 530 550 570 570 570 570",
  },
  "DISNEY|BEAUVAIS": {
    oneWay: "140 150 160 165 180 185 300 316 320 325 340 347 360 370 465 480 491 510 527 533 543 555",
    bothWays: "280 300 320 330 360 370 600 632 640 650 680 694 720 740 930 960 982 1020 1054 1066 1085 1110",
  },
  "PARIS|CDG": {
    oneWay: "75 75 90 90 100 110 180 180 180 180 180 200 210 220 245 255 270 280 285 300 315 330",
    bothWays: "150 150 164 180 200 220 310 320 330 345 360 400 420 435 490 510 540 560 570 600 630 660",
  },
  "PARIS|ORLY": {
    oneWay: "70 70 75 75 90 100 140 150 150 150 160 180 180 200 225 225 240 240 270 270 290 300",
    bothWays: "140 140 150 150 180 200 280 280 300 300 320 320 390 400 450 450 480 480 540 540 580 600",
  },
  "PARIS|DISNEY": {
    oneWay: "79 86 90 96 100 110 172 180 185 190 195 200 205 213 281 285 290 295 300 309 320 330",
    bothWays: "140 140 150 160 180 180 320 340 340 340 360 360 380 380 510 510 530 550 570 570 570 570",
  },
  "PARIS|BEAUVAIS": {
    oneWay: "140 140 140 150 150 150 280 280 290 290 300 300 300 300 420 420 435 435 435 450 450 450",
    bothWays: "280 280 280 290 300 300 560 560 560 585 580 600 600 600 790 810 810 830 842 860 875 900",
  },
  "ORLY|CDG": {
    oneWay: "100 115 120 132 140 140 240 240 255 270 280 280 280 280 390 405 410 415 420 420 420 420",
    bothWays: "200 200 210 230 240 255 410 425 435 460 475 495 505 510 690 700 705 715 720 735 745 750",
  },
};

const AVAILABLE_LOCATIONS: LocationId[] = [
  "CDG",
  "ORLY",
  "BEAUVAIS",
  "DISNEY",
  "PARIS",
  "LA_DEFENSE",
];

export function isLocation(
  value: string,
): value is LocationId {
  return AVAILABLE_LOCATIONS.some((id) => id === value);
}

export function isTripType(
  value: string,
): value is TripType {
  return value === "oneWay" || value === "bothWays";
}

export function getFareCents(
  pickup: LocationId,
  dropoff: LocationId,
  passengers: number,
  tripType: TripType,
): number | null {
  if (
    pickup === dropoff ||
    !Number.isInteger(passengers) ||
    passengers < 1 ||
    passengers > 24
  ) {
    return null;
  }

  const route = FARES[`${pickup}|${dropoff}`];
  const raw = route?.[tripType];

  if (!raw) return null;

  const prices = raw.trim().split(/\s+/).map(Number);
  const index = passengers <= 3 ? 0 : passengers - 3;
  const fare = prices[index];

  return Number.isFinite(fare)
    ? Math.round(fare * 100)
    : null;
}
