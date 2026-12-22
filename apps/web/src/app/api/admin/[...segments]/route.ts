
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{
    segments: string[];
  }>;
};

type JsonObject = Record<string, unknown>;

function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}

// ==========================================
// BACKEND CONNECTION
// ==========================================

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

// ==========================================
// AUTHENTICATION COOKIE HELPERS
// ==========================================

function getAuthCookies(
  request: NextRequest,
): string {
  const raw = request.headers.get("cookie") ?? "";

  return raw
    .split(";")
    .map((part) => part.trim())
    .filter((part) =>
      /^(?:__Secure-|__Host-)?better-auth\./.test(
        part,
      ),
    )
    .join("; ");
}

function copyAuthCookies(
  target: NextResponse,
  upstream: Response,
): void {
  for (const rawCookie of upstream.headers.getSetCookie()) {
    if (
      !/^(?:__Secure-|__Host-)?better-auth\./.test(
        rawCookie,
      )
    ) {
      continue;
    }

    const browserCookie = rawCookie.replace(
      /;\s*Domain=[^;]*/i,
      "",
    );

    target.headers.append(
      "Set-Cookie",
      browserCookie,
    );
  }
}

// ==========================================
// JSON AND ERROR HELPERS
// ==========================================

function isObject(
  value: unknown,
): value is JsonObject {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value)
  );
}

async function readJson(
  response: Response,
): Promise<unknown> {
  return response.json().catch(() => null);
}

function errorText(value: unknown): string {
  if (isObject(value)) {
    if (typeof value.message === "string") {
      return value.message;
    }

    if (Array.isArray(value.message)) {
      return value.message
        .filter(
          (item): item is string =>
            typeof item === "string",
        )
        .join("; ");
    }

    if (typeof value.error === "string") {
      return value.error;
    }
  }

  return "Request could not be completed.";
}

function validOrigin(
  request: NextRequest,
): boolean {
  return (
    request.headers.get("origin") ===
    request.nextUrl.origin
  );
}

async function parseBody(
  request: NextRequest,
): Promise<{
  body?: JsonObject;
  error?: NextResponse;
}> {
  const contentType =
    request.headers.get("content-type") ?? "";

  if (!contentType.includes("application/json")) {
    return {
      error: json(
        { error: "JSON content type required." },
        415,
      ),
    };
  }

  const raw = await request.text();

  if (raw.length > 20000) {
    return {
      error: json(
        { error: "Request body is too large." },
        413,
      ),
    };
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!isObject(parsed)) {
      return {
        error: json(
          { error: "A JSON object is required." },
          400,
        ),
      };
    }

    return {
      body: parsed,
    };
  } catch {
    return {
      error: json(
        { error: "Invalid JSON." },
        400,
      ),
    };
  }
}

// ==========================================
// FORWARD AUTHENTICATED REQUESTS TO NESTJS
// ==========================================

async function forwardToBackend(
  backend: string,
  path: string,
  method: "GET" | "POST" | "PATCH",
  authCookies: string,
  body?: JsonObject,
): Promise<NextResponse> {
  const upstream = await fetch(
    `${backend}${path}`,
    {
      method,

      headers: {
        Cookie: authCookies,

        ...(method !== "GET"
          ? {
              "Content-Type": "application/json",
              Origin: backend,
            }
          : {}),
      },

      ...(method !== "GET"
        ? {
            body: JSON.stringify(body ?? {}),
          }
        : {}),

      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(12000),
    },
  );

  if (
    upstream.status >= 300 &&
    upstream.status < 400
  ) {
    return json(
      {
        error: "Unexpected backend redirect.",
      },
      502,
    );
  }

  const data = await readJson(upstream);

  const result = upstream.ok
    ? json(data, upstream.status)
    : json(
        {
          error: errorText(data),
        },
        upstream.status,
      );

  copyAuthCookies(result, upstream);

  return result;
}

// ==========================================
// MAIN ADMIN API HANDLER
// ==========================================

async function handle(
  request: NextRequest,
  context: Context,
): Promise<NextResponse> {
  const backend = backendOrigin();

  if (!backend) {
    return json(
      {
        error: "Backend URL is not configured.",
      },
      503,
    );
  }

  const { segments } = await context.params;

  const path = segments.join("/");
  const method = request.method;

  // Protect state-changing requests from
  // cross-origin browser submissions.
  if (
    method !== "GET" &&
    !validOrigin(request)
  ) {
    return json(
      {
        error: "Invalid request origin.",
      },
      403,
    );
  }

  try {
    // ======================================
    // 1. STAFF ADMIN LOGIN
    // POST /api/admin/login
    // ======================================

    if (
      method === "POST" &&
      path === "login"
    ) {
      const parsed = await parseBody(request);

      if (parsed.error) {
        return parsed.error;
      }

      const body = parsed.body ?? {};

      const email =
        typeof body.email === "string"
          ? body.email.trim().toLowerCase()
          : "";

      const password =
        typeof body.password === "string"
          ? body.password
          : "";

      if (
        !email ||
        email.length > 254 ||
        !password ||
        password.length > 128
      ) {
        return json(
          {
            error:
              "Enter a valid email and password.",
          },
          400,
        );
      }

      const signInResponse = await fetch(
        `${backend}/api/auth/sign-in/email`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Origin: backend,
          },

          body: JSON.stringify({
            email,
            password,
            rememberMe: false,
          }),

          cache: "no-store",
          redirect: "manual",
          signal: AbortSignal.timeout(12000),
        },
      );

      if (!signInResponse.ok) {
        return json(
          {
            error:
              "Invalid credentials or sign-in was denied.",
          },
          401,
        );
      }

      const issuedCookies =
        signInResponse.headers.getSetCookie();

      const cookieHeader = issuedCookies
        .filter((cookie) =>
          /^(?:__Secure-|__Host-)?better-auth\./.test(
            cookie,
          ),
        )
        .map((cookie) => cookie.split(";")[0])
        .join("; ");

      if (
        !cookieHeader.includes(
          "session_token=",
        )
      ) {
        return json(
          {
            error:
              "The authentication server did not issue a session cookie.",
          },
          502,
        );
      }

      // Verify the user really is an ADMIN.
      const roleCheck = await fetch(
        `${backend}/public-reservations/admin/me`,
        {
          headers: {
            Cookie: cookieHeader,
          },

          cache: "no-store",
          redirect: "manual",
          signal: AbortSignal.timeout(12000),
        },
      );

      if (!roleCheck.ok) {
        return json(
          {
            error:
              "This account does not have active ADMIN access.",
          },
          403,
        );
      }

      const sessionData =
        await readJson(roleCheck);

      const result = json({
        success: true,

        user: isObject(sessionData)
          ? (sessionData.user ?? null)
          : null,
      });

      copyAuthCookies(
        result,
        signInResponse,
      );

      return result;
    }

    // ======================================
    // ALL OTHER OPERATIONS REQUIRE LOGIN
    // ======================================

    const authCookies =
      getAuthCookies(request);

    if (!authCookies) {
      return json(
        {
          error: "Please sign in.",
        },
        401,
      );
    }

    // ======================================
    // 2. ADMIN SESSION
    // GET /api/admin/session
    // ======================================

    if (
      method === "GET" &&
      path === "session"
    ) {
      const result = await forwardToBackend(
        backend,
        "/public-reservations/admin/me",
        "GET",
        authCookies,
      );

      if (!result.ok) {
        return json(
          {
            error: "Admin login required.",
          },
          401,
        );
      }

      return result;
    }

    // ======================================
    // 3. LIST RESERVATIONS
    // GET /api/admin/reservations
    // ======================================

    if (
      method === "GET" &&
      path === "reservations"
    ) {
      return forwardToBackend(
        backend,
        "/public-reservations/admin",
        "GET",
        authCookies,
      );
    }

    // ======================================
    // 4. UPDATE RESERVATION STATUS
    // PATCH /api/admin/reservations/VT-.../status
    // ======================================

    const statusMatch = path.match(
      /^reservations\/(VT-[A-F0-9]{16})\/status$/,
    );

    if (
      method === "PATCH" &&
      statusMatch
    ) {
      const parsed = await parseBody(request);

      if (parsed.error) {
        return parsed.error;
      }

      const status = parsed.body?.status;

      if (
        status !== "PENDING" &&
        status !== "CONFIRMED" &&
        status !== "CANCELLED"
      ) {
        return json(
          {
            error: "Invalid reservation status.",
          },
          400,
        );
      }

      return forwardToBackend(
        backend,
        `/public-reservations/admin/${statusMatch[1]}/status`,
        "PATCH",
        authCookies,
        { status },
      );
    }

    // ======================================
    // 5. GET ADMIN PRICING CATALOGUE
    // GET /api/admin/catalog
    // ======================================

    if (
      method === "GET" &&
      path === "catalog"
    ) {
      return forwardToBackend(
        backend,
        "/transfer-catalog/admin",
        "GET",
        authCookies,
      );
    }

    // ======================================
    // 6. ADD A NEW PRICE
    // POST /api/admin/catalog/fares
    // ======================================

    if (
      method === "POST" &&
      path === "catalog/fares"
    ) {
      const parsed = await parseBody(request);

      if (parsed.error) {
        return parsed.error;
      }

      return forwardToBackend(
        backend,
        "/transfer-catalog/admin/fares",
        "POST",
        authCookies,
        parsed.body,
      );
    }

    // ======================================
    // 7. UPDATE AN EXISTING PRICE
    // PATCH /api/admin/catalog/fares
    // ======================================

    if (
      method === "PATCH" &&
      path === "catalog/fares"
    ) {
      const parsed = await parseBody(request);

      if (parsed.error) {
        return parsed.error;
      }

      return forwardToBackend(
        backend,
        "/transfer-catalog/admin/fares",
        "PATCH",
        authCookies,
        parsed.body,
      );
    }

    // ======================================
    // 8. ADD NEW LOCATION
    // POST /api/admin/catalog/locations
    // ======================================

    if (
      method === "POST" &&
      path === "catalog/locations"
    ) {
      const parsed = await parseBody(request);

      if (parsed.error) {
        return parsed.error;
      }

      return forwardToBackend(
        backend,
        "/transfer-catalog/admin/locations",
        "POST",
        authCookies,
        parsed.body,
      );
    }

    // ======================================
    // 9. UPDATE EXISTING LOCATION
    // PATCH /api/admin/catalog/locations/CDG
    // ======================================

    const locationMatch = path.match(
      /^catalog\/locations\/([A-Z][A-Z0-9_]{1,29})$/,
    );

    if (
      method === "PATCH" &&
      locationMatch
    ) {
      const parsed = await parseBody(request);

      if (parsed.error) {
        return parsed.error;
      }

      return forwardToBackend(
        backend,
        `/transfer-catalog/admin/locations/${locationMatch[1]}`,
        "PATCH",
        authCookies,
        parsed.body,
      );
    }

    // ======================================
    // 10. STAFF LOGOUT
    // POST /api/admin/logout
    // ======================================

    if (
      method === "POST" &&
      path === "logout"
    ) {
      const upstream = await fetch(
        `${backend}/api/auth/sign-out`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Origin: backend,
            Cookie: authCookies,
          },

          body: "{}",

          cache: "no-store",
          redirect: "manual",
          signal: AbortSignal.timeout(12000),
        },
      );

      if (!upstream.ok) {
        return json(
          {
            error:
              "Unable to sign out. Please try again.",
          },
          502,
        );
      }

      const result = json({
        success: true,
      });

      copyAuthCookies(result, upstream);

      return result;
    }

    // ======================================
    // UNKNOWN ADMIN ENDPOINT
    // ======================================

    return json(
      {
        error: "Admin endpoint not found.",
      },
      404,
    );
  } catch {
    return json(
      {
        error:
          "Unable to contact the backend.",
      },
      502,
    );
  }
}

// ==========================================
// NEXT.JS ROUTE HANDLERS
// ==========================================

export async function GET(
  request: NextRequest,
  context: Context,
) {
  return handle(request, context);
}

export async function POST(
  request: NextRequest,
  context: Context,
) {
  return handle(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: Context,
) {
  return handle(request, context);
}
