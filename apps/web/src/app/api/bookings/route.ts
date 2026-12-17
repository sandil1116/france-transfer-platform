
import { NextResponse } from "next/server";

export const runtime = "nodejs";

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");

  if (!origin) {
    return true;
  }

  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  // Check request origin
  if (!sameOrigin(request)) {
    return NextResponse.json(
      { message: "Invalid request origin." },
      { status: 403 }
    );
  }

  // NestJS backend URL
  const apiBase = process.env.API_BASE_URL?.replace(/\/+$/, "");

  if (!apiBase) {
    return NextResponse.json(
      { message: "Booking service is not configured yet." },
      { status: 503 }
    );
  }

  // Read request body
  let body: Record<string, unknown>;

  try {
    const data: unknown = await request.json();

    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      throw new Error("Invalid request");
    }

    body = data as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { message: "Invalid booking request." },
      { status: 400 }
    );
  }

  // Validate booking information
  if (
    typeof body.quoteId !== "string" ||
    !body.quoteId.trim() ||
    typeof body.passengerCount !== "number" ||
    !Number.isInteger(body.passengerCount) ||
    body.passengerCount < 1 ||
    body.passengerCount > 20 ||
    (body.luggageCount !== undefined &&
      (typeof body.luggageCount !== "number" ||
        !Number.isInteger(body.luggageCount) ||
        body.luggageCount < 0 ||
        body.luggageCount > 30)) ||
    (body.flightNumber !== undefined &&
      typeof body.flightNumber !== "string") ||
    (body.specialRequests !== undefined &&
      typeof body.specialRequests !== "string")
  ) {
    return NextResponse.json(
      { message: "Please check the booking details." },
      { status: 400 }
    );
  }

  // Forward customer session cookie to NestJS
  const headers = new Headers({
    "Content-Type": "application/json",
    Accept: "application/json",
  });

  const cookie = request.headers.get("cookie");

  if (cookie) {
    headers.set("Cookie", cookie);
  }

  try {
    // Send booking request to NestJS API
    const response = await fetch(`${apiBase}/bookings`, {
      method: "POST",
      headers,
      cache: "no-store",
      body: JSON.stringify({
        quoteId: body.quoteId.trim(),
        passengerCount: body.passengerCount,
        luggageCount: body.luggageCount ?? 0,
        flightNumber: body.flightNumber,
        specialRequests: body.specialRequests,
      }),
    });

    const result = await response.json().catch(() => null);

    if (result === null) {
      return NextResponse.json(
        {
          message:
            "Invalid response from booking service.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(result, {
      status: response.status,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      {
        message:
          "Unable to contact the booking service.",
      },
      { status: 502 }
    );
  }
}
