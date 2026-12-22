
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";

import { PrismaService } from "../prisma/prisma.service";

type Input = Record<string, unknown>;
type TripType = "oneWay" | "bothWays";

function asObject(value: unknown): Input {
  if (
    value === null ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new BadRequestException(
      "A JSON object is required.",
    );
  }

  return value as Input;
}

function requiredText(
  input: Input,
  key: string,
  maxLength: number,
): string {
  const value = input[key];

  if (typeof value !== "string") {
    throw new BadRequestException(
      `${key} must be text.`,
    );
  }

  const result = value.trim();

  if (!result || result.length > maxLength) {
    throw new BadRequestException(
      `Invalid ${key}.`,
    );
  }

  return result;
}

function optionalText(
  input: Input,
  key: string,
  maxLength: number,
): string | undefined {
  if (input[key] === undefined) {
    return undefined;
  }

  return requiredText(input, key, maxLength);
}

function integer(
  input: Input,
  key: string,
  min: number,
  max: number,
): number {
  const value = input[key];

  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  ) {
    throw new BadRequestException(
      `Invalid ${key}.`,
    );
  }

  return value;
}

function optionalInteger(
  input: Input,
  key: string,
  min: number,
  max: number,
): number | undefined {
  if (input[key] === undefined) {
    return undefined;
  }

  return integer(input, key, min, max);
}

function tripType(input: Input): TripType {
  if (
    input.tripType !== "oneWay" &&
    input.tripType !== "bothWays"
  ) {
    throw new BadRequestException(
      "tripType must be oneWay or bothWays.",
    );
  }

  return input.tripType;
}

function routeInput(input: Input) {
  const pickupCode = requiredText(
    input,
    "pickupCode",
    30,
  ).toUpperCase();

  const dropoffCode = requiredText(
    input,
    "dropoffCode",
    30,
  ).toUpperCase();

  if (
    !/^[A-Z][A-Z0-9_]{1,29}$/.test(pickupCode) ||
    !/^[A-Z][A-Z0-9_]{1,29}$/.test(dropoffCode) ||
    pickupCode === dropoffCode
  ) {
    throw new BadRequestException(
      "Invalid transfer route.",
    );
  }

  const passengerBracket = integer(
    input,
    "passengerBracket",
    3,
    24,
  );

  return {
    pickupCode,
    dropoffCode,
    tripType: tripType(input),
    passengerBracket,
  };
}

function isUniqueError(error: unknown): boolean {
  return (
    error !== null &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "P2002"
  );
}

@Injectable()
export class TransferCatalogService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // An additional database check makes sure
  // the account is still an active ADMIN.
  async requireActiveAdmin(
    session: unknown,
  ): Promise<string> {
    if (
      !session ||
      typeof session !== "object" ||
      !("user" in session)
    ) {
      throw new ForbiddenException(
        "Admin session required.",
      );
    }

    const sessionUser = session.user;

    if (
      !sessionUser ||
      typeof sessionUser !== "object" ||
      !("id" in sessionUser) ||
      typeof sessionUser.id !== "string"
    ) {
      throw new ForbiddenException(
        "Invalid admin session.",
      );
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: sessionUser.id,
      },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (
      !user ||
      !user.isActive ||
      user.role !== "ADMIN"
    ) {
      throw new ForbiddenException(
        "Active ADMIN access required.",
      );
    }

    return user.id;
  }

  // ========================================
  // PUBLIC CATALOGUE
  // ========================================

  async getPublicCatalog() {
    const [locations, fares] = await Promise.all([
      this.prisma.transferLocation.findMany({
        where: {
          isActive: true,
        },
        orderBy: [
          { pickupOrder: "asc" },
          { code: "asc" },
        ],
        select: {
          code: true,
          label: true,
          shortName: true,
          pickupOrder: true,
          dropoffOrder: true,
        },
      }),

      this.prisma.transferFare.findMany({
        where: {
          isActive: true,
          pickupLocation: {
            is: { isActive: true },
          },
          dropoffLocation: {
            is: { isActive: true },
          },
        },
        orderBy: [
          { pickupCode: "asc" },
          { dropoffCode: "asc" },
          { tripType: "asc" },
          { passengerBracket: "asc" },
        ],
        select: {
          pickupCode: true,
          dropoffCode: true,
          tripType: true,
          passengerBracket: true,
          fareCents: true,
          currency: true,
        },
      }),
    ]);

    // Only expose route/trip combinations that
    // contain all 22 official passenger brackets.
    // A partially entered new route must not
    // become publicly bookable by mistake.
    const bracketsByRoute =
      new Map<string, Set<number>>();

    for (const fare of fares) {
      const key = [
        fare.pickupCode,
        fare.dropoffCode,
        fare.tripType,
      ].join("|");

      const brackets =
        bracketsByRoute.get(key) ??
        new Set<number>();

      brackets.add(fare.passengerBracket);
      bracketsByRoute.set(key, brackets);
    }

    const requiredBrackets = [
      3,
      ...Array.from(
        { length: 21 },
        (_, index) => index + 4,
      ),
    ];

    const completeRoutes = new Set<string>();

    for (const [key, brackets] of bracketsByRoute) {
      if (
        requiredBrackets.every((bracket) =>
          brackets.has(bracket),
        )
      ) {
        completeRoutes.add(key);
      }
    }

    const publishedFares = fares.filter((fare) => {
      const key = [
        fare.pickupCode,
        fare.dropoffCode,
        fare.tripType,
      ].join("|");

      return completeRoutes.has(key);
    });

    return {
      currency: "EUR",
      locations,
      fares: publishedFares,
    };
  }

  // ========================================
  // ADMIN CATALOGUE
  // ========================================

  async getAdminCatalog() {
    const [locations, fares, recentChanges] =
      await Promise.all([
        this.prisma.transferLocation.findMany({
          orderBy: [
            { pickupOrder: "asc" },
            { code: "asc" },
          ],
        }),

        this.prisma.transferFare.findMany({
          orderBy: [
            { pickupCode: "asc" },
            { dropoffCode: "asc" },
            { tripType: "asc" },
            { passengerBracket: "asc" },
          ],
        }),

        this.prisma.transferFareAudit.findMany({
          orderBy: {
            changedAt: "desc",
          },
          take: 100,
        }),
      ]);

    return {
      locations,
      fares,
      recentChanges,
    };
  }

  // ========================================
  // ADD LOCATION
  // ========================================

  async createLocation(payload: unknown) {
    const input = asObject(payload);

    const code = requiredText(
      input,
      "code",
      30,
    ).toUpperCase();

    if (!/^[A-Z][A-Z0-9_]{1,29}$/.test(code)) {
      throw new BadRequestException(
        "Location code must contain 2-30 uppercase letters, digits or underscores.",
      );
    }

    const label = requiredText(
      input,
      "label",
      120,
    );

    const shortName = requiredText(
      input,
      "shortName",
      70,
    );

    const pickupOrder =
      optionalInteger(
        input,
        "pickupOrder",
        0,
        10000,
      ) ?? 100;

    const dropoffOrder =
      optionalInteger(
        input,
        "dropoffOrder",
        0,
        10000,
      ) ?? 100;

    try {
      return await this.prisma.transferLocation.create({
        data: {
          code,
          label,
          shortName,
          pickupOrder,
          dropoffOrder,
          isActive: false,
        },
      });
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException(
          "That location code already exists.",
        );
      }

      throw error;
    }
  }

  // ========================================
  // EDIT LOCATION
  // ========================================

  async updateLocation(
    code: string,
    payload: unknown,
  ) {
    const input = asObject(payload);

    const normalized = code.trim().toUpperCase();

    const current =
      await this.prisma.transferLocation.findUnique({
        where: { code: normalized },
      });

    if (!current) {
      throw new NotFoundException(
        "Location not found.",
      );
    }

    const data: {
      label?: string;
      shortName?: string;
      pickupOrder?: number;
      dropoffOrder?: number;
      isActive?: boolean;
    } = {};

    const label = optionalText(
      input,
      "label",
      120,
    );

    const shortName = optionalText(
      input,
      "shortName",
      70,
    );

    const pickupOrder = optionalInteger(
      input,
      "pickupOrder",
      0,
      10000,
    );

    const dropoffOrder = optionalInteger(
      input,
      "dropoffOrder",
      0,
      10000,
    );

    if (label !== undefined) {
      data.label = label;
    }

    if (shortName !== undefined) {
      data.shortName = shortName;
    }

    if (pickupOrder !== undefined) {
      data.pickupOrder = pickupOrder;
    }

    if (dropoffOrder !== undefined) {
      data.dropoffOrder = dropoffOrder;
    }

    if (input.isActive !== undefined) {
      if (typeof input.isActive !== "boolean") {
        throw new BadRequestException(
          "isActive must be true or false.",
        );
      }

      data.isActive = input.isActive;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        "No location changes provided.",
      );
    }

    return this.prisma.transferLocation.update({
      where: { code: normalized },
      data,
    });
  }

  // ========================================
  // ADD A MISSING FARE
  // ========================================

  async createFare(payload: unknown) {
    const input = asObject(payload);
    const route = routeInput(input);

    const fareCents = integer(
      input,
      "fareCents",
      1,
      10000000,
    );

    const matchingLocations =
      await this.prisma.transferLocation.count({
        where: {
          code: {
            in: [
              route.pickupCode,
              route.dropoffCode,
            ],
          },
        },
      });

    if (matchingLocations !== 2) {
      throw new BadRequestException(
        "Both route locations must exist.",
      );
    }

    try {
      return await this.prisma.transferFare.create({
        data: {
          ...route,
          fareCents,
          currency: "EUR",
          isActive: true,
        },
      });
    } catch (error) {
      if (isUniqueError(error)) {
        throw new ConflictException(
          "This fare already exists. Edit it instead.",
        );
      }

      throw error;
    }
  }

  // ========================================
  // UPDATE AN EXISTING FARE WITH AUDIT
  // ========================================

  async updateFare(
    payload: unknown,
    adminUserId: string,
  ) {
    const input = asObject(payload);
    const route = routeInput(input);

    const expectedFareCents = integer(
      input,
      "expectedFareCents",
      1,
      10000000,
    );

    const newFareCents = integer(
      input,
      "newFareCents",
      1,
      10000000,
    );

    if (expectedFareCents === newFareCents) {
      throw new BadRequestException(
        "The new price is unchanged.",
      );
    }

    // Update and audit in a single transaction.
    // If two admins edit the same fare,
    // the stale update is rejected.
    return this.prisma.$transaction(async (tx) => {
      const result =
        await tx.transferFare.updateMany({
          where: {
            ...route,
            fareCents: expectedFareCents,
          },
          data: {
            fareCents: newFareCents,
          },
        });

      if (result.count !== 1) {
        throw new ConflictException(
          "Price changed or fare not found. Refresh the catalogue and try again.",
        );
      }

      await tx.transferFareAudit.create({
        data: {
          ...route,
          oldFareCents: expectedFareCents,
          newFareCents,
          changedByUserId: adminUserId,
        },
      });

      return tx.transferFare.findFirstOrThrow({
        where: route,
      });
    });
  }
}
