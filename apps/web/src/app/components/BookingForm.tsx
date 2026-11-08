
"use client";

import { useEffect, useState, type FormEvent } from "react";

type ServiceType =
  | "AIRPORT_TRANSFER"
  | "HOTEL_TRANSFER"
  | "PRIVATE_CHAUFFEUR"
  | "SIGHTSEEING"
  | "PILOT_TRANSFER";

type Quote = {
  quoteId: string;
  serviceType: string;
  pickupAddress: string;
  dropoffAddress: string;
  pickupDateTime: string;
  distanceKm: number | string;
  durationMinutes: number | string;
  totalAmount: number | string;
  currency: string;
  expiresAt: string;
};

const services: { value: ServiceType; label: string }[] = [
  { value: "AIRPORT_TRANSFER", label: "Airport Transfer" },
  { value: "HOTEL_TRANSFER", label: "Hotel Transfer" },
  { value: "PRIVATE_CHAUFFEUR", label: "Private Chauffeur" },
  { value: "SIGHTSEEING", label: "Sightseeing Tour" },
  { value: "PILOT_TRANSFER", label: "Pilot Transfer" },
];

// Convert the customer's chosen France-local time to UTC.
// France uses UTC+1 in winter and UTC+2 in summer.
function franceDateTimeToISO(date: string, time: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);

  if (![year, month, day, hour, minute].every(Number.isFinite)) {
    return null;
  }

  const wallTime = Date.UTC(year, month - 1, day, hour, minute);

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  // Test both French seasonal UTC offsets.
  const candidates = [
    wallTime - 2 * 60 * 60 * 1000,
    wallTime - 1 * 60 * 60 * 1000,
  ];

  for (const candidate of candidates) {
    const parts = Object.fromEntries(
      formatter
        .formatToParts(new Date(candidate))
        .map((part) => [part.type, part.value])
    );

    if (
      Number(parts.year) === year &&
      Number(parts.month) === month &&
      Number(parts.day) === day &&
      Number(parts.hour) === hour &&
      Number(parts.minute) === minute
    ) {
      return new Date(candidate).toISOString();
    }
  }

  return null;
}

export default function BookingForm() {
  const [serviceType, setServiceType] =
    useState<ServiceType>("AIRPORT_TRANSFER");

  const [tripType, setTripType] = useState("one-way");
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [passengers, setPassengers] = useState("2");
  const [luggage, setLuggage] = useState("2");

  const [todayParis, setTodayParis] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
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

    setTodayParis(`${parts.year}-${parts.month}-${parts.day}`);
  }, []);

  function resetQuote() {
    setQuote(null);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    resetQuote();

    if (pickup.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError("Pickup and destination must be different.");
      return;
    }

    if (tripType === "return" && returnDate < date) {
      setError("Return date cannot be before the pickup date.");
      return;
    }

    const pickupDateTime = franceDateTimeToISO(date, time);

    if (!pickupDateTime) {
      setError("Invalid France pickup date or time. Choose another time.");
      return;
    }

    if (new Date(pickupDateTime).getTime() <= Date.now()) {
      setError("Please select a future pickup date and time in France.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/route-quote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          serviceType,
          pickupAddress: pickup.trim(),
          dropoffAddress: destination.trim(),
          pickupDateTime,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const message = Array.isArray(data.message)
          ? data.message.join(", ")
          : data.message;

        throw new Error(
          typeof message === "string"
            ? message
            : "Unable to calculate the transfer price."
        );
      }

      if (!data.quoteId || data.totalAmount == null) {
        throw new Error("The server returned an incomplete quote.");
      }

      setQuote(data as Quote);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="booking-card">
      <div className="section-heading">
        <p className="eyebrow">PLAN YOUR JOURNEY</p>
        <h2>Book Your Private Transfer</h2>
        <p>Discover France with comfortable private transportation.</p>
      </div>

      <div className="trip-tabs">
        <button
          type="button"
          className={tripType === "one-way" ? "active" : ""}
          onClick={() => {
            setTripType("one-way");
            resetQuote();
          }}
        >
          One Way
        </button>

        <button
          type="button"
          className={tripType === "return" ? "active" : ""}
          onClick={() => {
            setTripType("return");
            resetQuote();
          }}
        >
          Return Trip
        </button>
      </div>

      <form className="booking-form" onSubmit={handleSubmit}>
        <label>
          Transfer Service
          <select
            value={serviceType}
            onChange={(e) => {
              setServiceType(e.target.value as ServiceType);
              resetQuote();
            }}
          >
            {services.map((service) => (
              <option key={service.value} value={service.value}>
                {service.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Pickup Location
          <input
            required
            value={pickup}
            placeholder="Paris CDG Airport"
            onChange={(e) => {
              setPickup(e.target.value);
              resetQuote();
            }}
          />
        </label>

        <label>
          Drop-off Location
          <input
            required
            value={destination}
            placeholder="Eiffel Tower, Paris"
            onChange={(e) => {
              setDestination(e.target.value);
              resetQuote();
            }}
          />
        </label>

        <label>
          Pickup Date
          <input
            required
            type="date"
            min={todayParis || undefined}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              resetQuote();
            }}
          />
        </label>

        <label>
          Pickup Time (France)
          <input
            required
            type="time"
            value={time}
            onChange={(e) => {
              setTime(e.target.value);
              resetQuote();
            }}
          />
        </label>

        {tripType === "return" && (
          <label>
            Return Date
            <input
              required
              type="date"
              min={date || todayParis || undefined}
              value={returnDate}
              onChange={(e) => {
                setReturnDate(e.target.value);
                resetQuote();
              }}
            />
          </label>
        )}

        <label>
          Passengers
          <select
            value={passengers}
            onChange={(e) => {
              setPassengers(e.target.value);
              resetQuote();
            }}
          >
            {Array.from({ length: 8 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} Passenger{n > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </label>

        <label>
          Luggage Pieces
          <select
            value={luggage}
            onChange={(e) => {
              setLuggage(e.target.value);
              resetQuote();
            }}
          >
            {Array.from({ length: 9 }, (_, i) => i).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "Bag" : "Bags"}
              </option>
            ))}
          </select>
        </label>

        <button
          type="submit"
          className="search-button"
          disabled={loading}
        >
          {loading ? "Calculating Your Fare..." : "Get Transfer Quote"}
        </button>
      </form>

      {tripType === "return" && (
        <p className="quote-note">
          Return trip pricing is coming soon. The quote below covers
          the outbound journey only.
        </p>
      )}

      {error && (
        <div className="quote-error" role="alert">
          {error}
        </div>
      )}

      {quote && (
        <div className="live-quote" role="status">
          <p className="eyebrow">YOUR TRANSFER ESTIMATE</p>
          <h3>Your Journey Quote</h3>

          <div className="quote-route">
            <strong>{quote.pickupAddress}</strong>
            <span>↓</span>
            <strong>{quote.dropoffAddress}</strong>
          </div>

          <div className="quote-stats">
            <div>
              <small>Distance</small>
              <strong>{Number(quote.distanceKm).toFixed(1)} km</strong>
            </div>
            <div>
              <small>Travel Time</small>
              <strong>{Math.round(Number(quote.durationMinutes))} min</strong>
            </div>
          </div>

          <div className="quote-price">
            <span>Estimated Fare</span>
            <strong>
              {new Intl.NumberFormat("en-IE", {
                style: "currency",
                currency: quote.currency,
              }).format(Number(quote.totalAmount))}
            </strong>
          </div>

          <p className="quote-note">
            Valid until{" "}
            {new Date(quote.expiresAt).toLocaleTimeString("en-GB", {
              timeZone: "Europe/Paris",
              hour: "2-digit",
              minute: "2-digit",
              timeZoneName: "short",
            })}
          </p>

          <p className="quote-note">
            {tripType === "return"
              ? "Outbound fare only. Return journey is not included."
              : "Quote calculated using the selected service and route."}
            {" "}Passenger and luggage capacity still require confirmation.
          </p>

          <p className="quote-note">
            Booking confirmation and online payment will be added
            after the next integration stage.
          </p>
        </div>
      )}
    </div>
  );
}
