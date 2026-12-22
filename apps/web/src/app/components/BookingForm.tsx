
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import VehiclePreview from "./VehiclePreview";

import {
  type LocationId,
  type TripType,
  type TransferCatalog,
  fetchTransferCatalog,
  formatFare,
  getDropoffLocations,
  getPickupLocations,
  getPublishedFareCents,
  locationLabel,
  locationShort,
  useTransferCatalog,
} from "../lib/liveTransferCatalog";

type CheckedQuote = {
  fareCents: number | null;
  pickup: string;
  dropoff: string;
  tripType: TripType;
  passengers: number;
};

export default function BookingForm() {
  const {
    catalog,
    setCatalog,
    loading,
    error: catalogError,
  } = useTransferCatalog();

  const [tripType, setTripType] =
    useState<TripType>("oneWay");

  const [pickup, setPickup] =
    useState<LocationId>("CDG");

  const [dropoff, setDropoff] =
    useState<LocationId>("DISNEY");

  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);

  const [checking, setChecking] = useState(false);
  const [quote, setQuote] =
    useState<CheckedQuote | null>(null);

  const [error, setError] = useState("");

  const totalPassengers = adults + children + infants;

  const validPassengers =
    totalPassengers >= 1 &&
    totalPassengers <= 24;

  const pickupOptions = getPickupLocations(catalog);
  const dropoffOptions = getDropoffLocations(catalog);

  useEffect(() => {
    if (!catalog) return;

    if (
      !catalog.locations.some(
        (item) => item.code === pickup,
      )
    ) {
      setPickup(catalog.locations[0]?.code ?? "");
      setQuote(null);
    }

    if (
      !catalog.locations.some(
        (item) => item.code === dropoff,
      )
    ) {
      const alternative =
        catalog.locations.find(
          (item) => item.code !== pickup,
        );

      setDropoff(alternative?.code ?? "");
      setQuote(null);
    }
  }, [catalog, pickup, dropoff]);

  function resetFare() {
    setQuote(null);
    setError("");
  }

  async function checkPrice(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setQuote(null);

    if (pickup === dropoff) {
      setError(
        "Pickup and destination must be different.",
      );
      return;
    }

    if (!validPassengers) {
      setError(
        "Please select between 1 and 24 passengers.",
      );
      return;
    }

    setChecking(true);

    try {
      // Always fetch the current published prices
      // when the customer requests a quote.
      const latest: TransferCatalog =
        await fetchTransferCatalog();

      setCatalog(latest);

      const fareCents = getPublishedFareCents(
        latest,
        pickup,
        dropoff,
        totalPassengers,
        tripType,
      );

      setQuote({
        fareCents,
        pickup,
        dropoff,
        tripType,
        passengers: totalPassengers,
      });
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Unable to check the transfer fare.",
      );
    } finally {
      setChecking(false);
    }
  }

  const bookingParams = new URLSearchParams({
    pickup,
    dropoff,
    tripType,
    adults: String(adults),
    children: String(children),
    infants: String(infants),
  });

  const bookingUrl =
    `/booking?${bookingParams.toString()}`;

  return (
    <div className="booking-card">
      <div className="section-heading">
        <p className="eyebrow">
          PLAN YOUR JOURNEY
        </p>

        <h2>Book Your Private Transfer</h2>

        <p>
          Choose your route and check your
          transfer fare.
        </p>
      </div>

      <div className="trip-tabs">
        <button
          type="button"
          className={
            tripType === "oneWay" ? "active" : ""
          }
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
          className={
            tripType === "bothWays" ? "active" : ""
          }
          aria-pressed={tripType === "bothWays"}
          onClick={() => {
            setTripType("bothWays");
            resetFare();
          }}
        >
          Both Ways
        </button>
      </div>

      <form
        className="booking-form"
        onSubmit={(event) => void checkPrice(event)}
      >
        <label>
          Pick-up From
          <select
            value={pickup}
            disabled={loading || checking}
            onChange={(event) => {
              setPickup(event.target.value);
              resetFare();
            }}
          >
            {pickupOptions.map((item) => (
              <option
                key={item.code}
                value={item.code}
              >
                {locationLabel(catalog, item.code)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Drop To
          <select
            value={dropoff}
            disabled={loading || checking}
            onChange={(event) => {
              setDropoff(event.target.value);
              resetFare();
            }}
          >
            {dropoffOptions.map((item) => (
              <option
                key={item.code}
                value={item.code}
              >
                {locationLabel(catalog, item.code)}
              </option>
            ))}
          </select>
        </label>

        <div className="passenger-section">
          <p className="passenger-section-title">
            Passengers
          </p>

          <div className="passenger-selectors">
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
                  (_, index) => index + 1,
                ).map((count) => (
                  <option
                    key={count}
                    value={count}
                  >
                    {String(count).padStart(2, "0")}
                  </option>
                ))}
              </select>
            </label>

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
                  (_, index) => index,
                ).map((count) => (
                  <option
                    key={count}
                    value={count}
                  >
                    {String(count).padStart(2, "0")}
                  </option>
                ))}
              </select>
            </label>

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
                  (_, index) => index,
                ).map((count) => (
                  <option
                    key={count}
                    value={count}
                  >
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
            <p
              className="passenger-total-error"
              role="alert"
            >
              Maximum 24 passengers per booking.
            </p>
          )}

          {infants > 0 && (
            <p className="passenger-seat-message">
              Baby/booster seats are provided for free.
            </p>
          )}
        </div>

        <VehiclePreview passengers={totalPassengers} />

        <button
          type="submit"
          className="search-button"
          disabled={
            loading ||
            checking ||
            !catalog ||
            catalog.locations.length < 2
          }
        >
          {checking
            ? "Checking Current Price..."
            : loading
              ? "Loading Transfer Prices..."
              : "Check Transfer Price"}
        </button>
      </form>

      {(error || catalogError) && (
        <div
          className="quote-error"
          role="alert"
        >
          {error || catalogError}
        </div>
      )}

      {quote && (
        <div
          className="live-quote compact-fare"
          aria-live="polite"
        >
          {quote.fareCents !== null ? (
            <>
              <div className="compact-fare-header">
                <div className="compact-fare-info">
                  <p className="compact-fare-label">
                    YOUR TRANSFER PRICE
                  </p>

                  <p className="compact-fare-route">
                    {locationShort(
                      catalog,
                      quote.pickup,
                    )}
                    {" → "}
                    {locationShort(
                      catalog,
                      quote.dropoff,
                    )}
                  </p>
                </div>

                <strong className="compact-fare-amount">
                  {formatFare(quote.fareCents)}
                </strong>
              </div>

              <div className="compact-fare-meta">
                <span>
                  {quote.tripType === "oneWay"
                    ? "One Way"
                    : "Both Ways"}
                </span>

                <span aria-hidden="true">·</span>

                <span>
                  {quote.passengers}{" "}
                  {quote.passengers === 1
                    ? "Passenger"
                    : "Passengers"}
                </span>
              </div>

              {infants > 0 && (
                <p className="compact-fare-baby">
                  ✓ Baby/booster seats are
                  provided for free.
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
                No published fixed fare is
                available for this journey.
              </p>

              <a
                href="/#contact"
                className="vs-book-now"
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
