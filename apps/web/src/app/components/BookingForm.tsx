
"use client";

import { useEffect, useState, type FormEvent } from "react";

type LocationId =
  | "CDG"
  | "ORLY"
  | "BEAUVAIS"
  | "DISNEYLAND"
  | "PARIS_CITY"
  | "LA_DEFENSE";

type TripType = "one-way" | "return";

type ServiceType =
  | "AIRPORT_TRANSFER"
  | "HOTEL_TRANSFER"
  | "PRIVATE_CHAUFFEUR"
  | "SIGHTSEEING"
  | "PILOT_TRANSFER";

const locations: { id: LocationId; label: string }[] = [
  { id: "CDG", label: "Charles de Gaulle Airport" },
  { id: "ORLY", label: "Orly Airport" },
  { id: "BEAUVAIS", label: "Beauvais Airport" },
  { id: "DISNEYLAND", label: "Disneyland" },
  {
    id: "PARIS_CITY",
    label: "Paris City (hotels & railway stations)",
  },
  { id: "LA_DEFENSE", label: "La Défense" },
];

const pickupOrder: LocationId[] = [
  "CDG",
  "ORLY",
  "BEAUVAIS",
  "DISNEYLAND",
  "PARIS_CITY",
  "LA_DEFENSE",
];

const dropoffOrder: LocationId[] = [
  "DISNEYLAND",
  "PARIS_CITY",
  "LA_DEFENSE",
  "CDG",
  "ORLY",
  "BEAUVAIS",
];

const services: { value: ServiceType; label: string }[] = [
  { value: "AIRPORT_TRANSFER", label: "Airport Transfer" },
  { value: "HOTEL_TRANSFER", label: "Hotel Transfer" },
  { value: "PRIVATE_CHAUFFEUR", label: "Private Chauffeur" },
  { value: "SIGHTSEEING", label: "Sightseeing Tour" },
  { value: "PILOT_TRANSFER", label: "Pilot Transfer" },
];

// Add the company's confirmed one-way prices here later.
// Prices are in EUR. Do not assume reverse journeys
// have the same fare unless the company confirms it.
const transferPrices: Partial<
  Record<LocationId, Partial<Record<LocationId, number>>>
> = {};

function getLocationLabel(id: LocationId) {
  return locations.find((location) => location.id === id)?.label ?? id;
}

function getParisDate() {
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
  const [serviceType, setServiceType] =
    useState<ServiceType>("AIRPORT_TRANSFER");

  const [tripType, setTripType] =
    useState<TripType>("one-way");

  const [pickup, setPickup] = useState<LocationId>("CDG");
  const [dropoff, setDropoff] = useState<LocationId>("DISNEYLAND");

  const [pickupDate, setPickupDate] = useState("");
  const [returnDate, setReturnDate] = useState("");

  const [passengers, setPassengers] = useState("2");
  const [luggage, setLuggage] = useState("2");

  const [todayParis, setTodayParis] = useState("");

  const [showSummary, setShowSummary] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setTodayParis(getParisDate());
  }, []);

  function resetSummary() {
    setShowSummary(false);
    setError("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setShowSummary(false);

    if (pickup === dropoff) {
      setError("Please select two different locations.");
      return;
    }

    if (todayParis && pickupDate < todayParis) {
      setError("Please select a valid future pickup date.");
      return;
    }

    if (
      tripType === "return" &&
      (!returnDate || returnDate < pickupDate)
    ) {
      setError("Return date must not be before pickup date.");
      return;
    }

    setShowSummary(true);
  }

  const outboundFare = transferPrices[pickup]?.[dropoff];

  const displayFare =
    tripType === "one-way" &&
    outboundFare !== undefined &&
    Number.isFinite(outboundFare)
      ? new Intl.NumberFormat("en-IE", {
          style: "currency",
          currency: "EUR",
        }).format(outboundFare)
      : null;

  return (
    <div className="booking-card">
      <div className="section-heading">
        <p className="eyebrow">PLAN YOUR JOURNEY</p>
        <h2>Book Your Private Transfer</h2>
        <p>
          Reliable and comfortable transportation across Paris,
          airports and Disneyland.
        </p>
      </div>

      <div className="trip-tabs">
        <button
          type="button"
          className={tripType === "one-way" ? "active" : ""}
          onClick={() => {
            setTripType("one-way");
            resetSummary();
          }}
        >
          One Way
        </button>

        <button
          type="button"
          className={tripType === "return" ? "active" : ""}
          onClick={() => {
            setTripType("return");
            resetSummary();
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
            onChange={(event) => {
              setServiceType(event.target.value as ServiceType);
              resetSummary();
            }}
          >
            {services.map((service) => (
              <option key={service.value} value={service.value}>
                {service.label}
              </option>
            ))}
          </select>
        </label>

        <div className="transfer-location-grid">
          <fieldset className="transfer-location-panel">
            <legend>1. Pick-up From</legend>

            {pickupOrder.map((id) => (
              <label className="transfer-radio" key={id}>
                <input
                  type="radio"
                  name="pickup-location"
                  value={id}
                  checked={pickup === id}
                  onChange={() => {
                    setPickup(id);
                    resetSummary();
                  }}
                />
                <span>{getLocationLabel(id)}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="transfer-location-panel">
            <legend>2. Drop To</legend>

            {dropoffOrder.map((id) => (
              <label className="transfer-radio" key={id}>
                <input
                  type="radio"
                  name="dropoff-location"
                  value={id}
                  checked={dropoff === id}
                  onChange={() => {
                    setDropoff(id);
                    resetSummary();
                  }}
                />
                <span>{getLocationLabel(id)}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <label>
          Pick-up Date
          <input
            type="date"
            required
            min={todayParis || undefined}
            value={pickupDate}
            onChange={(event) => {
              setPickupDate(event.target.value);
              resetSummary();
            }}
          />
        </label>

        {tripType === "return" && (
          <label>
            Return Date
            <input
              type="date"
              required
              min={pickupDate || todayParis || undefined}
              value={returnDate}
              onChange={(event) => {
                setReturnDate(event.target.value);
                resetSummary();
              }}
            />
          </label>
        )}

        <label>
          Passengers
          <select
            value={passengers}
            onChange={(event) => {
              setPassengers(event.target.value);
              resetSummary();
            }}
          >
            {Array.from({ length: 8 }, (_, i) => i + 1).map(
              (count) => (
                <option key={count} value={count}>
                  {count} Passenger{count > 1 ? "s" : ""}
                </option>
              )
            )}
          </select>
        </label>

        <label>
          Luggage Pieces
          <select
            value={luggage}
            onChange={(event) => {
              setLuggage(event.target.value);
              resetSummary();
            }}
          >
            {Array.from({ length: 9 }, (_, i) => i).map(
              (count) => (
                <option key={count} value={count}>
                  {count} {count === 1 ? "Bag" : "Bags"}
                </option>
              )
            )}
          </select>
        </label>

        <button type="submit" className="search-button">
          View Transfer Details
        </button>
      </form>

      {error && (
        <div className="quote-error" role="alert">
          {error}
        </div>
      )}

      {showSummary && (
        <div className="live-quote" role="status">
          <p className="eyebrow">YOUR SELECTED TRANSFER</p>
          <h3>Journey Summary</h3>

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
              <strong>{passengers}</strong>
            </div>
            <div>
              <small>Luggage</small>
              <strong>{luggage}</strong>
            </div>
            {tripType === "return" && (
              <div>
                <small>Return Date</small>
                <strong>{returnDate}</strong>
              </div>
            )}
          </div>

          <div className="quote-price">
            <span>Transfer Fare</span>
            <strong>{displayFare ?? "Contact us for fare"}</strong>
          </div>

          <p className="quote-note">
            {tripType === "return"
              ? "Return-trip pricing requires confirmation."
              : "Fixed fares will be displayed after the official price list is configured."}
          </p>

          <p className="quote-note">
            Online reservation and payment are not enabled
            in this demonstration.
          </p>
        </div>
      )}
    </div>
  );
}
