
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import { useRouter } from "next/navigation";
import styles from "./pricing.module.css";

type TripType = "oneWay" | "bothWays";
type Tab = "prices" | "locations";

type Location = {
  code: string;
  label: string;
  shortName: string;
  pickupOrder: number;
  dropoffOrder: number;
  isActive: boolean;
};

type Fare = {
  id: string;
  pickupCode: string;
  dropoffCode: string;
  tripType: string;
  passengerBracket: number;
  fareCents: number;
  currency: string;
  isActive: boolean;
};

type FareAudit = {
  id: string;
  pickupCode: string;
  dropoffCode: string;
  tripType: string;
  passengerBracket: number;
  oldFareCents: number;
  newFareCents: number;
  changedByUserId: string;
  changedAt: string;
};

type Catalog = {
  locations: Location[];
  fares: Fare[];
  recentChanges: FareAudit[];
};

type Notice = {
  type: "success" | "error";
  message: string;
};

type LocationChanges = {
  label: string;
  shortName: string;
  pickupOrder: number;
  dropoffOrder: number;
  isActive: boolean;
};

const BRACKETS = [
  3,
  ...Array.from(
    { length: 21 },
    (_, index) => index + 4,
  ),
];

function formatMoney(cents: number): string {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

function moneyInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

function parseMoney(raw: string): number | null {
  const cleaned = raw.trim().replace(",", ".");

  if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const [whole, fraction = ""] = cleaned.split(".");

  const cents =
    Number(whole) * 100 +
    Number(fraction.padEnd(2, "0"));

  if (
    !Number.isSafeInteger(cents) ||
    cents < 1 ||
    cents > 10000000
  ) {
    return null;
  }

  return cents;
}

async function responseError(
  response: Response,
): Promise<string> {
  const parsed: unknown =
    await response.json().catch(() => null);

  if (
    parsed &&
    typeof parsed === "object" &&
    !Array.isArray(parsed)
  ) {
    const data = parsed as Record<string, unknown>;

    if (typeof data.error === "string") {
      return data.error;
    }

    if (typeof data.message === "string") {
      return data.message;
    }
  }

  return `Request failed (HTTP ${response.status}).`;
}

function isCatalog(value: unknown): value is Catalog {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return false;
  }

  const data = value as Record<string, unknown>;

  return (
    Array.isArray(data.locations) &&
    Array.isArray(data.fares) &&
    Array.isArray(data.recentChanges)
  );
}

function FareEditor({
  bracket,
  fare,
  disabled,
  onSave,
}: {
  bracket: number;
  fare?: Fare;
  disabled: boolean;
  onSave: (value: string) => Promise<void>;
}) {
  const [amount, setAmount] = useState(
    fare ? moneyInput(fare.fareCents) : "",
  );

  useEffect(() => {
    setAmount(
      fare ? moneyInput(fare.fareCents) : "",
    );
  }, [fare?.fareCents, fare?.id]);

  const parsed = parseMoney(amount);

  const changed = fare
    ? parsed !== fare.fareCents
    : parsed !== null;

  return (
    <div className={styles.fareRow}>
      <div className={styles.bracket}>
        <strong>
          {bracket === 3 ? "1–3" : bracket}
        </strong>
        <span>
          {bracket === 3
            ? "passengers"
            : bracket === 4
              ? "passenger"
              : "passengers"}
        </span>
      </div>

      <div className={styles.currentPrice}>
        {fare
          ? formatMoney(fare.fareCents)
          : "Not set"}
        {fare && !fare.isActive && (
          <small>Inactive</small>
        )}
      </div>

      <label className={styles.moneyField}>
        <span className={styles.euroSign}>€</span>
        <input
          type="text"
          inputMode="decimal"
          value={amount}
          onChange={(event) =>
            setAmount(event.target.value)
          }
          placeholder="0.00"
          maxLength={12}
          disabled={disabled}
          aria-label={`New price for ${
            bracket === 3
              ? "1 to 3 passengers"
              : `${bracket} passengers`
          }`}
        />
      </label>

      <button
        type="button"
        className={styles.saveButton}
        disabled={
          disabled ||
          parsed === null ||
          !changed
        }
        onClick={() => void onSave(amount)}
      >
        {fare ? "Save" : "Add"}
      </button>
    </div>
  );
}

function LocationEditor({
  location,
  disabled,
  onSave,
}: {
  location: Location;
  disabled: boolean;
  onSave: (
    code: string,
    changes: LocationChanges,
  ) => Promise<void>;
}) {
  const [label, setLabel] = useState(
    location.label,
  );

  const [shortName, setShortName] = useState(
    location.shortName,
  );

  const [pickupOrder, setPickupOrder] = useState(
    String(location.pickupOrder),
  );

  const [dropoffOrder, setDropoffOrder] = useState(
    String(location.dropoffOrder),
  );

  const [isActive, setIsActive] = useState(
    location.isActive,
  );

  useEffect(() => {
    setLabel(location.label);
    setShortName(location.shortName);
    setPickupOrder(String(location.pickupOrder));
    setDropoffOrder(String(location.dropoffOrder));
    setIsActive(location.isActive);
  }, [
    location.label,
    location.shortName,
    location.pickupOrder,
    location.dropoffOrder,
    location.isActive,
  ]);

  const pickupNumber = Number(pickupOrder);
  const dropoffNumber = Number(dropoffOrder);

  const validOrders =
    Number.isInteger(pickupNumber) &&
    pickupNumber >= 0 &&
    pickupNumber <= 10000 &&
    Number.isInteger(dropoffNumber) &&
    dropoffNumber >= 0 &&
    dropoffNumber <= 10000;

  const changed =
    label.trim() !== location.label ||
    shortName.trim() !== location.shortName ||
    pickupNumber !== location.pickupOrder ||
    dropoffNumber !== location.dropoffOrder ||
    isActive !== location.isActive;

  return (
    <div className={styles.locationCard}>
      <div className={styles.locationHeading}>
        <div>
          <span className={styles.code}>
            {location.code}
          </span>
          <h3>{location.label}</h3>
        </div>

        <span
          className={
            location.isActive
              ? styles.enabledBadge
              : styles.disabledBadge
          }
        >
          {location.isActive
            ? "Enabled"
            : "Disabled"}
        </span>
      </div>

      <div className={styles.locationFields}>
        <label className={styles.field}>
          Full display name
          <input
            value={label}
            onChange={(event) =>
              setLabel(event.target.value)
            }
            maxLength={120}
            disabled={disabled}
          />
        </label>

        <label className={styles.field}>
          Short display name
          <input
            value={shortName}
            onChange={(event) =>
              setShortName(event.target.value)
            }
            maxLength={70}
            disabled={disabled}
          />
        </label>

        <label className={styles.field}>
          Pickup dropdown order
          <input
            type="number"
            min={0}
            max={10000}
            value={pickupOrder}
            onChange={(event) =>
              setPickupOrder(event.target.value)
            }
            disabled={disabled}
          />
        </label>

        <label className={styles.field}>
          Destination dropdown order
          <input
            type="number"
            min={0}
            max={10000}
            value={dropoffOrder}
            onChange={(event) =>
              setDropoffOrder(event.target.value)
            }
            disabled={disabled}
          />
        </label>
      </div>

      <div className={styles.locationActions}>
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(event) =>
              setIsActive(event.target.checked)
            }
            disabled={disabled}
          />
          Available for bookings
        </label>

        <button
          type="button"
          className={styles.primaryButton}
          disabled={
            disabled ||
            !changed ||
            !label.trim() ||
            !shortName.trim() ||
            !validOrders
          }
          onClick={() =>
            void onSave(location.code, {
              label: label.trim(),
              shortName: shortName.trim(),
              pickupOrder: pickupNumber,
              dropoffOrder: dropoffNumber,
              isActive,
            })
          }
        >
          Save Location
        </button>
      </div>
    </div>
  );
}

export default function AdminPricingPage() {
  const router = useRouter();

  const [catalog, setCatalog] =
    useState<Catalog | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] =
    useState<Notice | null>(null);

  const [tab, setTab] = useState<Tab>("prices");

  const [pickupCode, setPickupCode] =
    useState("CDG");

  const [dropoffCode, setDropoffCode] =
    useState("PARIS");

  const [tripType, setTripType] =
    useState<TripType>("oneWay");

  const [newCode, setNewCode] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newShortName, setNewShortName] =
    useState("");

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const session = await fetch(
          "/api/admin/session",
          {
            credentials: "same-origin",
            cache: "no-store",
          },
        );

        if (!session.ok) {
          if (mounted) {
            router.replace("/admin/login");
          }
          return;
        }

        const response = await fetch(
          "/api/admin/catalog",
          {
            credentials: "same-origin",
            cache: "no-store",
          },
        );

        if (!response.ok) {
          if (response.status === 401) {
            if (mounted) {
              router.replace("/admin/login");
            }
            return;
          }

          throw new Error(
            await responseError(response),
          );
        }

        const result: unknown =
          await response.json();

        if (!isCatalog(result)) {
          throw new Error(
            "Unexpected pricing catalogue response.",
          );
        }

        if (mounted) {
          setCatalog(result);

          if (
            result.locations.length > 0 &&
            !result.locations.some(
              (item) => item.code === "CDG",
            )
          ) {
            setPickupCode(result.locations[0].code);
          }

          if (
            result.locations.length > 1 &&
            !result.locations.some(
              (item) => item.code === "PARIS",
            )
          ) {
            const second = result.locations.find(
              (item) => item.code !== pickupCode,
            );

            if (second) {
              setDropoffCode(second.code);
            }
          }
        }
      } catch (error) {
        if (mounted) {
          setNotice({
            type: "error",
            message:
              error instanceof Error
                ? error.message
                : "Unable to load pricing catalogue.",
          });
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      mounted = false;
    };
  }, [router]);

  async function refreshCatalog() {
    setBusy("refresh");
    setNotice(null);

    try {
      const response = await fetch(
        "/api/admin/catalog",
        {
          credentials: "same-origin",
          cache: "no-store",
        },
      );

      if (!response.ok) {
        if (response.status === 401) {
          router.replace("/admin/login");
          return;
        }

        throw new Error(
          await responseError(response),
        );
      }

      const data: unknown = await response.json();

      if (!isCatalog(data)) {
        throw new Error("Invalid catalogue response.");
      }

      setCatalog(data);
      setNotice({
        type: "success",
        message: "Catalogue refreshed.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Refresh failed.",
      });
    } finally {
      setBusy("");
    }
  }

  async function saveFare(
    bracket: number,
    amount: string,
    existing?: Fare,
  ) {
    const fareCents = parseMoney(amount);

    if (fareCents === null) {
      setNotice({
        type: "error",
        message:
          "Please enter a valid positive euro amount.",
      });
      return;
    }

    const identifier =
      `${pickupCode}|${dropoffCode}|` +
      `${tripType}|${bracket}`;

    setBusy(`fare:${identifier}`);
    setNotice(null);

    const common = {
      pickupCode,
      dropoffCode,
      tripType,
      passengerBracket: bracket,
    };

    const body = existing
      ? {
          ...common,
          expectedFareCents: existing.fareCents,
          newFareCents: fareCents,
        }
      : {
          ...common,
          fareCents,
        };

    try {
      const response = await fetch(
        "/api/admin/catalog/fares",
        {
          method: existing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: JSON.stringify(body),
        },
      );

      if (!response.ok) {
        throw new Error(
          await responseError(response),
        );
      }

      const saved = (await response.json()) as Fare;

      setCatalog((current) => {
        if (!current) return current;

        return {
          ...current,
          fares: existing
            ? current.fares.map((fare) =>
                fare.id === saved.id
                  ? saved
                  : fare,
              )
            : [...current.fares, saved],
        };
      });

      setNotice({
        type: "success",
        message:
          `${pickupCode} → ${dropoffCode}, ` +
          `${tripType === "oneWay" ? "One Way" : "Both Ways"}, ` +
          `${bracket === 3 ? "1–3" : bracket} passengers ` +
          `saved at ${formatMoney(fareCents)}.`,
      });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to save price.",
      });
    } finally {
      setBusy("");
    }
  }

  async function saveLocation(
    code: string,
    changes: LocationChanges,
  ) {
    setBusy(`location:${code}`);
    setNotice(null);

    try {
      const response = await fetch(
        `/api/admin/catalog/locations/${encodeURIComponent(code)}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: JSON.stringify(changes),
        },
      );

      if (!response.ok) {
        throw new Error(
          await responseError(response),
        );
      }

      const updated =
        (await response.json()) as Location;

      setCatalog((current) => {
        if (!current) return current;

        return {
          ...current,
          locations: current.locations.map((item) =>
            item.code === code
              ? updated
              : item,
          ),
        };
      });

      setNotice({
        type: "success",
        message: `${code} location updated.`,
      });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to update location.",
      });
    } finally {
      setBusy("");
    }
  }

  async function createLocation(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setBusy("new-location");
    setNotice(null);

    try {
      const response = await fetch(
        "/api/admin/catalog/locations",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "same-origin",
          body: JSON.stringify({
            code: newCode.trim().toUpperCase(),
            label: newLabel.trim(),
            shortName: newShortName.trim(),
            pickupOrder: 100,
            dropoffOrder: 100,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(
          await responseError(response),
        );
      }

      const location =
        (await response.json()) as Location;

      setCatalog((current) => {
        if (!current) return current;

        return {
          ...current,
          locations: [
            ...current.locations,
            location,
          ],
        };
      });

      setNewCode("");
      setNewLabel("");
      setNewShortName("");

      setNotice({
        type: "success",
        message:
          `${location.code} added as disabled. ` +
          "Enter its route fares before enabling it.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to add location.",
      });
    } finally {
      setBusy("");
    }
  }

  const locations = [...(catalog?.locations ?? [])]
    .sort(
      (a, b) =>
        a.pickupOrder - b.pickupOrder ||
        a.code.localeCompare(b.code),
    );

  const filteredFares =
    catalog?.fares.filter(
      (fare) =>
        fare.pickupCode === pickupCode &&
        fare.dropoffCode === dropoffCode &&
        fare.tripType === tripType,
    ) ?? [];

  const faresByBracket = new Map(
    filteredFares.map((fare) => [
      fare.passengerBracket,
      fare,
    ]),
  );

  const filledCount = BRACKETS.filter(
    (bracket) =>
      faresByBracket.get(bracket)?.isActive,
  ).length;

  const routeKey =
    `${pickupCode}|${dropoffCode}|${tripType}`;

  if (loading) {
    return (
      <main className={styles.loading}>
        Loading the VsTransfer admin catalogue...
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div>
            <p className={styles.eyebrow}>
              VSTRANSFER · STAFF PORTAL
            </p>
            <h1>Pricing & Locations</h1>
            <p>
              Manage official transfer fares and
              booking destinations.
            </p>
          </div>

          <nav className={styles.headerLinks}>
            <a href="/admin">
              ← Reservations
            </a>
            <button
              type="button"
              onClick={() => void refreshCatalog()}
              disabled={Boolean(busy)}
            >
              Refresh
            </button>
          </nav>
        </div>
      </header>

      <div className={styles.container}>
        <div className={styles.infoBanner}>
          <strong>Development mode</strong>
          <span>
            Changes currently update PostgreSQL.
            The public booking form is not yet
            connected to this catalogue.
          </span>
        </div>

        {notice && (
          <div
            className={
              notice.type === "error"
                ? styles.errorNotice
                : styles.successNotice
            }
            role="status"
          >
            {notice.message}
          </div>
        )}

        <div className={styles.tabs}>
          <button
            type="button"
            className={
              tab === "prices"
                ? styles.activeTab
                : styles.tab
            }
            onClick={() => {
              setTab("prices");
              setNotice(null);
            }}
          >
            Manage Prices
          </button>

          <button
            type="button"
            className={
              tab === "locations"
                ? styles.activeTab
                : styles.tab
            }
            onClick={() => {
              setTab("locations");
              setNotice(null);
            }}
          >
            Manage Locations
          </button>
        </div>

        {!catalog ? (
          <section className={styles.panel}>
            <p>
              The catalogue could not be loaded.
              Check that NestJS is running on
              port 4000 and try Refresh.
            </p>
          </section>
        ) : tab === "prices" ? (
          <section className={styles.panel}>
            <div className={styles.sectionHeading}>
              <div>
                <p className={styles.eyebrowDark}>
                  OFFICIAL COMPANY FARES
                </p>
                <h2>Manage transfer prices</h2>
                <p>
                  Choose a route, edit a fare in
                  euros and save it. Existing
                  fares are recorded in the price
                  change history.
                </p>
              </div>

              <div className={styles.count}>
                {catalog.fares.length}
                <span>stored fares</span>
              </div>
            </div>

            <div className={styles.selectors}>
              <label className={styles.field}>
                Pickup location
                <select
                  value={pickupCode}
                  onChange={(event) =>
                    setPickupCode(event.target.value)
                  }
                  disabled={Boolean(busy)}
                >
                  {locations.map((location) => (
                    <option
                      key={location.code}
                      value={location.code}
                    >
                      {location.shortName}
                      {!location.isActive
                        ? " (disabled)"
                        : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.field}>
                Destination
                <select
                  value={dropoffCode}
                  onChange={(event) =>
                    setDropoffCode(event.target.value)
                  }
                  disabled={Boolean(busy)}
                >
                  {locations.map((location) => (
                    <option
                      key={location.code}
                      value={location.code}
                    >
                      {location.shortName}
                      {!location.isActive
                        ? " (disabled)"
                        : ""}
                    </option>
                  ))}
                </select>
              </label>

              <label className={styles.field}>
                Journey type
                <select
                  value={tripType}
                  onChange={(event) =>
                    setTripType(
                      event.target.value as TripType,
                    )
                  }
                  disabled={Boolean(busy)}
                >
                  <option value="oneWay">
                    One Way
                  </option>
                  <option value="bothWays">
                    Both Ways
                  </option>
                </select>
              </label>
            </div>

            {pickupCode === dropoffCode ? (
              <div className={styles.emptyState}>
                Pickup and destination must be
                different locations.
              </div>
            ) : (
              <>
                <div className={styles.routeSummary}>
                  <div>
                    <strong>
                      {pickupCode} → {dropoffCode}
                    </strong>
                    <span>
                      {tripType === "oneWay"
                        ? "One Way"
                        : "Both Ways"}
                    </span>
                  </div>

                  <div>
                    <strong>
                      {filledCount} / 22
                    </strong>
                    <span>
                      active price brackets
                    </span>
                  </div>
                </div>

                <div className={styles.fareHeader}>
                  <span>Passengers</span>
                  <span>Current</span>
                  <span>New fare (EUR)</span>
                  <span>Action</span>
                </div>

                <div className={styles.fareList}>
                  {BRACKETS.map((bracket) => (
                    <FareEditor
                      key={`${routeKey}|${bracket}`}
                      bracket={bracket}
                      fare={
                        faresByBracket.get(bracket)
                      }
                      disabled={Boolean(busy)}
                      onSave={(amount) =>
                        saveFare(
                          bracket,
                          amount,
                          faresByBracket.get(bracket),
                        )
                      }
                    />
                  ))}
                </div>

                <p className={styles.footnote}>
                  The 1–3 passenger bracket has
                  one shared rate. Passengers
                  4–24 each have their own rate.
                  Both Ways prices are complete
                  return fares, not amounts to
                  double.
                </p>
              </>
            )}

            <div className={styles.history}>
              <h3>Recent price changes</h3>

              {catalog.recentChanges.length === 0 ? (
                <p>
                  No price edits have been
                  recorded yet.
                </p>
              ) : (
                <div className={styles.historyList}>
                  {catalog.recentChanges
                    .slice(0, 10)
                    .map((change) => (
                      <div
                        className={styles.historyItem}
                        key={change.id}
                      >
                        <div>
                          <strong>
                            {change.pickupCode}
                            {" → "}
                            {change.dropoffCode}
                          </strong>
                          <span>
                            {change.tripType}
                            {" · "}
                            {change.passengerBracket === 3
                              ? "1–3"
                              : change.passengerBracket}
                            {" passengers"}
                          </span>
                        </div>

                        <div>
                          <strong>
                            {formatMoney(
                              change.oldFareCents,
                            )}
                            {" → "}
                            {formatMoney(
                              change.newFareCents,
                            )}
                          </strong>
                          <span>
                            {new Date(
                              change.changedAt,
                            ).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              <p className={styles.footnote}>
                Use Refresh after a price edit
                to load the latest audit history.
              </p>
            </div>
          </section>
        ) : (
          <section className={styles.panel}>
            <div className={styles.sectionHeading}>
              <div>
                <p className={styles.eyebrowDark}>
                  BOOKING DESTINATIONS
                </p>
                <h2>Manage locations</h2>
                <p>
                  Rename, reorder, enable or
                  disable transfer locations.
                  Existing location codes are
                  permanent.
                </p>
              </div>

              <div className={styles.count}>
                {locations.length}
                <span>locations</span>
              </div>
            </div>

            <div className={styles.locationList}>
              {locations.map((location) => (
                <LocationEditor
                  key={location.code}
                  location={location}
                  disabled={Boolean(busy)}
                  onSave={saveLocation}
                />
              ))}
            </div>

            <div className={styles.addLocation}>
              <h3>Add a new location</h3>
              <p>
                New locations start disabled.
                Add the correct route fares
                before enabling bookings.
              </p>

              <form onSubmit={createLocation}>
                <div className={styles.addLocationGrid}>
                  <label className={styles.field}>
                    Code
                    <input
                      placeholder="VERSAILLES"
                      value={newCode}
                      onChange={(event) =>
                        setNewCode(
                          event.target.value
                            .toUpperCase(),
                        )
                      }
                      required
                      maxLength={30}
                      disabled={Boolean(busy)}
                    />
                  </label>

                  <label className={styles.field}>
                    Full name
                    <input
                      placeholder="Palace of Versailles"
                      value={newLabel}
                      onChange={(event) =>
                        setNewLabel(
                          event.target.value,
                        )
                      }
                      required
                      maxLength={120}
                      disabled={Boolean(busy)}
                    />
                  </label>

                  <label className={styles.field}>
                    Short name
                    <input
                      placeholder="Versailles"
                      value={newShortName}
                      onChange={(event) =>
                        setNewShortName(
                          event.target.value,
                        )
                      }
                      required
                      maxLength={70}
                      disabled={Boolean(busy)}
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={
                    Boolean(busy) ||
                    !/^[A-Z][A-Z0-9_]{1,29}$/.test(
                      newCode.trim(),
                    ) ||
                    !newLabel.trim() ||
                    !newShortName.trim()
                  }
                >
                  Add Location
                </button>
              </form>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
