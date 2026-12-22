
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

export type LocationId = string;
export type TripType = "oneWay" | "bothWays";

export type TransferLocation = {
  code: string;
  label: string;
  shortName: string;
  pickupOrder: number;
  dropoffOrder: number;
};

export type TransferFare = {
  pickupCode: string;
  dropoffCode: string;
  tripType: string;
  passengerBracket: number;
  fareCents: number;
  currency: string;
};

export type TransferCatalog = {
  currency: "EUR";
  locations: TransferLocation[];
  fares: TransferFare[];
};

function record(value: unknown): value is Record<string, unknown> {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

function validCatalog(value: unknown): value is TransferCatalog {
  if (!record(value)) return false;

  if (
    value.currency !== "EUR" ||
    !Array.isArray(value.locations) ||
    !Array.isArray(value.fares)
  ) {
    return false;
  }

  return (
    value.locations.every(
      (item: unknown) =>
        record(item) &&
        typeof item.code === "string" &&
        typeof item.label === "string" &&
        typeof item.shortName === "string" &&
        Number.isInteger(item.pickupOrder) &&
        Number.isInteger(item.dropoffOrder),
    ) &&
    value.fares.every(
      (item: unknown) =>
        record(item) &&
        typeof item.pickupCode === "string" &&
        typeof item.dropoffCode === "string" &&
        (item.tripType === "oneWay" ||
          item.tripType === "bothWays") &&
        Number.isInteger(item.passengerBracket) &&
        Number.isSafeInteger(item.fareCents) &&
        (item.fareCents as number) > 0 &&
        item.currency === "EUR",
    )
  );
}

export async function fetchTransferCatalog(
  signal?: AbortSignal,
): Promise<TransferCatalog> {
  const response = await fetch("/api/transfer-catalog", {
    cache: "no-store",
    credentials: "same-origin",
    signal,
  });

  if (!response.ok) {
    throw new Error(
      "Transfer prices are temporarily unavailable. Please try again.",
    );
  }

  const result: unknown = await response.json();

  if (!validCatalog(result)) {
    throw new Error(
      "The pricing service returned invalid data.",
    );
  }

  return result;
}

export function getPublishedFareCents(
  catalog: TransferCatalog | null,
  pickup: LocationId,
  dropoff: LocationId,
  passengers: number,
  tripType: TripType,
): number | null {
  if (
    !catalog ||
    pickup === dropoff ||
    !Number.isInteger(passengers) ||
    passengers < 1 ||
    passengers > 24
  ) {
    return null;
  }

  const activeCodes = new Set(
    catalog.locations.map((location) => location.code),
  );

  if (
    !activeCodes.has(pickup) ||
    !activeCodes.has(dropoff)
  ) {
    return null;
  }

  const bracket = passengers <= 3 ? 3 : passengers;

  const fare = catalog.fares.find(
    (item) =>
      item.pickupCode === pickup &&
      item.dropoffCode === dropoff &&
      item.tripType === tripType &&
      item.passengerBracket === bracket,
  );

  return fare?.fareCents ?? null;
}

export function getPickupLocations(
  catalog: TransferCatalog | null,
): TransferLocation[] {
  return [...(catalog?.locations ?? [])].sort(
    (a, b) =>
      a.pickupOrder - b.pickupOrder ||
      a.code.localeCompare(b.code),
  );
}

export function getDropoffLocations(
  catalog: TransferCatalog | null,
): TransferLocation[] {
  return [...(catalog?.locations ?? [])].sort(
    (a, b) =>
      a.dropoffOrder - b.dropoffOrder ||
      a.code.localeCompare(b.code),
  );
}

export function locationLabel(
  catalog: TransferCatalog | null,
  code: string,
): string {
  return (
    catalog?.locations.find((item) => item.code === code)
      ?.label ?? code
  );
}

export function locationShort(
  catalog: TransferCatalog | null,
  code: string,
): string {
  return (
    catalog?.locations.find((item) => item.code === code)
      ?.shortName ?? code
  );
}

export function isKnownAirport(code: string): boolean {
  return (
    code === "CDG" ||
    code === "ORLY" ||
    code === "BEAUVAIS"
  );
}

export function formatFare(cents: number): string {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function todayInParis(): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  );

  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function useTransferCatalog() {
  const [catalog, setCatalog] =
    useState<TransferCatalog | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    fetchTransferCatalog(controller.signal)
      .then((result) => {
        setCatalog(result);
        setError("");
      })
      .catch((reason: unknown) => {
        if (controller.signal.aborted) return;

        setError(
          reason instanceof Error
            ? reason.message
            : "Unable to load transfer prices.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, []);

  const refresh = useCallback(async () => {
    const latest = await fetchTransferCatalog();
    setCatalog(latest);
    setError("");
    return latest;
  }, []);

  return {
    catalog,
    setCatalog,
    loading,
    error,
    refresh,
  };
}
