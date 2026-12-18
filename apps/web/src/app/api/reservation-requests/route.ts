
import {
  NextRequest,
  NextResponse,
} from "next/server";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
) {
  try {
    // Browser requests must come from the website.
    const origin = request.headers.get("origin");

    if (
      origin &&
      origin !== request.nextUrl.origin
    ) {
      return NextResponse.json(
        { error: "Invalid request origin." },
        { status: 403 },
      );
    }

    const contentType =
      request.headers.get("content-type") ?? "";

    if (
      !contentType.includes("application/json")
    ) {
      return NextResponse.json(
        { error: "JSON data required." },
        { status: 415 },
      );
    }

    const body = await request.text();

    if (!body || body.length > 16000) {
      return NextResponse.json(
        { error: "Invalid request size." },
        { status: 413 },
      );
    }

    // Reject invalid JSON before forwarding.
    try {
      JSON.parse(body);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON data." },
        { status: 400 },
      );
    }

    const apiBase =
      process.env.NEST_API_URL ||
      (
        process.env.NODE_ENV === "development"
          ? "http://localhost:4000"
          : ""
      );

    const secret =
      process.env.RESERVATION_API_SECRET;

    if (!apiBase || !secret) {
      return NextResponse.json(
        {
          error:
            "Reservation service is not configured.",
        },
        { status: 503 },
      );
    }

    const endpoint =
      `${apiBase.replace(/\/+$/, "")}` +
      "/public-reservations";

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-vstransfer-secret": secret,
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const result: unknown =
      await response.json().catch(() => null);

    const data =
      result &&
      typeof result === "object" &&
      !Array.isArray(result)
        ? result as Record<string, unknown>
        : {};

    if (!response.ok) {
      const message = data.message;
      const error = data.error;

      return NextResponse.json(
        {
          error:
            typeof message === "string"
              ? message
              : typeof error === "string"
                ? error
                : "Unable to submit reservation.",
        },
        { status: response.status },
      );
    }

    if (
      data.status !== "REQUEST_RECEIVED" ||
      typeof data.reference !== "string"
    ) {
      return NextResponse.json(
        {
          error:
            "Reservation service returned an invalid response.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        status: "REQUEST_RECEIVED",
        reference: data.reference,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        error:
          "Unable to contact the reservation server. Please try again.",
      },
      { status: 502 },
    );
  }
}
