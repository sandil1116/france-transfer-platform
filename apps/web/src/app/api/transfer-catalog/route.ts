
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function json(
  data: unknown,
  status = 200,
) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

function backendOrigin(): string | null {
  const raw =
    process.env.NEST_API_URL ||
    (process.env.NODE_ENV === "development"
      ? "http://localhost:4000"
      : "");

  if (!raw) return null;

  try {
    const url = new URL(raw);

    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:"
    ) {
      return null;
    }

    if (
      process.env.NODE_ENV === "production" &&
      url.protocol !== "https:"
    ) {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

export async function GET() {
  const backend = backendOrigin();

  if (!backend) {
    return json(
      {
        error: "Pricing service is not configured.",
      },
      503,
    );
  }

  try {
    const response = await fetch(
      `${backend}/transfer-catalog`,
      {
        method: "GET",
        cache: "no-store",
        redirect: "manual",
        signal: AbortSignal.timeout(12000),
      },
    );

    if (!response.ok) {
      return json(
        {
          error: "Unable to load transfer prices.",
        },
        503,
      );
    }

    const data: unknown =
      await response.json();

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      return json(
        {
          error: "Invalid pricing response.",
        },
        502,
      );
    }

    const catalog = data as Record<string, unknown>;

    if (
      catalog.currency !== "EUR" ||
      !Array.isArray(catalog.locations) ||
      !Array.isArray(catalog.fares)
    ) {
      return json(
        {
          error: "Invalid pricing catalogue.",
        },
        502,
      );
    }

    return json({
      currency: "EUR",
      locations: catalog.locations,
      fares: catalog.fares,
    });
  } catch {
    return json(
      {
        error: "Pricing service is unavailable.",
      },
      503,
    );
  }
}
