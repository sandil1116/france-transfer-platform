
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import BookingCheckout from "./BookingCheckout";

type ServiceType =
  | "AIRPORT_TRANSFER"
  | "HOTEL_TRANSFER"
  | "PRIVATE_CHAUFFEUR"
  | "SIGHTSEEING"
  | "PILOT_TRANSFER";

type TripType = "one-way" | "return";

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

// Convert local France time to UTC.
// Handles France's winter and summer time offsets.
function franceDateTimeToISO(date: string, time: string) {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);

  if (
    ![year, month, day, hour, minute].every(Number.isFinite) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  const wallTime = Date.UTC(
    year,
    month - 1,
    day,
    hour,
    minute
  );

  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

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
  // Service selection
  const [serviceType, setServiceType] =
    useState<ServiceType>("AIRPORT_TRANSFER");

  // Journey details
  const [tripType, setTripType] =
    useState<TripType>("one-way");

  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [returnDate, setReturnDate] = useState("");

  // Passenger details
  const [passengers, setPassengers] = useState("2");
  const [luggage, setLuggage] = useState("2");

  // Quote states
  const [todayParis, setTodayParis] = useState("");
  const [quote, setQuote] = useState<Quote | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const requestRef = useRef<AbortController | null>(null);

  // Get today's date in France.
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

    setTodayParis(
      `${parts.year}-${parts.month}-${parts.day}`
    );

    return () => {
      requestRef.current?.abort();
    };
  }, []);

  // Clear previous quotation when journey details change.
  function resetQuote() {
    requestRef.current?.abort();
    requestRef.current = null;

    setQuote(null);
    setError("");
    setLoading(false);
  }

  // Request a real quotation from the NestJS backend.
  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    resetQuote();

    if (
      pickup.trim().toLowerCase() ===
      destination.trim().toLowerCase()
    ) {
      setError(
        "Pickup and destination must be different."
      );
      return;
    }

    if (
      tripType === "return" &&
      (!returnDate || returnDate < date)
    ) {
      setError(
        "Return date cannot be before the pickup date."
      );
      return;
    }

    const pickupDateTime = franceDateTimeToISO(
      date,
      time
    );

    if (!pickupDateTime) {
      setError(
        "Invalid pickup date or time in France. Please choose another time."
      );
      return;
    }

    if (
      new Date(pickupDateTime).getTime() <= Date.now()
    ) {
      setError(
        "Please select a future pickup date and time in France."
      );
      return;
    }

    const controller = new AbortController();
    requestRef.current = controller;

    setLoading(true);

    try {
      const response = await fetch("/api/route-quote", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        signal: controller.signal,
        body: JSON.stringify({
          serviceType,
          pickupAddress: pickup.trim(),
          dropoffAddress: destination.trim(),
          pickupDateTime,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = Array.isArray(data?.message)
          ? data.message.join(", ")
          : data?.message;

        throw new Error(
          typeof message === "string"
            ? message
            : "Unable to calculate the transfer price."
        );
      }

      if (
        !data ||
        typeof data.quoteId !== "string" ||
        data.totalAmount == null ||
        !data.currency ||
        !data.expiresAt
      ) {
        throw new Error(
          "The server returned an incomplete quotation."
        );
      }

      if (requestRef.current === controller) {
        setQuote(data as Quote);
      }
    } catch (err) {
      if (controller.signal.aborted) {
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setLoading(false);
      }
    }
  }

  return (
    <div className="booking-card">
      {/* HEADING */}
      <div className="section-heading">
        <p className="eyebrow">
          PLAN YOUR JOURNEY
        </p>

        <h2>Book Your Private Transfer</h2>

        <p>
          Discover France with comfortable private
          transportation.
        </p>
      </div>

      {/* TRIP TYPE */}
      <div className="trip-tabs">
        <button
          type="button"
          className={
            tripType === "one-way" ? "active" : ""
          }
          onClick={() => {
            setTripType("one-way");
            resetQuote();
          }}
        >
          One Way
        </button>

        <button
          type="button"
          className={
            tripType === "return" ? "active" : ""
          }
          onClick={() => {
            setTripType("return");
            resetQuote();
          }}
        >
          Return Trip
        </button>
      </div>

      {/* BOOKING FORM */}
      <form
        className="booking-form"
        onSubmit={handleSubmit}
      >
        {/* SERVICE TYPE */}
        <label>
          Transfer Service

          <select
            value={serviceType}
            onChange={(e) => {
              setServiceType(
                e.target.value as ServiceType
              );
              resetQuote();
            }}
          >
            {services.map((service) => (
              <option
                key={service.value}
                value={service.value}
              >
                {service.label}
              </option>
            ))}
          </select>
        </label>

        {/* PICKUP */}
        <label>
          Pickup Location

          <input
            type="text"
            required
            value={pickup}
            placeholder="Paris CDG Airport, France"
            onChange={(e) => {
              setPickup(e.target.value);
              resetQuote();
            }}
          />
        </label>

        {/* DESTINATION */}
        <label>
          Drop-off Location

          <input
            type="text"
            required
            value={destination}
            placeholder="Disneyland Paris, France"
            onChange={(e) => {
              setDestination(e.target.value);
              resetQuote();
            }}
          />
        </label>

        {/* PICKUP DATE */}
        <label>
          Pickup Date

          <input
            type="date"
            required
            min={todayParis || undefined}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              resetQuote();
            }}
          />
        </label>

        {/* PICKUP TIME */}
        <label>
          Pickup Time (France)

          <input
            type="time"
            required
            value={time}
            onChange={(e) => {
              setTime(e.target.value);
              resetQuote();
            }}
          />
        </label>

        {/* RETURN DATE */}
        {tripType === "return" && (
          <label>
            Return Date

            <input
              type="date"
              required
              min={date || todayParis || undefined}
              value={returnDate}
              onChange={(e) => {
                setReturnDate(e.target.value);
                resetQuote();
              }}
            />
          </label>
        )}

        {/* PASSENGERS */}
        <label>
          Passengers

          <select
            value={passengers}
            onChange={(e) => {
              setPassengers(e.target.value);
              resetQuote();
            }}
          >
            {Array.from(
              { length: 8 },
              (_, i) => i + 1
            ).map((n) => (
              <option key={n} value={n}>
                {n} Passenger{n > 1 ? "s" : ""}
              </option>
            ))}
          </select>
        </label>

        {/* LUGGAGE */}
        <label>
          Luggage Pieces

          <select
            value={luggage}
            onChange={(e) => {
              setLuggage(e.target.value);
              resetQuote();
            }}
          >
            {Array.from(
              { length: 9 },
              (_, i) => i
            ).map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "Bag" : "Bags"}
              </option>
            ))}
          </select>
        </label>

        {/* GET QUOTE BUTTON */}
        <button
          className="search-button"
          type="submit"
          disabled={loading}
        >
          {loading
            ? "Calculating Your Fare..."
            : "Get Transfer Quote"}
        </button>
      </form>

      {/* RETURN TRIP NOTICE */}
      {tripType === "return" && (
        <p className="quote-note">
          Return-trip pricing is coming soon.
          The current quote covers the outbound
          journey only.
        </p>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div
          className="quote-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {/* LIVE QUOTATION */}
      {quote && (
        <div className="live-quote">
          <p className="eyebrow">
            YOUR TRANSFER ESTIMATE
          </p>

          <h3>Your Journey Quote</h3>

          {/* ROUTE */}
          <div className="quote-route">
            <strong>
              {quote.pickupAddress}
            </strong>

            <span aria-hidden="true">
              &darr;
            </span>

            <strong>
              {quote.dropoffAddress}
            </strong>
          </div>

          {/* DISTANCE AND DURATION */}
          <div className="quote-stats">
            <div>
              <small>Driving Distance</small>

              <strong>
                {Number(
                  quote.distanceKm
                ).toFixed(1)}{" "}
                km
              </strong>
            </div>

            <div>
              <small>Estimated Travel Time</small>

              <strong>
                {Math.round(
                  Number(quote.durationMinutes)
                )}{" "}
                min
              </strong>
            </div>
          </div>

          {/* PRICE */}
          <div className="quote-price">
            <span>
              Estimated Transfer Fare
            </span>

            <strong>
              {new Intl.NumberFormat("en-IE", {
                style: "currency",
                currency: quote.currency,
              }).format(
                Number(quote.totalAmount)
              )}
            </strong>
          </div>

          {/* QUOTE EXPIRATION */}
          <p className="quote-note">
            Quote valid until{" "}
            {new Date(
              quote.expiresAt
            ).toLocaleTimeString("en-GB", {
              timeZone: "Europe/Paris",
              hour: "2-digit",
              minute: "2-digit",
              timeZoneName: "short",
            })}
          </p>

          {/* PRICING NOTICE */}
          <p className="quote-note">
            {tripType === "return"
              ? "This quotation covers your outbound journey only."
              : "Price calculated using your selected service and route."}
            {" "}
            Vehicle capacity and luggage
            requirements must still be confirmed.
          </p>

          {/* NEW CUSTOMER BOOKING CHECKOUT */}
          <BookingCheckout
            key={quote.quoteId}
            quote={quote}
            passengerCount={Number(passengers)}
            luggageCount={Number(luggage)}
            tripType={tripType}
          />
        </div>
      )}
    </div>
  );
}
