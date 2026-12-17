
"use client";

import { useEffect, useState, type FormEvent } from "react";

type LocationId =
  | "CDG"
  | "ORLY"
  | "BEAUVAIS"
  | "DISNEY"
  | "PARIS"
  | "LA_DEFENSE";

type RatePair = {
  oneWay: number[];
  returnTrip?: number[];
};

// All arrays correspond to:
// 1-3, 4, 5, 6, 7, 8, 9, 10, ... 24 passengers.
//
// Rates are taken from VsTransfer's supplied price sheet.
// Lower rates for higher passenger counts are intentional
// and must not be automatically adjusted.

const rates: Record<string, RatePair> = {
  "CDG|PARIS": {
    oneWay: [
      75, 75, 90, 90, 100, 110, 180, 180, 180, 180,
      180, 200, 210, 220, 245, 255, 270, 280, 285, 300,
      315, 330,
    ],
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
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
    returnTrip: [
      280, 280, 280, 290, 300, 300, 560, 560, 560, 585,
      580, 600, 600, 600, 790, 810, 810, 830, 842, 860,
      875, 900,
    ],
  },

  // PARIS → Paris Train Stations is also listed in
  // the company price sheet. It is not exposed yet
  // because the requested dropdown has only six locations.

  "PARIS|TRAIN_STATIONS": {
    oneWay: [
      55, 55, 60, 60, 75, 75, 110, 120, 120, 120,
      130, 140, 150, 150, 180, 180, 195, 195, 210, 210,
      225, 225,
    ],
  },

  "ORLY|CDG": {
    oneWay: [
      100, 115, 120, 132, 140, 140, 240, 240, 255, 270,
      280, 280, 280, 280, 390, 405, 410, 415, 420, 420,
      420, 420,
    ],
    returnTrip: [
      200, 200, 210, 230, 240, 255, 410, 425, 435, 460,
      475, 495, 505, 510, 690, 700, 705, 715, 720, 735,
      745, 750,
    ],
  },
};

const locations: { id: LocationId; label: string }[] = [
  { id: "CDG", label: "Charles de Gaulle Airport (CDG)" },
  { id: "ORLY", label: "Orly Airport" },
  { id: "BEAUVAIS", label: "Beauvais Airport" },
  { id: "DISNEY", label: "Disneyland Paris" },
  {
    id: "PARIS",
    label: "Paris City (hotels & railway stations)",
  },
  { id: "LA_DEFENSE", label: "La Défense" },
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
  type: "oneWay" | "returnTrip"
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

  // 1, 2 and 3 passengers share index 0.
  // 4 passengers = index 1, ... 24 = index 21.
  const index = passengers <= 3 ? 0 : passengers - 3;
  const fare = route[type]?.[index];

  return typeof fare === "number" &&
    Number.isFinite(fare)
    ? fare
    : null;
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
  const [pickup, setPickup] = useState<LocationId>("CDG");
  const [dropoff, setDropoff] =
    useState<LocationId>("DISNEY");

  const [pickupDate, setPickupDate] = useState("");
  const [passengers, setPassengers] = useState("2");

  const [todayParis, setTodayParis] = useState("");

  const [showFares, setShowFares] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setTodayParis(getTodayInParis());
  }, []);

  function resetFares() {
    setShowFares(false);
    setError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setShowFares(false);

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
      setError("Please select a valid pickup date.");
      return;
    }

    setShowFares(true);
  }

  const passengerCount = Number(passengers);

  const oneWayFare = getRate(
    pickup,
    dropoff,
    passengerCount,
    "oneWay"
  );

  const returnFare = getRate(
    pickup,
    dropoff,
    passengerCount,
    "returnTrip"
  );

  return (
    <div className="booking-card">
      <div className="section-heading">
        <p className="eyebrow">PLAN YOUR JOURNEY</p>

        <h2>Book Your Private Transfer</h2>

        <p>
          Explore private transfers between Paris airports,
          Disneyland and the city.
        </p>
      </div>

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
              setPickup(event.target.value as LocationId);
              resetFares();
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
              setDropoff(event.target.value as LocationId);
              resetFares();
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
              resetFares();
            }}
          />
        </label>

        {/* PASSENGERS */}
        <label>
          Number of Passengers

          <select
            value={passengers}
            onChange={(event) => {
              setPassengers(event.target.value);
              resetFares();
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

        {/* FARE LOOKUP */}
        <button
          type="submit"
          className="search-button"
        >
          View Transfer Fares
        </button>
      </form>

      {error && (
        <div className="quote-error" role="alert">
          {error}
        </div>
      )}

      {showFares && (
        <div className="live-quote" role="status">
          <p className="eyebrow">
            VSTRANSFER PRIVATE TRANSPORT
          </p>

          <h3>Your Transfer Estimate</h3>

          <div className="quote-route">
            <strong>{getLocationLabel(pickup)}</strong>

            <span aria-hidden="true">↓</span>

            <strong>{getLocationLabel(dropoff)}</strong>
          </div>

          <div className="quote-stats">
            <div>
              <small>Pick-up Date</small>
              <strong>{pickupDate}</strong>
            </div>

            <div>
              <small>Passengers</small>
              <strong>{passengerCount}</strong>
            </div>
          </div>

          <div className="quote-price">
            <span>One-Way Transfer</span>

            <strong>
              {formatPrice(oneWayFare)}
            </strong>
          </div>

          <div className="quote-price">
            <span>Return Transfer (Both Ways)</span>

            <strong>
              {formatPrice(returnFare)}
            </strong>
          </div>

          <p className="quote-note">
            Fares are based on the selected route and
            passenger count. Return fares cover both
            journeys.
          </p>

          <p className="quote-note">
            Online reservation and payment are not enabled
            in this website demonstration.
          </p>
        </div>
      )}
    </div>
  );
}
