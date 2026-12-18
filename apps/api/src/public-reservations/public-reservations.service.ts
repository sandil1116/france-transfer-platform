
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";

import { randomBytes } from "node:crypto";

import { PrismaService } from "../prisma/prisma.service";

import {
  getFareCents,
  isLocation,
  isTripType,
} from "./transfer-fares";

// ==========================================
// TYPES
// ==========================================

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

type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED";

type NotificationDetails = {
  reference: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  comments: string;
  pickup: string;
  dropoff: string;
  tripType: string;
  adults: number;
  children: number;
  infants: number;
  fareCents: number;
  outbound: Journey;
  returnTrip: Journey | null;
};

// ==========================================
// VALIDATION HELPERS
// ==========================================

function objectValue(
  value: unknown,
  name: string,
): Data {
  if (
    value === null ||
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
  data: Data,
  key: string,
  maximum: number,
  required = false,
): string {
  const raw = data[key];

  if (raw === undefined || raw === null) {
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

  if (value.length > maximum) {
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
  data: Data,
  key: string,
  minimum: number,
  maximum: number,
): number {
  const value = data[key];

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
      .map((part) => [
        part.type,
        part.value,
      ]),
  );

  return {
    date:
      `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

function parseJourney(
  value: unknown,
  isReturn: boolean,
): Journey {
  const input = objectValue(
    value,
    isReturn ? "returnJourney" : "outbound",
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
      "Please enter a valid journey date and time.",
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

  if (isReturn) {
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
        "Invalid return departure details.",
      );
    }

    if (departureTime && !departureDate) {
      throw new BadRequestException(
        "Please enter a departure date with its time.",
      );
    }

    if (departureDate && departureDate < date) {
      throw new BadRequestException(
        "The departure date cannot be before the return pickup date.",
      );
    }

    if (
      departureDate === date &&
      departureTime &&
      departureTime <= time
    ) {
      throw new BadRequestException(
        "The flight departure must be after the return pickup.",
      );
    }

    journey.flightDepartureDate = departureDate;
    journey.flightDepartureTime = departureTime;
  }

  return journey;
}

// Prevent multiline user input from
// masquerading as another email field.
function emailField(value: string): string {
  return value.replace(/[\r\n]+/g, " ").trim();
}

function euros(cents: number): string {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(cents / 100);
}

// ==========================================
// PUBLIC RESERVATIONS SERVICE
// ==========================================

@Injectable()
export class PublicReservationsService {
  private readonly logger = new Logger(
    PublicReservationsService.name,
  );

  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ========================================
  // SAVE CUSTOMER RESERVATION
  // ========================================

  async create(payload: unknown) {
    const input = objectValue(
      payload,
      "Reservation",
    );

    // Basic spam honeypot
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

    // ROUTE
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

    // PASSENGERS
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

    const totalPassengers =
      adults + children + infants;

    if (totalPassengers > 24) {
      throw new BadRequestException(
        "Maximum 24 passengers per booking.",
      );
    }

    // OFFICIAL SERVER-SIDE PRICE
    const fareCents = getFareCents(
      pickup,
      dropoff,
      totalPassengers,
      tripType,
    );

    if (fareCents === null) {
      throw new BadRequestException(
        "No published fare for this route.",
      );
    }

    // CUSTOMER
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

    // JOURNEY DETAILS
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

    const currentParis = nowInParis();

    if (
      outbound.date < currentParis.date ||
      (
        outbound.date === currentParis.date &&
        outbound.time <= currentParis.time
      )
    ) {
      throw new BadRequestException(
        "Please choose a future travel date and time in France.",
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

    // UNIQUE BOOKING REFERENCE
    const reference =
      `VT-${randomBytes(8)
        .toString("hex")
        .toUpperCase()}`;

    // SAVE BEFORE SENDING EMAIL
    const reservation =
      await this.prisma.publicReservationRequest.create({
        data: {
          reference,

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

          outboundJourney: { ...outbound },

          ...(returnTrip
            ? {
                returnJourney: {
                  ...returnTrip,
                },
              }
            : {}),
        },
      });

    // ======================================
    // EMAIL THE COMPANY
    // ======================================

    const emailAccepted =
      await this.sendCompanyNotification({
        reference: reservation.reference,
        customerName,
        customerEmail,
        customerPhone,
        comments,
        pickup,
        dropoff,
        tripType,
        adults,
        children,
        infants,
        fareCents,
        outbound,
        returnTrip,
      });

    // The reservation is saved regardless
    // of whether the email provider accepts
    // the notification.
    return {
      status: "REQUEST_RECEIVED",
      reference: reservation.reference,
      fareCents: reservation.fareCents,
      currency: reservation.currency,
      companyEmailAccepted: emailAccepted,
    };
  }

  // ========================================
  // NOTIFY COMPANY BY EMAIL
  // ========================================

  private async sendCompanyNotification(
    details: NotificationDetails,
  ): Promise<boolean> {
    const apiKey = process.env.RESEND_API_KEY;

    const sender =
      process.env.RESEND_FROM_EMAIL;

    const recipient =
      process.env.RESERVATIONS_TO_EMAIL ||
      "vstransferparis@gmail.com";

    if (!apiKey || !sender) {
      this.logger.warn(
        `Email provider not configured. ` +
        `Reservation ${details.reference} was saved.`,
      );

      return false;
    }

    const outbound = details.outbound;
    const returnTrip = details.returnTrip;

    const lines = [
      "NEW VSTRANSFER RESERVATION REQUEST",
      "================================",
      "",
      `Reference: ${details.reference}`,
      "Status: PENDING - NOT CONFIRMED",
      "",
      "CUSTOMER DETAILS",
      "----------------",
      `Name: ${emailField(details.customerName)}`,
      `Email: ${details.customerEmail}`,
      `Mobile / WhatsApp: ${details.customerPhone}`,
      `Comments: ${emailField(details.comments) || "None"}`,
      "",
      "TRANSFER INFORMATION",
      "--------------------",
      `Pickup area: ${details.pickup}`,
      `Destination area: ${details.dropoff}`,
      `Journey: ${
        details.tripType === "bothWays"
          ? "BOTH WAYS"
          : "ONE WAY"
      }`,
      `Adults: ${details.adults}`,
      `Children: ${details.children}`,
      `Infants: ${details.infants}`,
      `Total passengers: ${
        details.adults +
        details.children +
        details.infants
      }`,
      `Official transfer fare: ${
        euros(details.fareCents)
      }`,
      "",
      "ARRIVAL / OUTBOUND DETAILS",
      "--------------------------",
      `Date: ${outbound.date}`,
      `Time (France): ${outbound.time}`,
      `Flight / Train Number: ${
        emailField(outbound.transportNumber) ||
        "Not provided"
      }`,
      `Coming From: ${
        emailField(outbound.transportFrom) ||
        "Not provided"
      }`,
      `Pickup location details: ${
        emailField(outbound.pickupDetails)
      }`,
      `Destination details: ${
        emailField(outbound.dropoffDetails)
      }`,
    ];

    if (returnTrip) {
      lines.push(
        "",
        "DEPARTURE / RETURN DETAILS",
        "--------------------------",
        `Return pickup date: ${returnTrip.date}`,
        `Return pickup time (France): ${returnTrip.time}`,
        `Departure Flight / Train: ${
          emailField(returnTrip.transportNumber) ||
          "Not provided"
        }`,
        `Travelling To: ${
          emailField(returnTrip.transportFrom) ||
          "Not provided"
        }`,
        `Flight / Train departure date: ${
          returnTrip.flightDepartureDate ||
          "Not provided"
        }`,
        `Flight / Train departure time: ${
          returnTrip.flightDepartureTime ||
          "Not provided"
        }`,
        `Return pickup details: ${
          emailField(returnTrip.pickupDetails)
        }`,
        `Return drop-off details: ${
          emailField(returnTrip.dropoffDetails)
        }`,
      );
    }

    lines.push(
      "",
      "NEXT ACTION",
      "-----------",
      "A company worker should review this request.",
      "Reply to this email to contact the customer.",
      "Confirm the reservation only after checking availability.",
      "",
      "No online payment has been collected.",
    );

    try {
      const response = await fetch(
        "https://api.resend.com/emails",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key":
              `vstransfer-${details.reference}`,
          },

          body: JSON.stringify({
            from: sender,
            to: [recipient],

            reply_to: details.customerEmail,

            subject:
              `New VsTransfer Booking - ${details.reference}`,

            text: lines.join("\n"),
          }),

          signal: AbortSignal.timeout(12000),
        },
      );

      if (!response.ok) {
        this.logger.warn(
          `Email provider rejected notification ` +
          `for ${details.reference}. ` +
          `HTTP ${response.status}`,
        );

        return false;
      }

      this.logger.log(
        `Email provider accepted notification ` +
        `for ${details.reference}`,
      );

      return true;
    } catch {
      this.logger.warn(
        `Email request failed for ${
          details.reference
        }. Reservation remains saved.`,
      );

      return false;
    }
  }

  // ========================================
  // ADMIN - LIST ALL RESERVATIONS
  // ========================================

  async listForAdmin() {
    return this.prisma.publicReservationRequest.findMany({
      orderBy: {
        createdAt: "desc",
      },

      take: 100,

      select: {
        id: true,
        reference: true,
        status: true,

        customerName: true,
        customerEmail: true,
        customerPhone: true,
        comments: true,

        pickupCode: true,
        dropoffCode: true,
        tripType: true,

        adults: true,
        children: true,
        infants: true,

        fareCents: true,
        currency: true,

        outboundJourney: true,
        returnJourney: true,

        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // ========================================
  // ADMIN - CHANGE RESERVATION STATUS
  // ========================================

  async updateAdminStatus(
    reference: string,
    status: ReservationStatus,
  ) {
    if (!/^VT-[A-F0-9]{16}$/.test(reference)) {
      throw new BadRequestException(
        "Invalid reservation reference.",
      );
    }

    const existing =
      await this.prisma.publicReservationRequest.findUnique({
        where: {
          reference,
        },
      });

    if (!existing) {
      throw new NotFoundException(
        "Reservation not found.",
      );
    }

    return this.prisma.publicReservationRequest.update({
      where: {
        reference,
      },

      data: {
        status,
      },

      select: {
        reference: true,
        status: true,
        customerName: true,
        customerEmail: true,
        updatedAt: true,
      },
    });
  }
}
