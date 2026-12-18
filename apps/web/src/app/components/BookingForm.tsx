
"use client";

import { useState, type FormEvent } from "react";

// ==========================================
// VSTRANSFER - BOOKING FORM
// ==========================================

type LocationId =
  | "CDG"
  | "ORLY"
  | "BEAUVAIS"
  | "DISNEY"
  | "PARIS"
  | "LA_DEFENSE";

type TripType = "oneWay" | "bothWays";

type LocationOption = {
  id: LocationId;
  label: string;
  short: string;
};

// ==========================================
// TRANSFER LOCATIONS
// ==========================================

const LOCATIONS: LocationOption[] = [
  {
    id: "CDG",
    label: "Charles de Gaulle Airport (CDG)",
    short: "CDG Airport",
  },
  {
    id: "ORLY",
    label: "Orly Airport",
    short: "Orly Airport",
  },
  {
    id: "BEAUVAIS",
    label: "Beauvais Airport",
    short: "Beauvais Airport",
  },
  {
    id: "DISNEY",
    label: "Disneyland Paris",
    short: "Disneyland Paris",
  },
  {
    id: "PARIS",
    label: "Paris City (Hotels & Railway Stations)",
    short: "Paris City",
  },
  {
    id: "LA_DEFENSE",
    label: "La Défense",
    short: "La Défense",
  },
];

const PICKUP_ORDER: LocationId[] = [
  "CDG",
  "ORLY",
  "BEAUVAIS",
  "DISNEY",
  "PARIS",
  "LA_DEFENSE",
];

const DROPOFF_ORDER: LocationId[] = [
  "DISNEY",
  "PARIS",
  "LA_DEFENSE",
  "CDG",
  "ORLY",
  "BEAUVAIS",
];

// ==========================================
// OFFICIAL VSTRANSFER PRICING
//
// 1st number = 1-3 passengers
// 2nd number = 4 passengers
// 3rd number = 5 passengers
// ...
// Last number = 24 passengers
//
// Return fares are company-supplied totals.
// Do not double one-way fares.
// ==========================================

type FareTable = {
  oneWay: string;
  bothWays?: string;
};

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

  "PARIS|TRAIN_STATIONS": {
    oneWay: "55 55 60 60 75 75 110 120 120 120 130 140 150 150 180 180 195 195 210 210 225 225",
  },

  "ORLY|CDG": {
    oneWay: "100 115 120 132 140 140 240 240 255 270 280 280 280 280 390 405 410 415 420 420 420 420",
    bothWays: "200 200 210 230 240 255 410 425 435 460 475 495 505 510 690 700 705 715 720 735 745 750",
  },
};

// ==========================================
// PRICING HELPERS
// ==========================================

function getLocationName(id: LocationId): string {
  return LOCATIONS.find((item) => item.id === id)?.label ?? id;
}

function getLocationShort(id: LocationId): string {
  return LOCATIONS.find((item) => item.id === id)?.short ?? id;
}

function getFare(
  pickup: LocationId,
  dropoff: LocationId,
  totalPassengers: number,
  tripType: TripType
): number | null {
  if (
    pickup === dropoff ||
    !Number.isInteger(totalPassengers) ||
    totalPassengers < 1 ||
    totalPassengers > 24
  ) {
    return null;
  }

  const route = FARES[`${pickup}|${dropoff}`];

  if (!route) return null;

  const rawPrices = route[tripType];

  if (!rawPrices) return null;

  const prices = rawPrices
    .trim()
    .split(/\s+/)
    .map(Number);

  const index =
    totalPassengers <= 3 ? 0 : totalPassengers - 3;

  const price = prices[index];

  return Number.isFinite(price) ? price : null;
}

function formatEUR(price: number): string {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
}

// ==========================================
// MAIN BOOKING COMPONENT
// ==========================================

export default function BookingForm() {
  const [tripType, setTripType] =
    useState<TripType>("oneWay");

  const [pickup, setPickup] =
    useState<LocationId>("CDG");

  const [dropoff, setDropoff] =
    useState<LocationId>("DISNEY");

  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);

  const [showFare, setShowFare] = useState(false);
  const [error, setError] = useState("");

  const totalPassengers = adults + children + infants;

  const validPassengers =
    totalPassengers >= 1 && totalPassengers <= 24;

  const fare = getFare(
    pickup,
    dropoff,
    totalPassengers,
    tripType
  );

  // Clear the previous result when a selection changes.
  function resetFare() {
    setShowFare(false);
    setError("");
  }

  // Validate and display the price.
  function checkPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setShowFare(false);
    setError("");

    if (pickup === dropoff) {
      setError(
        "Pickup and drop-off locations must be different."
      );
      return;
    }

    if (!validPassengers) {
      setError(
        "Please select between 1 and 24 passengers."
      );
      return;
    }

    setShowFare(true);
  }

  // Booking details are passed to the next page.
  // The booking page must recalculate the fare.
  const bookingParams = new URLSearchParams({
    pickup,
    dropoff,
    tripType,
    adults: String(adults),
    children: String(children),
    infants: String(infants),
  });

  const bookingUrl = `/booking?${bookingParams.toString()}`;

  return (
    <div className="booking-card">
      {/* HEADER */}
      <div className="section-heading">
        <p className="eyebrow">
          PLAN YOUR JOURNEY
        </p>

        <h2>Book Your Private Transfer</h2>

        <p>
          Choose your route and check your transfer fare.
        </p>
      </div>

      {/* JOURNEY TYPE */}
      <div className="trip-tabs">
        <button
          type="button"
          className={tripType === "oneWay" ? "active" : ""}
          aria-pressed={tripType === "oneWay"}
          onClick={() => {
            setTripType("oneWay");
            resetFare();
          }}
        >
          One Way
        </button>

        <button
          type="button"
          className={tripType === "bothWays" ? "active" : ""}
          aria-pressed={tripType === "bothWays"}
          onClick={() => {
            setTripType("bothWays");
            resetFare();
          }}
        >
          Both Ways
        </button>
      </div>

      {/* ROUTE AND PASSENGERS */}
      <form className="booking-form" onSubmit={checkPrice}>
        <label>
          Pick-up From

          <select
            value={pickup}
            onChange={(event) => {
              setPickup(event.target.value as LocationId);
              resetFare();
            }}
          >
            {PICKUP_ORDER.map((id) => (
              <option key={id} value={id}>
                {getLocationName(id)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Drop To

          <select
            value={dropoff}
            onChange={(event) => {
              setDropoff(event.target.value as LocationId);
              resetFare();
            }}
          >
            {DROPOFF_ORDER.map((id) => (
              <option key={id} value={id}>
                {getLocationName(id)}
              </option>
            ))}
          </select>
        </label>

        <div className="passenger-section">
          <p className="passenger-section-title">
            Passengers
          </p>

          <div className="passenger-selectors">
            {/* ADULTS */}
            <label className="passenger-field">
              Adult(s)

              <select
                value={adults}
                onChange={(event) => {
                  setAdults(Number(event.target.value));
                  resetFare();
                }}
              >
                {Array.from(
                  { length: 24 },
                  (_, index) => index + 1
                ).map((count) => (
                  <option key={count} value={count}>
                    {String(count).padStart(2, "0")}
                  </option>
                ))}
              </select>
            </label>

            {/* CHILDREN */}
            <label className="passenger-field">
              Children

              <select
                value={children}
                onChange={(event) => {
                  setChildren(Number(event.target.value));
                  resetFare();
                }}
              >
                {Array.from(
                  { length: 25 },
                  (_, index) => index
                ).map((count) => (
                  <option key={count} value={count}>
                    {String(count).padStart(2, "0")}
                  </option>
                ))}
              </select>
            </label>

            {/* INFANTS */}
            <label className="passenger-field">
              Infant(s)

              <select
                value={infants}
                onChange={(event) => {
                  setInfants(Number(event.target.value));
                  resetFare();
                }}
              >
                {Array.from(
                  { length: 25 },
                  (_, index) => index
                ).map((count) => (
                  <option key={count} value={count}>
                    {String(count).padStart(2, "0")}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <p
            className={
              validPassengers
                ? "passenger-total"
                : "passenger-total passenger-total-error"
            }
            aria-live="polite"
          >
            Total Passengers: {totalPassengers} / 24
          </p>

          {!validPassengers && (
            <p className="passenger-total-error" role="alert">
              Maximum 24 passengers per booking.
            </p>
          )}

          {infants > 0 && (
            <p className="passenger-seat-message">
              Baby/booster seats are provided for free.
            </p>
          )}
        </div>

        <button type="submit" className="search-button">
          Check Transfer Price
        </button>
      </form>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="quote-error" role="alert">
          {error}
        </div>
      )}

      {/* COMPACT PRICE RESULT */}
      {showFare && (
        <div
          className="live-quote compact-fare"
          role="status"
          aria-live="polite"
        >
          {fare !== null ? (
            <>
              <div className="compact-fare-header">
                <div className="compact-fare-info">
                  <p className="compact-fare-label">
                    YOUR TRANSFER PRICE
                  </p>

                  <p className="compact-fare-route">
                    {getLocationShort(pickup)}
                    {" → "}
                    {getLocationShort(dropoff)}
                  </p>
                </div>

                <strong className="compact-fare-amount">
                  {formatEUR(fare)}
                </strong>
              </div>

              <div className="compact-fare-meta">
                <span>
                  {tripType === "oneWay"
                    ? "One Way"
                    : "Both Ways"}
                </span>

                <span aria-hidden="true">·</span>

                <span>
                  {totalPassengers}{" "}
                  {totalPassengers === 1
                    ? "Passenger"
                    : "Passengers"}
                </span>
              </div>

              {infants > 0 && (
                <p className="compact-fare-baby">
                  ✓ Baby/booster seats are provided for free.
                </p>
              )}

              <a
                href={bookingUrl}
                className="vs-book-now"
              >
                Book Now &rarr;
              </a>
            </>
          ) : (
            <>
              <p className="compact-fare-label">
                PRICE ON REQUEST
              </p>

              <p className="compact-fare-route">
                No published fixed fare is available
                for this journey.
              </p>

              <a
                className="vs-book-now"
                href="/#contact"
              >
                Contact VsTransfer &rarr;
              </a>
            </>
          )}
        </div>
      )}
    </div>
  );
}
