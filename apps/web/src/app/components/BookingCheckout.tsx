
"use client";

import { useState, type FormEvent } from "react";

type BookingQuote = {
  quoteId: string;
  expiresAt: string;
  totalAmount: number | string;
  currency: string;
};

type Props = {
  quote: BookingQuote;
  passengerCount: number;
  luggageCount: number;
  tripType: string;
};

type BookingResult = {
  id?: string;
  reference?: string;
  bookingReference?: string;
  status?: string;
  booking?: {
    id?: string;
    reference?: string;
    bookingReference?: string;
    status?: string;
  };
};

function getErrorMessage(
  data: unknown,
  fallback: string
): string {
  if (!data || typeof data !== "object") {
    return fallback;
  }

  const result = data as {
    message?: string | string[];
  };

  if (typeof result.message === "string") {
    return result.message;
  }

  if (Array.isArray(result.message)) {
    return result.message.join(", ");
  }

  return fallback;
}

export default function BookingCheckout({
  quote,
  passengerCount,
  luggageCount,
  tripType,
}: Props) {
  // Checkout interface state
  const [reviewOpen, setReviewOpen] = useState(false);
  const [requiresLogin, setRequiresLogin] = useState(false);

  // Customer journey details
  const [flightNumber, setFlightNumber] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");

  // Customer authentication
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Processing and response states
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [booking, setBooking] =
    useState<BookingResult | null>(null);

  function quoteExpired(): boolean {
    const expiry = Date.parse(quote.expiresAt);

    return (
      !Number.isFinite(expiry) ||
      expiry <= Date.now()
    );
  }

  // Create a booking using the existing NestJS backend
  async function createBooking() {
    if (quoteExpired()) {
      throw new Error(
        "Your quotation has expired. Please calculate a new quote."
      );
    }

    const response = await fetch("/api/bookings", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        quoteId: quote.quoteId,
        passengerCount,
        luggageCount,
        flightNumber: flightNumber.trim() || undefined,
        specialRequests:
          specialRequests.trim() || undefined,
      }),
    });

    const data: unknown = await response
      .json()
      .catch(() => null);

    if (response.status === 401) {
      setRequiresLogin(true);
      setError(
        "Please sign in to create your reservation."
      );
      return;
    }

    if (!response.ok) {
      throw new Error(
        getErrorMessage(
          data,
          "Unable to create your reservation."
        )
      );
    }

    if (!data || typeof data !== "object") {
      throw new Error(
        "The server returned an invalid booking response."
      );
    }

    setRequiresLogin(false);
    setError("");
    setBooking(data as BookingResult);
  }

  // Handle reservation submission
  async function handleBooking() {
    setBusy(true);
    setError("");

    try {
      await createBooking();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating your booking."
      );
    } finally {
      setBusy(false);
    }
  }

  // Sign in using Better Auth
  async function handleLogin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setBusy(true);
    setError("");

    try {
      const response = await fetch(
        "/api/customer-session/sign-in",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
            password,
          }),
        }
      );

      const data: unknown = await response
        .json()
        .catch(() => null);

      if (!response.ok) {
        throw new Error(
          getErrorMessage(
            data,
            "Unable to sign in."
          )
        );
      }

      setRequiresLogin(false);
      setPassword("");

      // Attempt booking after successful login
      await createBooking();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  // Return trips are not yet fully implemented.
  if (tripType === "return") {
    return (
      <div className="checkout-panel">
        <p className="quote-note">
          Online return-trip booking is not available yet.
          The displayed quote covers only the outbound journey.
          Please select One Way to continue with an
          online reservation.
        </p>
      </div>
    );
  }

  // Successful booking screen
  if (booking) {
    const details = booking.booking ?? booking;

    const reference =
      details.bookingReference ??
      details.reference ??
      details.id;

    return (
      <div
        className="checkout-panel"
        role="status"
      >
        <h3>Reservation Created</h3>

        <p>
          Your reservation has been saved successfully.
        </p>

        {reference && (
          <p>
            <strong>Booking Reference:</strong>{" "}
            {reference}
          </p>
        )}

        {details.status && (
          <p>
            <strong>Status:</strong>{" "}
            {details.status}
          </p>
        )}

        <p className="checkout-note">
          Payment and final transfer confirmation
          depend on the current reservation status.
        </p>
      </div>
    );
  }

  // Booking interface
  return (
    <div className="checkout-panel">
      {!reviewOpen ? (
        <>
          <h3>Ready to Reserve?</h3>

          <p className="checkout-note">
            Review your journey details before
            creating a reservation.
          </p>

          <button
            type="button"
            className="checkout-button"
            onClick={() =>
              setReviewOpen(true)
            }
          >
            Continue to Booking
          </button>
        </>
      ) : (
        <>
          <h3>Review Your Reservation</h3>

          <div className="checkout-summary">
            <p>
              <strong>Passengers:</strong>{" "}
              {passengerCount}
            </p>

            <p>
              <strong>Luggage:</strong>{" "}
              {luggageCount}
            </p>

            <p>
              <strong>Estimated Fare:</strong>{" "}
              {new Intl.NumberFormat("en-IE", {
                style: "currency",
                currency: quote.currency,
              }).format(
                Number(quote.totalAmount)
              )}
            </p>
          </div>

          <label className="checkout-label">
            Flight Number (Optional)

            <input
              type="text"
              value={flightNumber}
              maxLength={60}
              placeholder="Example: AF1234"
              onChange={(event) =>
                setFlightNumber(event.target.value)
              }
            />
          </label>

          <label className="checkout-label">
            Special Requests (Optional)

            <textarea
              value={specialRequests}
              maxLength={1000}
              rows={3}
              placeholder="Child seat, accessibility requirements, etc."
              onChange={(event) =>
                setSpecialRequests(event.target.value)
              }
            />
          </label>

          <button
            type="button"
            className="checkout-button"
            disabled={busy}
            onClick={handleBooking}
          >
            {busy
              ? "Processing..."
              : "Create Reservation"}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setReviewOpen(false);
              setError("");
            }}
          >
            Back to Quote
          </button>

          {/* Customer login when session is missing */}
          {requiresLogin && (
            <form
              className="checkout-login"
              onSubmit={handleLogin}
            >
              <h3>Customer Sign In</h3>

              <p>
                Please sign in with your
                existing customer account.
              </p>

              <label className="checkout-label">
                Email

                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                />
              </label>

              <label className="checkout-label">
                Password

                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                />
              </label>

              <button
                type="submit"
                className="checkout-button"
                disabled={busy}
              >
                {busy
                  ? "Signing In..."
                  : "Sign In and Continue"}
              </button>
            </form>
          )}

          {error && (
            <p
              className="checkout-error"
              role="alert"
            >
              {error}
            </p>
          )}
        </>
      )}
    </div>
  );
}
