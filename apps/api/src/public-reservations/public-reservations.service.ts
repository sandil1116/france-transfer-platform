
import {
  BadRequestException,
  Injectable,
} from "@nestjs/common";

import { randomBytes } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service";

import {
  getFareCents,
  isLocation,
  isTripType,
} from "./transfer-fares";

type Data = Record<string, unknown>;

type Journey = {
  date: string;
  time: string;
  transportNumber: string;
  transportFrom: string;
  pickupDetails: string;
  dropoffDetails: string;
  flightDepartureDate?: string;
  flightDepartureTime?: string;
};

// ==========================================
// VALIDATION HELPERS
// ==========================================

function objectValue(
  value: unknown,
  name: string,
): Data {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new BadRequestException(
      `${name} must be an object.`,
    );
  }

  return value as Data;
}

function textValue(
  object: Data,
  key: string,
  maxLength: number,
  required = false,
): string {
  const raw = object[key];

  if (
    raw === undefined ||
    raw === null
  ) {
    if (required) {
      throw new BadRequestException(
        `${key} is required.`,
      );
    }

    return "";
  }

  if (typeof raw !== "string") {
    throw new BadRequestException(
      `${key} must be text.`,
    );
  }

  const value = raw.trim();

  if (value.length > maxLength) {
    throw new BadRequestException(
      `${key} is too long.`,
    );
  }

  if (required && !value) {
    throw new BadRequestException(
      `${key} is required.`,
    );
  }

  return value;
}

function integerValue(
  object: Data,
  key: string,
  minimum: number,
  maximum: number,
): number {
  const value = object[key];

  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new BadRequestException(
      `Invalid ${key}.`,
    );
  }

  return value;
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(
    `${value}T00:00:00.000Z`,
  );

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function validTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(
    value,
  );
}

function nowInParis(): {
  date: string;
  time: string;
} {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date())
      .map((part) => [part.type, part.value]),
  );

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

// ==========================================
// JOURNEY VALIDATION
// ==========================================

function parseJourney(
  value: unknown,
  returnJourney: boolean,
): Journey {
  const input = objectValue(
    value,
    returnJourney
      ? "returnJourney"
      : "outbound",
  );

  const date = textValue(
    input,
    "date",
    10,
    true,
  );

  const time = textValue(
    input,
    "time",
    5,
    true,
  );

  if (!validDate(date) || !validTime(time)) {
    throw new BadRequestException(
      "Please provide a valid journey date and time.",
    );
  }

  const journey: Journey = {
    date,
    time,
    transportNumber: textValue(
      input,
      "transportNumber",
      50,
    ),
    transportFrom: textValue(
      input,
      "transportFrom",
      120,
    ),
    pickupDetails: textValue(
      input,
      "pickupDetails",
      250,
      true,
    ),
    dropoffDetails: textValue(
      input,
      "dropoffDetails",
      250,
      true,
    ),
  };

  if (returnJourney) {
    const departureDate = textValue(
      input,
      "flightDepartureDate",
      10,
    );

    const departureTime = textValue(
      input,
      "flightDepartureTime",
      5,
    );

    if (
      (departureDate &&
        !validDate(departureDate)) ||
      (departureTime &&
        !validTime(departureTime))
    ) {
      throw new BadRequestException(
        "Invalid departure flight or train details.",
      );
    }

    if (departureTime && !departureDate) {
      throw new BadRequestException(
        "Please enter the departure date with its time.",
      );
    }

    if (departureDate && departureDate < date) {
      throw new BadRequestException(
        "Flight departure cannot precede return pickup.",
      );
    }

    if (
      departureDate === date &&
      departureTime &&
      departureTime <= time
    ) {
      throw new BadRequestException(
        "Flight departure must be after return pickup.",
      );
    }

    journey.flightDepartureDate = departureDate;
    journey.flightDepartureTime = departureTime;
  }

  return journey;
}

// ==========================================
// DATABASE SERVICE
// ==========================================

@Injectable()
export class PublicReservationsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  async create(payload: unknown) {
    const input = objectValue(
      payload,
      "Reservation",
    );

    // Hidden form field used to reject basic bots.
    const website = textValue(
      input,
      "website",
      200,
    );

    if (website) {
      throw new BadRequestException(
        "Invalid reservation request.",
      );
    }

    // -------------------------------
    // ROUTE AND TRIP TYPE
    // -------------------------------

    const pickup = textValue(
      input,
      "pickup",
      30,
      true,
    );

    const dropoff = textValue(
      input,
      "dropoff",
      30,
      true,
    );

    const tripType = textValue(
      input,
      "tripType",
      30,
      true,
    );

    if (
      !isLocation(pickup) ||
      !isLocation(dropoff) ||
      !isTripType(tripType) ||
      pickup === dropoff
    ) {
      throw new BadRequestException(
        "Invalid transfer route.",
      );
    }

    // -------------------------------
    // PASSENGERS
    // -------------------------------

    const adults = integerValue(
      input,
      "adults",
      1,
      24,
    );

    const children = integerValue(
      input,
      "children",
      0,
      24,
    );

    const infants = integerValue(
      input,
      "infants",
      0,
      24,
    );

    const passengerCount =
      adults + children + infants;

    if (passengerCount > 24) {
      throw new BadRequestException(
        "Maximum 24 passengers per reservation.",
      );
    }

    // -------------------------------
    // SERVER-SIDE OFFICIAL FARE
    // -------------------------------

    const fareCents = getFareCents(
      pickup,
      dropoff,
      passengerCount,
      tripType,
    );

    if (fareCents === null) {
      throw new BadRequestException(
        "No published fare for this transfer.",
      );
    }

    // -------------------------------
    // CUSTOMER DETAILS
    // -------------------------------

    const contact = objectValue(
      input.contact,
      "contact",
    );

    const customerName = textValue(
      contact,
      "fullName",
      100,
      true,
    );

    const customerEmail = textValue(
      contact,
      "email",
      254,
      true,
    ).toLowerCase();

    const customerPhone = textValue(
      contact,
      "phone",
      35,
      true,
    );

    const comments = textValue(
      contact,
      "comments",
      2000,
    );

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        customerEmail,
      )
    ) {
      throw new BadRequestException(
        "Please enter a valid email address.",
      );
    }

    if (
      !/^[+()\d\s.-]{6,35}$/.test(
        customerPhone,
      )
    ) {
      throw new BadRequestException(
        "Please enter a valid phone number.",
      );
    }

    // -------------------------------
    // JOURNEY DETAILS
    // -------------------------------

    const outbound = parseJourney(
      input.outbound,
      false,
    );

    const returnTrip =
      tripType === "bothWays"
        ? parseJourney(
            input.returnJourney,
            true,
          )
        : null;

    const parisNow = nowInParis();

    if (
      outbound.date < parisNow.date ||
      (
        outbound.date === parisNow.date &&
        outbound.time <= parisNow.time
      )
    ) {
      throw new BadRequestException(
        "Please select a future journey date and time in France.",
      );
    }

    if (
      returnTrip &&
      (
        returnTrip.date < outbound.date ||
        (
          returnTrip.date === outbound.date &&
          returnTrip.time <= outbound.time
        )
      )
    ) {
      throw new BadRequestException(
        "Return pickup must be after outbound pickup.",
      );
    }

    // -------------------------------
    // GENERATE REFERENCE
    // -------------------------------

    const reference =
      `VT-${randomBytes(8)
        .toString("hex")
        .toUpperCase()}`;

    // -------------------------------
    // SAVE TO POSTGRESQL
    // -------------------------------

    const reservation =
      await this.prisma.publicReservationRequest.create({
        data: {
          reference,

          // PENDING is the database default.

          customerName,
          customerEmail,
          customerPhone,
          comments: comments || null,

          pickupCode: pickup,
          dropoffCode: dropoff,
          tripType,

          adults,
          children,
          infants,

          fareCents,
          currency: "EUR",

          outboundJourney: outbound,

          ...(returnTrip
            ? { returnJourney: returnTrip }
            : {}),
        },
      });

    // Only return success once Prisma succeeds.
    return {
      status: "REQUEST_RECEIVED",
      reference: reservation.reference,
      fareCents: reservation.fareCents,
      currency: reservation.currency,
    };
  }
}
