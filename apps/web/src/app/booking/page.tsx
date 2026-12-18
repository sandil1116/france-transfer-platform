
"use client";

import {
  Suspense,
  useEffect,
  useState,
  type FormEvent,
} from "react";

import { useSearchParams } from "next/navigation";
import Navbar from "../components/Navbar";

import {
  type LocationId,
  type TripType,
  locations,
  pickupOrder,
  dropoffOrder,
  isLocation,
  isAirport,
  locationLabel,
  locationShort,
  getTransferFare,
  formatEUR,
  todayInParis,
} from "../lib/transferPricing";

// ==========================================
// TYPES
// ==========================================

type Journey = {
  date: string;
  time: string;
  transportNumber: string;
  transportFrom: string;
  pickupDetails: string;
  dropoffDetails: string;
};

type ReturnJourney = Journey & {
  flightDepartureDate: string;
  flightDepartureTime: string;
};

const EMPTY_JOURNEY: Journey = {
  date: "",
  time: "",
  transportNumber: "",
  transportFrom: "",
  pickupDetails: "",
  dropoffDetails: "",
};

const EMPTY_RETURN: ReturnJourney = {
  ...EMPTY_JOURNEY,
  flightDepartureDate: "",
  flightDepartureTime: "",
};

function parseCount(
  value: string | null,
  fallback: number
): number {
  if (value === null) return fallback;
  if (!/^\d+$/.test(value)) return -1;
  return Number(value);
}

function locationName(id: LocationId): string {
  return locations.find(
    (location) => location.id === id
  )?.label ?? id;
}

function parisCurrentTime(): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value])
  );

  return `${parts.hour}:${parts.minute}`;
}

// ==========================================
// MAIN RESERVATION COMPONENT
// ==========================================

function ReservationContent() {
  const params = useSearchParams();

  // Read the booking originally selected on homepage.
  const rawPickup = params.get("pickup") ?? "";
  const rawDropoff = params.get("dropoff") ?? "";
  const rawTripType = params.get("tripType") ?? "";

  const originalPickup = isLocation(rawPickup)
    ? rawPickup
    : null;

  const originalDropoff = isLocation(rawDropoff)
    ? rawDropoff
    : null;

  const originalTripType: TripType | null =
    rawTripType === "oneWay" ||
    rawTripType === "bothWays"
      ? rawTripType
      : null;

  const originalAdults = parseCount(
    params.get("adults"),
    1
  );

  const originalChildren = parseCount(
    params.get("children"),
    0
  );

  const originalInfants = parseCount(
    params.get("infants"),
    0
  );

  const originalTotal =
    originalAdults +
    originalChildren +
    originalInfants;

  const initialSelectionValid =
    originalPickup !== null &&
    originalDropoff !== null &&
    originalTripType !== null &&
    originalPickup !== originalDropoff &&
    originalAdults >= 1 &&
    originalChildren >= 0 &&
    originalInfants >= 0 &&
    originalTotal <= 24;

  // Editable selection.
  const [pickup, setPickup] = useState<LocationId>(
    originalPickup ?? "CDG"
  );

  const [dropoff, setDropoff] = useState<LocationId>(
    originalDropoff ?? "DISNEY"
  );

  const [tripType, setTripType] = useState<TripType>(
    originalTripType ?? "oneWay"
  );

  const [adults, setAdults] = useState(
    originalAdults >= 1 ? originalAdults : 1
  );

  const [children, setChildren] = useState(
    originalChildren >= 0 ? originalChildren : 0
  );

  const [infants, setInfants] = useState(
    originalInfants >= 0 ? originalInfants : 0
  );

  const [editSummary, setEditSummary] = useState(false);
  const [routeChanged, setRouteChanged] = useState(false);

  // Recalculate whenever the customer edits anything.
  const totalPassengers = adults + children + infants;

  const validPassengers =
    totalPassengers >= 1 && totalPassengers <= 24;

  const validRoute = pickup !== dropoff;

  const fare =
    validPassengers && validRoute
      ? getTransferFare(
          pickup,
          dropoff,
          totalPassengers,
          tripType
        )
      : null;

  // ==========================================
  // CONTACT DETAILS
  // ==========================================

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [comments, setComments] = useState("");

  // ==========================================
  // JOURNEY DETAILS
  // ==========================================

  const [outbound, setOutbound] =
    useState<Journey>({ ...EMPTY_JOURNEY });

  const [returnJourney, setReturnJourney] =
    useState<ReturnJourney>({ ...EMPTY_RETURN });

  const [today, setToday] = useState("");

  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    setToday(todayInParis());
  }, []);

  // ==========================================
  // CHANGE ROUTE INSIDE BOOKING SUMMARY
  // ==========================================

  function changeLocation(
    field: "pickup" | "dropoff",
    value: LocationId
  ) {
    if (field === "pickup") {
      if (pickup === value) return;
      setPickup(value);
    } else {
      if (dropoff === value) return;
      setDropoff(value);
    }

    // Clear location-specific fields so old
    // airport/hotel details cannot accidentally
    // be submitted for the new route.
    setOutbound((previous) => ({
      ...previous,
      transportNumber: "",
      transportFrom: "",
      pickupDetails: "",
      dropoffDetails: "",
    }));

    setReturnJourney((previous) => ({
      ...previous,
      transportNumber: "",
      transportFrom: "",
      pickupDetails: "",
      dropoffDetails: "",
    }));

    setRouteChanged(true);
    setError("");
  }

  function changeTripType(value: TripType) {
    setTripType(value);
    setError("");
  }

  function changePassenger(
    field: "adults" | "children" | "infants",
    value: number
  ) {
    if (field === "adults") setAdults(value);
    if (field === "children") setChildren(value);
    if (field === "infants") setInfants(value);

    setError("");
  }

  function updateOutbound(
    field: keyof Journey,
    value: string
  ) {
    setOutbound((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateReturn(
    field: keyof ReturnJourney,
    value: string
  ) {
    setReturnJourney((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // ==========================================
  // SUBMIT BOOKING REQUEST
  // ==========================================

  async function submitBooking(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");

    if (!validPassengers) {
      setError(
        "Please select between 1 and 24 passengers."
      );
      return;
    }

    if (!validRoute || fare === null) {
      setError(
        "Please choose a route with an available transfer fare."
      );
      return;
    }

    const parisToday = todayInParis();

    if (
      !outbound.date ||
      !outbound.time ||
      outbound.date < parisToday ||
      (
        outbound.date === parisToday &&
        outbound.time <= parisCurrentTime()
      )
    ) {
      setError(
        "Please enter a future outbound date and time in France."
      );
      return;
    }

    if (
      tripType === "bothWays" &&
      (
        !returnJourney.date ||
        !returnJourney.time ||
        returnJourney.date < outbound.date ||
        (
          returnJourney.date === outbound.date &&
          returnJourney.time <= outbound.time
        )
      )
    ) {
      setError(
        "The return pickup must be after the outbound pickup."
      );
      return;
    }

    if (
      tripType === "bothWays" &&
      (
        (
          returnJourney.flightDepartureDate &&
          returnJourney.flightDepartureDate <
            returnJourney.date
        ) ||
        (
          returnJourney.flightDepartureTime &&
          !returnJourney.flightDepartureDate
        )
      )
    ) {
      setError(
        "Please check the departure flight or train date."
      );
      return;
    }

    setSubmitting(true);

    try {
      // Do not send the browser's fare as an
      // authoritative price. The server must
      // calculate the official fare itself.
      const response = await fetch(
        "/api/reservation-requests",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            pickup,
            dropoff,
            tripType,
            adults,
            children,
            infants,
            contact: {
              fullName: name.trim(),
              email: email.trim(),
              phone: phone.trim(),
              comments: comments.trim(),
            },
            outbound,
            returnJourney:
              tripType === "bothWays"
                ? returnJourney
                : null,
            website,
          }),
        }
      );

      const result = await response
        .json()
        .catch(() => ({}));

      if (
        !response.ok ||
        result.status !== "REQUEST_RECEIVED" ||
        typeof result.reference !== "string"
      ) {
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "The reservation request could not be submitted."
        );
      }

      setReference(result.reference);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to send your reservation request."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // ==========================================
  // INVALID INITIAL LINK
  // ==========================================

  if (!initialSelectionValid) {
    return (
      <div className="reservation-invalid">
        <h1>Choose Your Transfer First</h1>

        <p>
          Please choose your route and passengers
          on the homepage before continuing.
        </p>

        <a href="/#booking" className="vs-book-now">
          Check Transfer Prices →
        </a>
      </div>
    );
  }

  // ==========================================
  // REQUEST SUCCESS
  // ==========================================

  if (reference) {
    return (
      <div className="reservation-success">
        <div className="reservation-success-icon">
          ✓
        </div>

        <h1>Reservation Request Received</h1>

        <p>
          Thank you, {name}. Your request has been
          submitted for review.
        </p>

        <p>Your request reference:</p>

        <strong className="reservation-reference">
          {reference}
        </strong>

        <p>
          Your ride is not yet confirmed.
          VsTransfer will contact you after
          reviewing your request.
        </p>

        <a href="/" className="vs-book-now">
          Return to Homepage →
        </a>
      </div>
    );
  }

  // ==========================================
  // RESERVATION PAGE
  // ==========================================

  return (
    <section className="reservation-page">
      <div className="reservation-container">

        {/* PAGE HEADING */}
        <div className="reservation-intro">
          <p className="eyebrow">
            COMPLETE YOUR JOURNEY
          </p>

          <h1>Complete Your Reservation</h1>

          <p>
            Please provide your travel details.
            You can edit your journey and passenger
            numbers in the booking summary.
          </p>
        </div>

        <div className="reservation-layout">

          {/* ==================================
              LEFT - CUSTOMER DETAILS
          ================================== */}

          <div className="reservation-main">
            <form onSubmit={submitBooking}>

              {/* PERSONAL DETAILS */}
              <section className="reservation-form-card">
                <div className="reservation-card-heading">
                  <span className="reservation-step">
                    01
                  </span>

                  <div>
                    <h2>Personal Details</h2>

                    <p>
                      Information we need to contact you.
                    </p>
                  </div>
                </div>

                <div className="reservation-fields">
                  <label>
                    Full Name *
                    <input
                      type="text"
                      autoComplete="name"
                      maxLength={100}
                      required
                      placeholder="Your full name"
                      value={name}
                      onChange={(event) =>
                        setName(event.target.value)
                      }
                    />
                  </label>

                  <div className="reservation-field-row">
                    <label>
                      Mobile / WhatsApp Number *
                      <input
                        type="tel"
                        autoComplete="tel"
                        maxLength={35}
                        required
                        placeholder="+33 ..."
                        value={phone}
                        onChange={(event) =>
                          setPhone(event.target.value)
                        }
                      />
                    </label>

                    <label>
                      Email Address *
                      <input
                        type="email"
                        autoComplete="email"
                        maxLength={254}
                        required
                        placeholder="you@example.com"
                        value={email}
                        onChange={(event) =>
                          setEmail(event.target.value)
                        }
                      />
                    </label>
                  </div>

                  <label>
                    Comments / Special Requests
                    <textarea
                      rows={3}
                      maxLength={2000}
                      placeholder="Any special requests?"
                      value={comments}
                      onChange={(event) =>
                        setComments(event.target.value)
                      }
                    />
                  </label>
                </div>
              </section>

              {/* OUTBOUND DETAILS */}
              <section className="reservation-form-card">
                <div className="reservation-card-heading">
                  <span className="reservation-step">
                    02
                  </span>

                  <div>
                    <h2>Arrival / Outbound Details</h2>

                    <p>
                      {locationLabel(pickup)}
                      {" → "}
                      {locationLabel(dropoff)}
                    </p>
                  </div>
                </div>

                {routeChanged && (
                  <div
                    className="reservation-route-notice"
                    role="status"
                  >
                    Your route has changed. Please
                    review the flight/train and
                    address details below.
                  </div>
                )}

                <div className="reservation-fields">
                  <div className="reservation-field-row">
                    <label>
                      {isAirport(pickup)
                        ? "Flight / Train Arrival Date *"
                        : "Pickup Date *"}

                      <input
                        type="date"
                        required
                        min={today || undefined}
                        value={outbound.date}
                        onChange={(event) =>
                          updateOutbound(
                            "date",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      {isAirport(pickup)
                        ? "Flight / Train Arrival Time *"
                        : "Pickup Time *"}

                      <input
                        type="time"
                        required
                        value={outbound.time}
                        onChange={(event) =>
                          updateOutbound(
                            "time",
                            event.target.value
                          )
                        }
                      />
                    </label>
                  </div>

                  <div className="reservation-field-row">
                    <label>
                      Flight / Train Number
                      <input
                        type="text"
                        maxLength={50}
                        placeholder="e.g. AF1234"
                        value={outbound.transportNumber}
                        onChange={(event) =>
                          updateOutbound(
                            "transportNumber",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Flight / Train Coming From
                      <input
                        type="text"
                        maxLength={120}
                        placeholder="e.g. London"
                        value={outbound.transportFrom}
                        onChange={(event) =>
                          updateOutbound(
                            "transportFrom",
                            event.target.value
                          )
                        }
                      />
                    </label>
                  </div>

                  <label>
                    Pickup Location Details *
                    <input
                      type="text"
                      maxLength={250}
                      required
                      placeholder="Airport terminal, hotel or meeting point"
                      value={outbound.pickupDetails}
                      onChange={(event) =>
                        updateOutbound(
                          "pickupDetails",
                          event.target.value
                        )
                      }
                    />

                    <small>
                      Pickup area: {locationLabel(pickup)}
                    </small>
                  </label>

                  <label>
                    Destination Address *
                    <input
                      type="text"
                      maxLength={250}
                      required
                      placeholder="Hotel name or full destination address"
                      value={outbound.dropoffDetails}
                      onChange={(event) =>
                        updateOutbound(
                          "dropoffDetails",
                          event.target.value
                        )
                      }
                    />

                    <small>
                      Destination area:{" "}
                      {locationLabel(dropoff)}
                    </small>
                  </label>
                </div>
              </section>

              {/* RETURN DETAILS */}
              {tripType === "bothWays" && (
                <section className="reservation-form-card">
                  <div className="reservation-card-heading">
                    <span className="reservation-step">
                      03
                    </span>

                    <div>
                      <h2>Departure / Return Details</h2>

                      <p>
                        {locationLabel(dropoff)}
                        {" → "}
                        {locationLabel(pickup)}
                      </p>
                    </div>
                  </div>

                  <div className="reservation-fields">
                    <div className="reservation-field-row">
                      <label>
                        Return Pickup Date *
                        <input
                          type="date"
                          required
                          min={
                            outbound.date ||
                            today ||
                            undefined
                          }
                          value={returnJourney.date}
                          onChange={(event) =>
                            updateReturn(
                              "date",
                              event.target.value
                            )
                          }
                        />
                      </label>

                      <label>
                        Return Pickup Time *
                        <input
                          type="time"
                          required
                          value={returnJourney.time}
                          onChange={(event) =>
                            updateReturn(
                              "time",
                              event.target.value
                            )
                          }
                        />
                      </label>
                    </div>

                    <div className="reservation-field-row">
                      <label>
                        Departure Flight / Train Number
                        <input
                          type="text"
                          maxLength={50}
                          placeholder="e.g. AF5678"
                          value={returnJourney.transportNumber}
                          onChange={(event) =>
                            updateReturn(
                              "transportNumber",
                              event.target.value
                            )
                          }
                        />
                      </label>

                      <label>
                        Flight / Train Destination
                        <input
                          type="text"
                          maxLength={120}
                          placeholder="e.g. London"
                          value={returnJourney.transportFrom}
                          onChange={(event) =>
                            updateReturn(
                              "transportFrom",
                              event.target.value
                            )
                          }
                        />
                      </label>
                    </div>

                    <div className="reservation-field-row">
                      <label>
                        Flight / Train Departure Date
                        <input
                          type="date"
                          min={
                            returnJourney.date ||
                            outbound.date ||
                            today ||
                            undefined
                          }
                          value={
                            returnJourney.flightDepartureDate
                          }
                          onChange={(event) =>
                            updateReturn(
                              "flightDepartureDate",
                              event.target.value
                            )
                          }
                        />
                      </label>

                      <label>
                        Flight / Train Departure Time
                        <input
                          type="time"
                          value={
                            returnJourney.flightDepartureTime
                          }
                          onChange={(event) =>
                            updateReturn(
                              "flightDepartureTime",
                              event.target.value
                            )
                          }
                        />
                      </label>
                    </div>

                    <label>
                      Return Pickup Address *
                      <input
                        type="text"
                        required
                        maxLength={250}
                        placeholder="Hotel name or full pickup address"
                        value={returnJourney.pickupDetails}
                        onChange={(event) =>
                          updateReturn(
                            "pickupDetails",
                            event.target.value
                          )
                        }
                      />

                      <small>
                        Return pickup area:{" "}
                        {locationLabel(dropoff)}
                      </small>
                    </label>

                    <label>
                      Return Drop-off Details *
                      <input
                        type="text"
                        required
                        maxLength={250}
                        placeholder="Airport terminal or destination"
                        value={returnJourney.dropoffDetails}
                        onChange={(event) =>
                          updateReturn(
                            "dropoffDetails",
                            event.target.value
                          )
                        }
                      />

                      <small>
                        Return destination:{" "}
                        {locationLabel(pickup)}
                      </small>
                    </label>
                  </div>
                </section>
              )}

              {/* HONEYPOT */}
              <div
                className="reservation-honeypot"
                aria-hidden="true"
              >
                <label>
                  Website
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(event) =>
                      setWebsite(event.target.value)
                    }
                  />
                </label>
              </div>

              {/* SUBMIT */}
              <section className="reservation-submit-card">
                <p>
                  No online payment required.
                  VsTransfer will review your
                  reservation request.
                </p>

                {fare === null && (
                  <p
                    className="reservation-error"
                    role="alert"
                  >
                    {!validPassengers
                      ? "Please select between 1 and 24 passengers."
                      : !validRoute
                      ? "Pickup and destination must be different."
                      : "No published fare is available for this route. Please select another route or contact us."}
                  </p>
                )}

                {error && (
                  <p
                    className="reservation-error"
                    role="alert"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="reservation-submit-button"
                  disabled={submitting || fare === null}
                >
                  {submitting
                    ? "Submitting Request..."
                    : "Submit Reservation Request →"}
                </button>

                <small>
                  Your ride is not confirmed until
                  VsTransfer accepts the booking.
                </small>
              </section>
            </form>
          </div>

          {/* ==================================
              RIGHT - EDITABLE BOOKING SUMMARY
          ================================== */}

          <aside className="reservation-summary">
            <div className="reservation-summary-card">

              <div className="reservation-summary-top">
                <div>
                  <p className="eyebrow">
                    YOUR TRANSFER
                  </p>

                  <h2>Booking Summary</h2>
                </div>

                <button
                  type="button"
                  className="reservation-summary-edit-btn"
                  onClick={() =>
                    setEditSummary((previous) => !previous)
                  }
                  aria-expanded={editSummary}
                  aria-controls="reservation-summary-editor"
                >
                  {editSummary ? "Done" : "✎ Edit"}
                </button>
              </div>

              {/* NORMAL SUMMARY */}
              <div className="reservation-summary-route">
                <strong>{locationShort(pickup)}</strong>

                <span aria-hidden="true">↓</span>

                <strong>{locationShort(dropoff)}</strong>
              </div>

              {/* EDIT PANEL */}
              {editSummary && (
                <div
                  id="reservation-summary-editor"
                  className="reservation-summary-editor"
                >
                  <p className="reservation-editor-title">
                    Edit Your Journey
                  </p>

                  <label>
                    Pick-up From
                    <select
                      value={pickup}
                      onChange={(event) =>
                        changeLocation(
                          "pickup",
                          event.target.value as LocationId
                        )
                      }
                    >
                      {pickupOrder.map((id) => (
                        <option key={id} value={id}>
                          {locationName(id)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Destination
                    <select
                      value={dropoff}
                      onChange={(event) =>
                        changeLocation(
                          "dropoff",
                          event.target.value as LocationId
                        )
                      }
                    >
                      {dropoffOrder.map((id) => (
                        <option key={id} value={id}>
                          {locationName(id)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Journey Type
                    <select
                      value={tripType}
                      onChange={(event) =>
                        changeTripType(
                          event.target.value as TripType
                        )
                      }
                    >
                      <option value="oneWay">
                        One Way
                      </option>
                      <option value="bothWays">
                        Both Ways
                      </option>
                    </select>
                  </label>

                  <div className="reservation-editor-passengers">
                    <label>
                      Adults
                      <select
                        value={adults}
                        onChange={(event) =>
                          changePassenger(
                            "adults",
                            Number(event.target.value)
                          )
                        }
                      >
                        {Array.from(
                          { length: 24 },
                          (_, i) => i + 1
                        ).map((count) => (
                          <option
                            key={count}
                            value={count}
                          >
                            {count}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Children
                      <select
                        value={children}
                        onChange={(event) =>
                          changePassenger(
                            "children",
                            Number(event.target.value)
                          )
                        }
                      >
                        {Array.from(
                          { length: 25 },
                          (_, i) => i
                        ).map((count) => (
                          <option
                            key={count}
                            value={count}
                          >
                            {count}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label>
                      Infants
                      <select
                        value={infants}
                        onChange={(event) =>
                          changePassenger(
                            "infants",
                            Number(event.target.value)
                          )
                        }
                      >
                        {Array.from(
                          { length: 25 },
                          (_, i) => i
                        ).map((count) => (
                          <option
                            key={count}
                            value={count}
                          >
                            {count}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {!validRoute && (
                    <p
                      className="reservation-editor-warning"
                      role="alert"
                    >
                      Choose two different locations.
                    </p>
                  )}

                  <button
                    type="button"
                    className="reservation-editor-done"
                    onClick={() => setEditSummary(false)}
                  >
                    Done Editing
                  </button>
                </div>
              )}

              {/* UPDATED DETAILS */}
              <div className="reservation-summary-detail">
                <span>Journey Type</span>
                <strong>
                  {tripType === "oneWay"
                    ? "One Way"
                    : "Both Ways"}
                </strong>
              </div>


              <div className="reservation-summary-detail">
                <span>Adults / Children / Infants</span>
                <strong>
                  {adults} / {children} / {infants}
                </strong>
              </div>

              {/* LIVE PRICE */}
              <div
                className="reservation-summary-price"
                aria-live="polite"
              >
                <span>Total Transfer Fare</span>

                <strong>
                  {fare !== null
                    ? formatEUR(fare)
                    : "N/A"}
                </strong>
              </div>

              {fare === null && (
                <p className="reservation-editor-warning">
                  A fixed fare is not available
                  for this selection.
                </p>
              )}

              {infants > 0 && (
                <p className="reservation-free-seat">
                  ✓ Baby/booster seats are provided for free.
                </p>
              )}

              <p className="reservation-summary-note">
                {tripType === "bothWays"
                  ? "Total fare for both journeys."
                  : "Fare for one journey."}
                {" "}No online payment is required.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

// ==========================================
// PAGE
// ==========================================

export default function BookingPage() {
  return (
    <>
      <Navbar />

      <main>
        <Suspense
          fallback={
            <div className="reservation-invalid">
              Loading your reservation...
            </div>
          }
        >
          <ReservationContent />
        </Suspense>
      </main>

      <footer className="vs-footer">
        <div className="vs-footer-inner">
          <div className="vs-footer-column vs-footer-brand">
            <a className="brand" href="/">
              Vs<span>transfer</span>
            </a>

            <p>
              Comfortable private transfers
              across Paris and France.
            </p>
          </div>

          <nav
            className="vs-footer-column"
            aria-label="Footer navigation"
          >
            <h3>Quick Links</h3>
            <a href="/">Home</a>
            <a href="/#services">Services</a>
            <a href="/#destinations">Destinations</a>
            <a href="/#booking">Check Prices</a>
            <a href="/#contact">Contact Us</a>
          </nav>

          <div className="vs-footer-column">
            <h3>Contact Us</h3>

            <a href="mailto:vstransferparis@gmail.com">
              vstransferparis@gmail.com
            </a>

            <address>
              01 allée Charles IX
              <br />
              94150 Rungis
              <br />
              France
            </address>
          </div>
        </div>

        <div className="vs-footer-bottom">
          <p>
            © {new Date().getFullYear()} VsTransfer.
            All rights reserved.
          </p>
        </div>
      </footer>
    </>
  );
}
