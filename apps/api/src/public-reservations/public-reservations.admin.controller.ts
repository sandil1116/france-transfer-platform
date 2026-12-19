
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  UseGuards,
} from "@nestjs/common";

import {
  AuthGuard,
  Roles,
  Session,
  type UserSession,
} from "@thallesp/nestjs-better-auth";

import { PrismaService } from "../prisma/prisma.service";

type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED";

@Controller("public-reservations/admin")
@UseGuards(AuthGuard)
@Roles(["ADMIN"])
export class PublicReservationsAdminController {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // Recheck the database, not just the
  // role stored in the authentication session.
  private async verifyAdmin(session: UserSession) {
    const userId = session?.user?.id;

    if (!userId) {
      throw new ForbiddenException(
        "Admin session required.",
      );
    }

    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
      },
    });

    if (
      !user ||
      user.role !== "ADMIN" ||
      !user.isActive
    ) {
      throw new ForbiddenException(
        "This account is not authorized.",
      );
    }

    return user;
  }

  // ==========================================
  // GET /public-reservations/admin/me
  //
  // Checks whether a staff member is
  // signed in with an active ADMIN account.
  // ==========================================

  @Get("me")
  async me(
    @Session() session: UserSession,
  ) {
    const user = await this.verifyAdmin(session);

    return {
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  // ==========================================
  // GET /public-reservations/admin
  //
  // Retrieves latest 100 requests.
  // ==========================================

  @Get()
  async list(
    @Session() session: UserSession,
  ) {
    await this.verifyAdmin(session);

    const reservations =
      await this.prisma.publicReservationRequest.findMany({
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

    return {
      reservations,
      limit: 100,
    };
  }

  // ==========================================
  // PATCH /public-reservations/admin/:reference/status
  //
  // Staff confirm or cancel a request.
  // ==========================================

  @Patch(":reference/status")
  async updateStatus(
    @Param("reference") reference: string,
    @Body() body: unknown,
    @Session() session: UserSession,
  ) {
    await this.verifyAdmin(session);

    if (
      !/^VT-[A-F0-9]{16}$/.test(reference)
    ) {
      throw new BadRequestException(
        "Invalid reservation reference.",
      );
    }

    const input =
      body !== null &&
      typeof body === "object" &&
      !Array.isArray(body)
        ? body as Record<string, unknown>
        : {};

    const status = input.status;

    if (
      status !== "PENDING" &&
      status !== "CONFIRMED" &&
      status !== "CANCELLED"
    ) {
      throw new BadRequestException(
        "Invalid reservation status.",
      );
    }

    const newStatus: ReservationStatus = status;

    const existing =
      await this.prisma.publicReservationRequest.findUnique({
        where: {
          reference,
        },
        select: {
          id: true,
        },
      });

    if (!existing) {
      throw new NotFoundException(
        "Reservation not found.",
      );
    }

    const updated =
      await this.prisma.publicReservationRequest.update({
        where: {
          reference,
        },

        data: {
          status: newStatus,
        },

        select: {
          reference: true,
          status: true,
          updatedAt: true,
        },
      });

    return {
      success: true,
      reservation: updated,
    };
  }
}