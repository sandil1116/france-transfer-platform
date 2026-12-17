
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  // Verify the request comes from our website
  const requestOrigin = request.headers.get("origin");
  const websiteOrigin = new URL(request.url).origin;

  if (requestOrigin && requestOrigin !== websiteOrigin) {
    return NextResponse.json(
      { message: "Invalid request origin." },
      { status: 403 }
    );
  }

  // Read the NestJS backend URL from environment variables
  const apiBase = process.env.API_BASE_URL?.replace(/\/+$/, "");

  if (!apiBase) {
    return NextResponse.json(
      {
        message: "Customer login is not configured yet.",
      },
      { status: 503 }
    );
  }

  // Read login information
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid login request." },
      { status: 400 }
    );
  }

  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body)
  ) {
    return NextResponse.json(
      { message: "Invalid login request." },
      { status: 400 }
    );
  }

  const credentials = body as Record<string, unknown>;

  // Validate email and password
  if (
    typeof credentials.email !== "string" ||
    typeof credentials.password !== "string" ||
    !credentials.email.trim() ||
    !credentials.password
  ) {
    return NextResponse.json(
      {
        message: "Email and password are required.",
      },
      { status: 400 }
    );
  }

  try {
    // Forward customer login to Better Auth in NestJS
    const response = await fetch(
      `${apiBase}/api/auth/sign-in/email`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: websiteOrigin,
        },
        cache: "no-store",
        body: JSON.stringify({
          email: credentials.email.trim(),
          password: credentials.password,
        }),
      }
    );

    const result = await response.json().catch(() => null);

    // Handle login errors
    if (!response.ok) {
      const message =
        result &&
        typeof result.message === "string"
          ? result.message
          : "Unable to sign in. Please check your credentials.";

      return NextResponse.json(
        { message },
        { status: response.status }
      );
    }

    // Obtain authentication session cookies
    const cookies = response.headers.getSetCookie();

    if (cookies.length === 0) {
      return NextResponse.json(
        {
          message:
            "Login succeeded, but no session was received.",
        },
        { status: 502 }
      );
    }

    // Return session cookies to the customer browser
    const nextResponse = NextResponse.json(
      { ok: true },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );

    for (const cookie of cookies) {
      nextResponse.headers.append("Set-Cookie", cookie);
    }

    return nextResponse;
  } catch {
    return NextResponse.json(
      {
        message:
          "Unable to contact the authentication service.",
      },
      { status: 502 }
    );
  }
}
