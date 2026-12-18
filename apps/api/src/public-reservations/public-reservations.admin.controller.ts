
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Patch,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";

import { timingSafeEqual } from "node:crypto";

import { PublicReservationsService } from "./public-reservations.service";

@Controller("public-reservations/admin")
export class PublicReservationsAdminController {
  constructor(
    private readonly reservations: PublicReservationsService,
  ) {}

  // Verify a separate admin secret.
  // This secret must NEVER be sent by the browser.
  private authorize(secret?: string): void {
    const expected = process.env.RESERVATION_ADMIN_SECRET;

    if (
      !expected ||
      Buffer.byteLength(expected) < 32
    ) {
      throw new ServiceUnavailableException(
        "Admin access is not configured.",
      );
    }

    if (
      typeof secret !== "string" ||
      Buffer.byteLength(secret) !== Buffer.byteLength(expected) ||
      !timingSafeEqual(
        Buffer.from(secret),
        Buffer.from(expected),
      )
    ) {
      throw new UnauthorizedException(
        "Unauthorized admin request.",
      );
    }
  }

  // GET /public-reservations/admin
  // List the latest 100 reservation requests.
  @Get()
  async list(
    @Headers("x-vstransfer-admin-secret")
    secret?: string,
  ) {
    this.authorize(secret);

    return this.reservations.listForAdmin();
  }

  // PATCH /public-reservations/admin/:reference/status
  // Update the reservation status.
  @Patch(":reference/status")
  async updateStatus(
    @Param("reference") reference: string,
    @Body() body: unknown,
    @Headers("x-vstransfer-admin-secret")
    secret?: string,
  ) {
    this.authorize(secret);

    const value =
      body &&
      typeof body === "object" &&
      !Array.isArray(body)
        ? (body as { status?: unknown }).status
        : undefined;

    if (
      value !== "PENDING" &&
      value !== "CONFIRMED" &&
      value !== "CANCELLED"
    ) {
      throw new BadRequestException(
        "Status must be PENDING, CONFIRMED or CANCELLED.",
      );
    }

    return this.reservations.updateAdminStatus(
      reference,
      value,
    );
  }
}
