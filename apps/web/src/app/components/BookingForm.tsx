
"use client";

import { useEffect, useState, type FormEvent } from "react";

type LocationId =
  | "CDG"
  | "ORLY"
  | "BEAUVAIS"
  | "DISNEY"
  | "PARIS"
  | "LA_DEFENSE";

type TripType = "oneWay" | "bothWays";

type RatePair = {
  oneWay: number[];
  bothWays?: number[];
};

// Each array contains prices for:
// Index 0 = 1–3 passengers
// Index 1 = 4 passengers
// Index 2 = 5 passengers
// ...
// Index 21 = 24 passengers
//
// All amounts are EUR.
// These are the company's supplied rates.
// Do not automatically increase, decrease or double prices.

const rates: Record<string, RatePair> = {
  "CDG|PARIS": {
    oneWay: [
      75, 75, 90, 90, 100, 110, 180, 180, 180, 180,
      180, 200, 210, 220, 245, 255, 270, 280, 285, 300,
      315, 330,
    ],
    bothWays: [
      150, 150, 164, 180, 200, 220, 310, 320, 330, 345,
      360, 400, 420, 435, 490, 510, 540, 560, 570, 600,
      630, 660,
    ],
  },

  "CDG|ORLY": {
    oneWay: [
      100, 115, 120, 132, 140, 140, 280, 240, 255, 270,
      280, 280, 280, 280, 390, 405, 410, 415, 420, 420,
      420, 420,
    ],
    bothWays: [
      200, 200, 210, 230, 240, 255, 410, 425, 435, 460,
      475, 495, 505, 510, 690, 700, 705, 715, 720, 735,
      745, 750,
    ],
  },

  "CDG|DISNEY": {
    oneWay: [
      70, 75, 82, 86, 90, 95, 155, 160, 165, 172,
      176, 180, 185, 190, 255, 258, 262, 267, 270, 275,
      280, 285,
    ],
    bothWays: [
      140, 150, 164, 172, 180, 190, 310, 320, 330, 344,
      352, 360, 370, 380, 510, 516, 524, 534, 540, 550,
      560, 570,
    ],
  },

  "CDG|LA_DEFENSE": {
    oneWay: [
      70, 70, 75, 75, 90, 90, 140, 140, 150, 150,
      160, 160, 180, 180, 225, 225, 240, 240, 240, 255,
      255, 255,
    ],
    bothWays: [
      140, 140, 150, 150, 180, 180, 255, 270, 285, 285,
      300, 300, 315, 315, 450, 450, 465, 465, 480, 495,
      510, 510,
    ],
  },

  "ORLY|PARIS": {
    oneWay: [
      70, 70, 75, 75, 90, 100, 140, 150, 150, 150,
      160, 160, 180, 200, 225, 225, 240, 240, 270, 270,
      290, 300,
    ],
    bothWays: [
      140, 140, 150, 150, 180, 200, 280, 280, 300, 300,
      320, 320, 390, 400, 450, 450, 480, 480, 540, 540,
      580, 600,
    ],
  },

  "ORLY|DISNEY": {
    oneWay: [
      75, 79, 82, 90, 95, 100, 155, 160, 180, 180,
      180, 190, 195, 200, 250, 255, 265, 275, 285, 250,
      295, 300,
    ],
    bothWays: [
      150, 158, 164, 180, 190, 200, 309, 320, 330, 338,
      360, 380, 390, 400, 500, 510, 529, 550, 570, 579,
      590, 600,
    ],
  },

  "BEAUVAIS|PARIS": {
    oneWay: [
      140, 140, 140, 150, 150, 150, 280, 280, 290, 290,
      300, 300, 300, 300, 420, 420, 435, 435, 435, 450,
      450, 450,
    ],
    bothWays: [
      280, 280, 280, 290, 300, 300, 560, 560, 560, 580,
      585, 600, 600, 600, 790, 810, 810, 830, 842, 860,
      875, 900,
    ],
  },

  "BEAUVAIS|DISNEY": {
    oneWay: [
      140, 150, 160, 165, 180, 185, 300, 316, 320, 325,
      340, 347, 360, 370, 465, 480, 491, 510, 527, 533,
      543, 555,
    ],
    bothWays: [
      280, 300, 320, 330, 360, 370, 600, 632, 640, 650,
      680, 694, 720, 740, 930, 960, 982, 1020, 1054, 1066,
      1085, 1110,
    ],
  },

  "DISNEY|CDG": {
    oneWay: [
      70, 75, 82, 86, 90, 95, 155, 160, 165, 172,
      176, 180, 185, 190, 255, 258, 262, 267, 270, 275,
      280, 285,
    ],
    bothWays: [
      140, 150, 164, 172, 180, 190, 310, 320, 330, 344,
      352, 360, 370, 380, 510, 516, 524, 534, 540, 550,
      560, 570,
    ],
  },

  "DISNEY|ORLY": {
    oneWay: [
      75, 79, 82, 90, 95, 100, 155, 160, 165, 169,
      180, 190, 195, 200, 250, 255, 265, 275, 285, 290,
      295, 300,
    ],
    bothWays: [
      150, 158, 162, 169, 190, 200, 309, 320, 330, 338,
      360, 380, 390, 400, 500, 510, 529, 550, 570, 579,
      590, 600,
    ],
  },

  "DISNEY|PARIS": {
    oneWay: [
      79, 86, 90, 96, 100, 110, 172, 180, 185, 190,
      195, 200, 205, 213, 281, 285, 290, 295, 300, 309,
      320, 330,
    ],
    bothWays: [
      140, 140, 150, 160, 180, 180, 320, 340, 340, 340,
      360, 380, 380, 380, 510, 510, 530, 550, 570, 570,
      570, 570,
    ],
  },

  "DISNEY|BEAUVAIS": {
    oneWay: [
      140, 150, 160, 165, 180, 185, 300, 316, 320, 325,
      340, 347, 360, 370, 465, 480, 491, 510, 527, 533,
      543, 555,
    ],
    bothWays: [
      280, 300, 320, 330, 360, 370, 600, 632, 640, 650,
      680, 694, 720, 740, 930, 960, 982, 1020, 1054, 1066,
      1085, 1110,
    ],
  },

  "PARIS|CDG": {
    oneWay: [
      75, 75, 90, 90, 100, 110, 180, 180, 180, 180,
      180, 200, 210, 220, 245, 255, 270, 280, 285, 300,
      315, 330,
    ],
    bothWays: [
      150, 150, 164, 180, 200, 220, 310, 320, 330, 345,
      360, 400, 420, 435, 490, 510, 540, 560, 570, 600,
      630, 660,
    ],
  },

  "PARIS|ORLY": {
    oneWay: [
      70, 70, 75, 75, 90, 100, 140, 150, 150, 150,
      160, 180, 180, 200, 225, 225, 240, 240, 270, 270,
      290, 300,
    ],
    bothWays: [
      140, 140, 150, 150, 180, 200, 280, 280, 300, 300,
      320, 320, 390, 400, 450, 450, 480, 480, 540, 540,
      580, 600,
    ],
  },

  "PARIS|DISNEY": {
    oneWay: [
      79, 86, 90, 96, 100, 110, 172, 180, 185, 190,
      195, 200, 205, 213, 281, 285, 290, 295, 300, 309,
      320, 330,
    ],
    bothWays: [
      140, 140, 150, 160, 180, 180, 320, 340, 340, 340,
      360, 360, 380, 380, 510, 510, 530, 550, 570, 570,
      570, 570,
    ],
  },

  "PARIS|BEAUVAIS": {
    oneWay: [
      140, 140, 140, 150, 150, 150, 280, 280, 290, 290,
      300, 300, 300, 300, 420, 420, 435, 435, 435, 450,
      450, 450,
    ],
    bothWays: [
      280, 280, 280, 290, 300, 300, 560, 560, 560, 585,
      580, 600, 600, 600, 790, 810, 810, 830, 842, 860,
      875, 900,
    ],
  },

  "ORLY|CDG": {
    oneWay: [
      100, 115, 120, 132, 140, 140, 240, 240, 255, 270,
      280, 280, 280, 280, 390, 405, 410, 415, 420, 420,
      420, 420,
    ],
    bothWays: [
      200, 200, 210, 230, 240, 255, 410, 425, 435, 460,
      475, 495, 505, 510, 690, 700, 705, 715, 720, 735,
      745, 750,
    ],
  },

  // Additional rate from your company sheet.
  // Train stations are not a separate dropdown option yet.
  "PARIS|TRAIN_STATIONS": {
    oneWay: [
      55, 55, 60, 60, 75, 75, 110, 120, 120, 120,
      130, 140, 150, 150, 180, 180, 195, 195, 210, 210,
      225, 225,
    ],
  },
};

const locations: { id: LocationId; label: string }[] = [
  {
    id: "CDG",
    label: "Charles de Gaulle Airport (CDG)",
  },
  {
    id: "ORLY",
    label: "Orly Airport",
  },
  {
    id: "BEAUVAIS",
    label: "Beauvais Airport",
  },
  {
    id: "DISNEY",
    label: "Disneyland Paris",
  },
  {
    id: "PARIS",
    label: "Paris City (Hotels & Railway Stations)",
  },
  {
    id: "LA_DEFENSE",
    label: "La Défense",
  },
];

const pickupOrder: LocationId[] = [
  "CDG",
  "ORLY",
  "BEAUVAIS",
  "DISNEY",
  "PARIS",
  "LA_DEFENSE",
];

const dropoffOrder: LocationId[] = [
  "DISNEY",
  "PARIS",
  "LA_DEFENSE",
  "CDG",
  "ORLY",
  "BEAUVAIS",
];

function getLocationLabel(id: LocationId): string {
  return (
    locations.find((location) => location.id === id)?.label ?? id
  );
}

function getRate(
  pickup: LocationId,
  dropoff: LocationId,
  passengers: number,
  tripType: TripType
): number | null {
  if (
    !Number.isInteger(passengers) ||
    passengers < 1 ||
    passengers > 24
  ) {
    return null;
  }

  const route = rates[`${pickup}|${dropoff}`];

  if (!route) {
    return null;
  }

  // Passengers 1, 2 and 3 share the first price.
  const index = passengers <= 3 ? 0 : passengers - 3;

  const fare = route[tripType]?.[index];

  if (typeof fare !== "number" || !Number.isFinite(fare)) {
    return null;
  }

  return fare;
}

function formatPrice(amount: number | null): string {
  if (amount === null) {
    return "Price on request";
  }

  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

function getTodayInParis(): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value])
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

export default function BookingForm() {
  // Journey type
  const [tripType, setTripType] =
    useState<TripType>("oneWay");

  // Locations
  const [pickup, setPickup] =
    useState<LocationId>("CDG");

  const [dropoff, setDropoff] =
    useState<LocationId>("DISNEY");

  // Journey details
  const [pickupDate, setPickupDate] = useState("");
  const [passengers, setPassengers] = useState("2");

  // UI state
  const [todayParis, setTodayParis] = useState("");
  const [showFare, setShowFare] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setTodayParis(getTodayInParis());
  }, []);

  function resetFare() {
    setShowFare(false);
    setError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setShowFare(false);

    if (pickup === dropoff) {
      setError(
        "Please select different pickup and drop-off locations."
      );
      return;
    }

    if (!pickupDate) {
      setError("Please select your pickup date.");
      return;
    }

    if (pickupDate < getTodayInParis()) {
      setError(
        "Please select a valid future pickup date."
      );
      return;
    }

    setShowFare(true);
  }

  const passengerCount = Number(passengers);

  const selectedFare = getRate(
    pickup,
    dropoff,
    passengerCount,
    tripType
  );

  return (
    <div className="booking-card">
      {/* HEADING */}
      <div className="section-heading">
        <p className="eyebrow">
          PLAN YOUR JOURNEY
        </p>

        <h2>Book Your Private Transfer</h2>

        <p>
          Comfortable and reliable private transportation
          across Paris, airports and Disneyland.
        </p>
      </div>

      {/* ONE WAY / BOTH WAYS */}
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

      {/* BOOKING FORM */}
      <form
        className="booking-form"
        onSubmit={handleSubmit}
      >
        {/* PICKUP LOCATION */}
        <label>
          Pick-up From

          <select
            value={pickup}
            onChange={(event) => {
              setPickup(
                event.target.value as LocationId
              );
              resetFare();
            }}
          >
            {pickupOrder.map((id) => (
              <option key={id} value={id}>
                {getLocationLabel(id)}
              </option>
            ))}
          </select>
        </label>

        {/* DESTINATION */}
        <label>
          Drop To

          <select
            value={dropoff}
            onChange={(event) => {
              setDropoff(
                event.target.value as LocationId
              );
              resetFare();
            }}
          >
            {dropoffOrder.map((id) => (
              <option key={id} value={id}>
                {getLocationLabel(id)}
              </option>
            ))}
          </select>
        </label>

        {/* PICKUP DATE */}
        <label>
          Pick-up Date

          <input
            type="date"
            required
            min={todayParis || undefined}
            value={pickupDate}
            onChange={(event) => {
              setPickupDate(event.target.value);
              resetFare();
            }}
          />
        </label>

        {/* PASSENGER COUNT */}
        <label>
          Number of Passengers

          <select
            value={passengers}
            onChange={(event) => {
              setPassengers(event.target.value);
              resetFare();
            }}
          >
            {Array.from(
              { length: 24 },
              (_, index) => index + 1
            ).map((count) => (
              <option key={count} value={count}>
                {count} Passenger{count > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </label>

        {/* SUBMIT */}
        <button
          type="submit"
          className="search-button"
        >
          Check Transfer Price
        </button>
      </form>

      {/* ERRORS */}
      {error && (
        <div className="quote-error" role="alert">
          {error}
        </div>
      )}

      {/* SELECTED FARE */}
      {showFare && (
        <div className="live-quote" role="status">
          <p className="eyebrow">
            VSTRANSFER PRIVATE TRANSPORT
          </p>

          <h3>Your Transfer Estimate</h3>

          <div className="quote-route">
            <strong>
              {getLocationLabel(pickup)}
            </strong>

            <span aria-hidden="true">
              &darr;
            </span>

            <strong>
              {getLocationLabel(dropoff)}
            </strong>
          </div>

          <div className="quote-stats">
            <div>
              <small>Journey Type</small>

              <strong>
                {tripType === "oneWay"
                  ? "One Way"
                  : "Both Ways"}
              </strong>
            </div>

            <div>
              <small>Pick-up Date</small>

              <strong>
                {pickupDate}
              </strong>
            </div>

            <div>
              <small>Passengers</small>

              <strong>
                {passengerCount}
              </strong>
            </div>
          </div>

          {/* PRICE */}
          <div className="quote-price">
            <span>
              {tripType === "oneWay"
                ? "One-Way Transfer Fare"
                : "Both-Ways Total Fare"}
            </span>

            <strong>
              {formatPrice(selectedFare)}
            </strong>
          </div>

          <p className="quote-note">
            {tripType === "oneWay"
              ? "This fare covers one transfer journey."
              : "This is the total fare for both outbound and return journeys."}
          </p>

          {selectedFare === null && (
            <p className="quote-note">
              This route does not currently have a
              published fixed fare. Please contact
              VsTransfer for pricing.
            </p>
          )}

          <p className="quote-note">
            Online reservations and payments are
            currently unavailable in this demonstration.
          </p>
        </div>
      )}
    </div>
  );
}
