
"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useRouter } from "next/navigation";
import styles from "./admin.module.css";

type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED";

type StatusFilter =
  | "ALL"
  | ReservationStatus;

type Reservation = {
  id: string;
  reference: string;
  status: ReservationStatus;

  customerName: string;
  customerEmail: string;
  customerPhone: string;
  comments: string | null;

  pickupCode: string;
  dropoffCode: string;
  tripType: string;

  adults: number;
  children: number;
  infants: number;

  fareCents: number;
  currency: string;

  outboundJourney: unknown;
  returnJourney: unknown;

  createdAt: string;
  updatedAt: string;
};

type Journey = {
  date: string;
  time: string;
  transportNumber: string;
  transportFrom: string;
  pickupDetails: string;
  dropoffDetails: string;
  flightDepartureDate: string;
  flightDepartureTime: string;
};

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
};

const LOCATION_NAMES: Record<string, string> = {
  CDG: "Charles de Gaulle Airport",
  ORLY: "Orly Airport",
  BEAUVAIS: "Beauvais Airport",
  DISNEY: "Disneyland Paris",
  PARIS: "Paris City",
  LA_DEFENSE: "La Défense",
};

function locationName(code: string) {
  return LOCATION_NAMES[code] ?? code;
}

function money(
  cents: number,
  currency: string,
) {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency,
  }).format(cents / 100);
}

function dateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Paris",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function journeyData(value: unknown): Journey {
  const data =
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
      ? value as Record<string, unknown>
      : {};

  function get(key: string): string {
    return typeof data[key] === "string"
      ? data[key]
      : "";
  }

  return {
    date: get("date"),
    time: get("time"),
    transportNumber: get("transportNumber"),
    transportFrom: get("transportFrom"),
    pickupDetails: get("pickupDetails"),
    dropoffDetails: get("dropoffDetails"),
    flightDepartureDate: get("flightDepartureDate"),
    flightDepartureTime: get("flightDepartureTime"),
  };
}

function display(value: string) {
  return value || "Not provided";
}

function StatusBadge({
  status,
}: {
  status: ReservationStatus;
}) {
  const className =
    status === "PENDING"
      ? styles.pending
      : status === "CONFIRMED"
        ? styles.confirmed
        : styles.cancelled;

  return (
    <span
      className={`${styles.statusBadge} ${className}`}
    >
      {status}
    </span>
  );
}

function JourneyDetails({
  label,
  data,
  isReturn = false,
}: {
  label: string;
  data: unknown;
  isReturn?: boolean;
}) {
  const journey = journeyData(data);

  return (
    <div className={styles.journeyPanel}>
      <h4>{label}</h4>

      <dl className={styles.detailList}>
        <div>
          <dt>Pickup Date</dt>
          <dd>{display(journey.date)}</dd>
        </div>

        <div>
          <dt>Pickup / Arrival Time</dt>
          <dd>{display(journey.time)}</dd>
        </div>

        <div>
          <dt>Flight / Train Number</dt>
          <dd>{display(journey.transportNumber)}</dd>
        </div>

        <div>
          <dt>
            {isReturn
              ? "Departing To"
              : "Coming From"}
          </dt>
          <dd>{display(journey.transportFrom)}</dd>
        </div>

        <div>
          <dt>Pickup Details</dt>
          <dd>{display(journey.pickupDetails)}</dd>
        </div>

        <div>
          <dt>Drop-off Details</dt>
          <dd>{display(journey.dropoffDetails)}</dd>
        </div>

        {isReturn && (
          <>
            <div>
              <dt>Flight Departure Date</dt>
              <dd>
                {display(
                  journey.flightDepartureDate,
                )}
              </dd>
            </div>

            <div>
              <dt>Flight Departure Time</dt>
              <dd>
                {display(
                  journey.flightDepartureTime,
                )}
              </dd>
            </div>
          </>
        )}
      </dl>
    </div>
  );
}

export default function AdminPage() {
  const router = useRouter();

  const [admin, setAdmin] =
    useState<AdminUser | null>(null);

  const [reservations, setReservations] =
    useState<Reservation[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [search, setSearch] = useState("");

  const [filter, setFilter] =
    useState<StatusFilter>("ALL");

  const [changing, setChanging] =
    useState<string | null>(null);

  const [loggingOut, setLoggingOut] =
    useState(false);

  // ==========================================
  // VERIFY ADMIN SESSION AND LOAD RESERVATIONS
  // ==========================================

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const sessionResponse = await fetch(
          "/api/admin/session",
          {
            cache: "no-store",
            credentials: "same-origin",
          },
        );

        if (!sessionResponse.ok) {
          if (
            sessionResponse.status === 401 ||
            sessionResponse.status === 403
          ) {
            router.replace("/admin/login");
            return;
          }

          throw new Error(
            "Unable to verify admin session.",
          );
        }

        const sessionData =
          await sessionResponse.json();

        if (cancelled) return;

        setAdmin(sessionData.user);

        const bookingsResponse = await fetch(
          "/api/admin/reservations",
          {
            cache: "no-store",
            credentials: "same-origin",
          },
        );

        if (!bookingsResponse.ok) {
          throw new Error(
            "Unable to load reservations.",
          );
        }

        const bookingData =
          await bookingsResponse.json();

        if (!cancelled) {
          setReservations(
            Array.isArray(bookingData.reservations)
              ? bookingData.reservations
              : [],
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [router]);

  // ==========================================
  // FILTER RESERVATIONS
  // ==========================================

  const visibleReservations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return reservations.filter((reservation) => {
      if (
        filter !== "ALL" &&
        reservation.status !== filter
      ) {
        return false;
      }

      if (!query) return true;

      const values = [
        reservation.reference,
        reservation.customerName,
        reservation.customerEmail,
        reservation.customerPhone,
        reservation.pickupCode,
        reservation.dropoffCode,
      ];

      return values.some((value) =>
        value.toLowerCase().includes(query),
      );
    });
  }, [reservations, search, filter]);

  const pendingCount = reservations.filter(
    (reservation) =>
      reservation.status === "PENDING",
  ).length;

  const confirmedCount = reservations.filter(
    (reservation) =>
      reservation.status === "CONFIRMED",
  ).length;

  const cancelledCount = reservations.filter(
    (reservation) =>
      reservation.status === "CANCELLED",
  ).length;

  // ==========================================
  // UPDATE BOOKING STATUS
  // ==========================================

  async function changeStatus(
    reference: string,
    status: ReservationStatus,
  ) {
    const confirmation =
      status === "CONFIRMED"
        ? "Mark this reservation as CONFIRMED? Make sure the company has accepted the booking."
        : status === "CANCELLED"
          ? "Mark this reservation as CANCELLED?"
          : "Move this reservation back to PENDING?";

    if (!window.confirm(confirmation)) {
      return;
    }

    setChanging(reference);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/admin/reservations/${encodeURIComponent(
          reference,
        )}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: JSON.stringify({ status }),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        if (
          response.status === 401 ||
          response.status === 403
        ) {
          router.replace("/admin/login");
          return;
        }

        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Unable to update reservation.",
        );
      }

      setReservations((previous) =>
        previous.map((reservation) =>
          reservation.reference === reference
            ? {
                ...reservation,
                status,
                updatedAt:
                  result.reservation?.updatedAt ??
                  reservation.updatedAt,
              }
            : reservation,
        ),
      );

      setNotice(
        `${reference} changed to ${status}.`,
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update status.",
      );
    } finally {
      setChanging(null);
    }
  }

  // ==========================================
  // LOG OUT
  // ==========================================

  async function logout() {
    setLoggingOut(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/logout",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: "{}",
        },
      );

      if (!response.ok) {
        throw new Error(
          "Unable to sign out. Please retry.",
        );
      }

      router.replace("/admin/login");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Sign-out failed.",
      );
    } finally {
      setLoggingOut(false);
    }
  }

  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {
    return (
      <main className={styles.loadingPage}>
        <p>Checking secure admin access...</p>
      </main>
    );
  }

  return (
    <main className={styles.dashboardShell}>
      {/* ADMIN TOP BAR */}
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <a
            href="/"
            className={styles.brand}
          >
            Vs<span>transfer</span>
          </a>

          <div className={styles.topbarRight}>
            <span className={styles.staffName}>
              {admin?.name ?? "Admin"}
            </span>

            <button
              type="button"
              className={styles.logoutButton}
              onClick={logout}
              disabled={loggingOut}
            >
              {loggingOut
                ? "Signing Out..."
                : "Sign Out"}
            </button>
          </div>
        </div>
      </header>

      <div className={styles.dashboardContainer}>
        {/* HEADING */}
        <div className={styles.dashboardHeading}>
          <div>
            <p className={styles.eyebrow}>
              VSTRANSFER OPERATIONS
            </p>

            <h1>Reservation Dashboard</h1>

            <p>
              Review customer requests and manage
              reservations securely.
            </p>
          </div>
        </div>

        {error && (
          <div
            className={styles.error}
            role="alert"
          >
            {error}
          </div>
        )}

        {notice && (
          <div
            className={styles.success}
            role="status"
          >
            {notice}
          </div>
        )}

        {/* STATISTICS */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <span>Pending</span>
            <strong>{pendingCount}</strong>
            <small>Awaiting company review</small>
          </div>

          <div className={styles.statCard}>
            <span>Confirmed</span>
            <strong>{confirmedCount}</strong>
            <small>Accepted reservations</small>
          </div>

          <div className={styles.statCard}>
            <span>Cancelled</span>
            <strong>{cancelledCount}</strong>
            <small>Cancelled requests</small>
          </div>
        </div>

        {/* SEARCH AND FILTER */}
        <section className={styles.reservationsSection}>
          <div className={styles.sectionTop}>
            <div>
              <h2>Customer Reservations</h2>

              <p>
                Showing the latest 100 requests.
                Search and counts apply to this list.
              </p>
            </div>

            <span className={styles.resultCount}>
              {visibleReservations.length} results
            </span>
          </div>

          <div className={styles.toolbar}>
            <label className={styles.searchField}>
              <span>Search reservations</span>
              <input
                type="search"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Reference, name, email or route..."
              />
            </label>

            <label className={styles.filterField}>
              <span>Booking status</span>
              <select
                value={filter}
                onChange={(event) =>
                  setFilter(
                    event.target.value as StatusFilter,
                  )
                }
              >
                <option value="ALL">
                  All Statuses
                </option>

                <option value="PENDING">
                  Pending
                </option>

                <option value="CONFIRMED">
                  Confirmed
                </option>

                <option value="CANCELLED">
                  Cancelled
                </option>
              </select>
            </label>
          </div>

          {/* RESERVATIONS */}
          <div className={styles.reservationList}>
            {visibleReservations.length === 0 ? (
              <div className={styles.emptyState}>
                <h3>No reservations found</h3>

                <p>
                  New customer bookings will appear
                  here after submission.
                </p>
              </div>
            ) : (
              visibleReservations.map((reservation) => {
                const totalPassengers =
                  reservation.adults +
                  reservation.children +
                  reservation.infants;

                const outbound = journeyData(
                  reservation.outboundJourney,
                );

                return (
                  <article
                    className={styles.reservationCard}
                    key={reservation.id}
                  >
                    <div className={styles.cardHeader}>
                      <div>
                        <p className={styles.reference}>
                          {reservation.reference}
                        </p>

                        <h3>
                          {reservation.customerName}
                        </h3>

                        <p className={styles.subtle}>
                          Requested{" "}
                          {dateTime(
                            reservation.createdAt,
                          )}
                          {" "}· Paris time
                        </p>
                      </div>

                      <StatusBadge
                        status={reservation.status}
                      />
                    </div>

                    <div className={styles.summaryGrid}>
                      <div>
                        <span>ROUTE</span>
                        <strong>
                          {locationName(
                            reservation.pickupCode,
                          )}
                          {" → "}
                          {locationName(
                            reservation.dropoffCode,
                          )}
                        </strong>
                      </div>

                      <div>
                        <span>JOURNEY</span>
                        <strong>
                          {reservation.tripType === "bothWays"
                            ? "Both Ways"
                            : "One Way"}
                        </strong>
                      </div>

                      <div>
                        <span>PASSENGERS</span>
                        <strong>
                          {totalPassengers}
                        </strong>
                      </div>

                      <div>
                        <span>TOTAL FARE</span>
                        <strong className={styles.fare}>
                          {money(
                            reservation.fareCents,
                            reservation.currency,
                          )}
                        </strong>
                      </div>
                    </div>

                    <p className={styles.tripPreview}>
                      Outbound:{" "}
                      {display(outbound.date)}
                      {" at "}
                      {display(outbound.time)}
                      {" · France local time"}
                    </p>

                    <details className={styles.details}>
                      <summary>
                        View Full Reservation Details
                      </summary>

                      <div className={styles.detailsBody}>
                        <div className={styles.customerPanel}>
                          <h4>Customer Contact</h4>

                          <dl className={styles.detailList}>
                            <div>
                              <dt>Name</dt>
                              <dd>
                                {reservation.customerName}
                              </dd>
                            </div>

                            <div>
                              <dt>Email</dt>
                              <dd>
                                <a
                                  href={`mailto:${
                                    reservation.customerEmail
                                  }?subject=${encodeURIComponent(
                                    `VsTransfer Reservation ${reservation.reference}`,
                                  )}`}
                                >
                                  {reservation.customerEmail}
                                </a>
                              </dd>
                            </div>

                            <div>
                              <dt>Phone / WhatsApp</dt>
                              <dd>
                                {reservation.customerPhone}
                              </dd>
                            </div>

                            <div>
                              <dt>Adults</dt>
                              <dd>
                                {reservation.adults}
                              </dd>
                            </div>

                            <div>
                              <dt>Children</dt>
                              <dd>
                                {reservation.children}
                              </dd>
                            </div>

                            <div>
                              <dt>Infants</dt>
                              <dd>
                                {reservation.infants}
                              </dd>
                            </div>

                            <div>
                              <dt>Comments</dt>
                              <dd>
                                {display(
                                  reservation.comments ?? "",
                                )}
                              </dd>
                            </div>
                          </dl>

                          <a
                            className={styles.emailButton}
                            href={`mailto:${
                              reservation.customerEmail
                            }?subject=${encodeURIComponent(
                              `Your VsTransfer Reservation ${reservation.reference}`,
                            )}`}
                          >
                            Email This Customer ↗
                          </a>
                        </div>

                        <JourneyDetails
                          label="Outbound Journey"
                          data={
                            reservation.outboundJourney
                          }
                        />

                        {reservation.tripType ===
                          "bothWays" &&
                          reservation.returnJourney && (
                            <JourneyDetails
                              label="Return Journey"
                              data={
                                reservation.returnJourney
                              }
                              isReturn
                            />
                          )}
                      </div>
                    </details>

                    {/* ADMIN ACTIONS */}
                    <div className={styles.actions}>
                      <span className={styles.actionsLabel}>
                        Manage Status
                      </span>

                      <div className={styles.actionButtons}>
                        <button
                          type="button"
                          className={styles.pendingButton}
                          disabled={
                            changing === reservation.reference ||
                            reservation.status === "PENDING"
                          }
                          onClick={() =>
                            changeStatus(
                              reservation.reference,
                              "PENDING",
                            )
                          }
                        >
                          Pending
                        </button>

                        <button
                          type="button"
                          className={styles.confirmButton}
                          disabled={
                            changing === reservation.reference ||
                            reservation.status === "CONFIRMED"
                          }
                          onClick={() =>
                            changeStatus(
                              reservation.reference,
                              "CONFIRMED",
                            )
                          }
                        >
                          Confirm
                        </button>

                        <button
                          type="button"
                          className={styles.cancelButton}
                          disabled={
                            changing === reservation.reference ||
                            reservation.status === "CANCELLED"
                          }
                          onClick={() =>
                            changeStatus(
                              reservation.reference,
                              "CANCELLED",
                            )
                          }
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        <p className={styles.dashboardFootnote}>
          Changing a booking status does not
          automatically email the customer.
          Company staff should contact customers
          directly before final confirmation.
        </p>
      </div>
    </main>
  );
}