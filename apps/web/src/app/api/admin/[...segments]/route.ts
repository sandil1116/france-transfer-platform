
import {
  NextRequest,
  NextResponse,
} from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{
    segments: string[];
  }>;
};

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
    (
      process.env.NODE_ENV === "development"
        ? "http://localhost:4000"
        : ""
    );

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

// Forward only Better Auth cookies.
// Do not forward unrelated application cookies.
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

// Copy Better Auth's HttpOnly cookies back
// to the Next.js website domain.
function copyAuthCookies(
  target: NextResponse,
  upstream: Response,
): void {
  for (
    const rawCookie of
    upstream.headers.getSetCookie()
  ) {
    if (
      !/^(?:__Secure-|__Host-)?better-auth\./.test(
        rawCookie,
      )
    ) {
      continue;
    }

    // Do not attach the backend domain to
    // cookies being issued by the frontend.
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

async function readJson(
  response: Response,
): Promise<Record<string, unknown>> {
  const value: unknown =
    await response.json().catch(() => null);

  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return {};
}

function errorText(
  value: Record<string, unknown>,
): string {
  if (typeof value.message === "string") {
    return value.message;
  }

  if (typeof value.error === "string") {
    return value.error;
  }

  return "Request could not be completed.";
}

function validOrigin(request: NextRequest) {
  return (
    request.headers.get("origin") ===
    request.nextUrl.origin
  );
}

async function handle(
  request: NextRequest,
  context: Context,
) {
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
    // ADMIN SIGN IN
    // POST /api/admin/login
    // ======================================

    if (method === "POST" && path === "login") {
      const contentType =
        request.headers.get("content-type") ?? "";

      if (!contentType.includes("application/json")) {
        return json(
          { error: "JSON required." },
          415,
        );
      }

      const raw = await request.text();

      if (raw.length > 4000) {
        return json(
          { error: "Invalid request size." },
          413,
        );
      }

      let body: Record<string, unknown>;

      try {
        const parsed: unknown = JSON.parse(raw);

        if (
          !parsed ||
          typeof parsed !== "object" ||
          Array.isArray(parsed)
        ) {
          return json(
            { error: "Invalid login data." },
            400,
          );
        }

        body = parsed as Record<string, unknown>;
      } catch {
        return json(
          { error: "Invalid login data." },
          400,
        );
      }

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
          { error: "Enter a valid email and password." },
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
        !cookieHeader.includes("session_token=")
      ) {
        return json(
          {
            error:
              "The authentication server did not issue a session cookie.",
          },
          502,
        );
      }

      // Do not grant access merely because
      // the email/password combination worked.
      // Check the protected ADMIN endpoint.
      const roleCheck = await fetch(
        `${backend}/public-reservations/admin/me`,
        {
          headers: {
            Cookie: cookieHeader,
          },
          cache: "no-store",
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
        user: sessionData.user ?? null,
      });

      copyAuthCookies(
        result,
        signInResponse,
      );

      return result;
    }

    // ======================================
    // PROTECTED OPERATIONS
    // ======================================

    const authCookies =
      getAuthCookies(request);

    if (!authCookies) {
      return json(
        { error: "Please sign in." },
        401,
      );
    }

    // ADMIN SESSION
    // GET /api/admin/session

    if (method === "GET" && path === "session") {
      const upstream = await fetch(
        `${backend}/public-reservations/admin/me`,
        {
          headers: {
            Cookie: authCookies,
          },
          cache: "no-store",
          signal: AbortSignal.timeout(12000),
        },
      );

      if (!upstream.ok) {
        return json(
          { error: "Admin login required." },
          401,
        );
      }

      const result = json(
        await readJson(upstream),
      );

      copyAuthCookies(result, upstream);
      return result;
    }

    // LIST RESERVATIONS
    // GET /api/admin/reservations

    if (
      method === "GET" &&
      path === "reservations"
    ) {
      const upstream = await fetch(
        `${backend}/public-reservations/admin`,
        {
          headers: {
            Cookie: authCookies,
          },
          cache: "no-store",
          signal: AbortSignal.timeout(12000),
        },
      );

      if (!upstream.ok) {
        return json(
          { error: "Admin access denied." },
          upstream.status === 403 ? 403 : 401,
        );
      }

      const result = json(
        await readJson(upstream),
      );

      copyAuthCookies(result, upstream);
      return result;
    }

    // UPDATE RESERVATION STATUS
    // PATCH /api/admin/reservations/VT-.../status

    const statusMatch = path.match(
      /^reservations\/(VT-[A-F0-9]{16})\/status$/,
    );

    if (
      method === "PATCH" &&
      statusMatch
    ) {
      const parsed: unknown =
        await request.json().catch(() => null);

      const body =
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
          ? parsed as Record<string, unknown>
          : {};

      const status = body.status;

      if (
        status !== "PENDING" &&
        status !== "CONFIRMED" &&
        status !== "CANCELLED"
      ) {
        return json(
          { error: "Invalid status." },
          400,
        );
      }

      const upstream = await fetch(
        `${backend}/public-reservations/admin/${statusMatch[1]}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Origin: backend,
            Cookie: authCookies,
          },
          body: JSON.stringify({ status }),
          cache: "no-store",
          signal: AbortSignal.timeout(12000),
        },
      );

      const data = await readJson(upstream);

      if (!upstream.ok) {
        return json(
          { error: errorText(data) },
          upstream.status,
        );
      }

      const result = json(data);

      copyAuthCookies(result, upstream);
      return result;
    }

    // SIGN OUT
    // POST /api/admin/logout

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

    return json(
      { error: "Admin endpoint not found." },
      404,
    );
  } catch {
    return json(
      {
        error:
          "Unable to contact the authentication server.",
      },
      502,
    );
  }
}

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