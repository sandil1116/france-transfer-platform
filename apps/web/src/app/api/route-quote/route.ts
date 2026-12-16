
export async function POST(request: Request) {
  let body: Record<string, unknown>;

  try {
    body = await request.json();

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json(
        { message: "Invalid request body" },
        { status: 400 }
      );
    }
  } catch {
    return Response.json(
      { message: "Invalid JSON request" },
      { status: 400 }
    );
  }

  const requiredFields = [
    "serviceType",
    "pickupAddress",
    "dropoffAddress",
    "pickupDateTime",
  ];

  for (const field of requiredFields) {
    if (
      typeof body[field] !== "string" ||
      !(body[field] as string).trim()
    ) {
      return Response.json(
        { message: `Missing or invalid ${field}` },
        { status: 400 }
      );
    }
  }

  const apiUrl =
    process.env.API_BASE_URL ?? "http://localhost:4000";

  try {
    const response = await fetch(
      `${apiUrl.replace(/\/$/, "")}/pricing/route-quote`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          serviceType: body.serviceType,
          pickupAddress: body.pickupAddress,
          dropoffAddress: body.dropoffAddress,
          pickupDateTime: body.pickupDateTime,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      }
    );

    const result = await response.json().catch(() => null);

    if (!response.ok) {
      return Response.json(
        response.status < 500 && result
          ? result
          : { message: "Unable to calculate quote" },
        { status: response.status }
      );
    }

    return Response.json(result);
  } catch {
    return Response.json(
      { message: "Pricing service is unavailable" },
      { status: 502 }
    );
  }
}
