
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";

import { timingSafeEqual } from "node:crypto";

import { PublicReservationsService } from "./public-reservations.service";

@Controller("public-reservations")
export class PublicReservationsController {
  constructor(
    private readonly reservations:
      PublicReservationsService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() body: unknown,
    @Headers("x-vstransfer-secret")
    suppliedSecret?: string,
  ) {
    const expectedSecret =
      process.env.RESERVATION_API_SECRET;

    if (
      !expectedSecret ||
      expectedSecret.length < 32
    ) {
      throw new ServiceUnavailableException(
        "Reservation service is not configured.",
      );
    }

    if (
      typeof suppliedSecret !== "string" ||
      Buffer.byteLength(suppliedSecret) !==
        Buffer.byteLength(expectedSecret) ||
      !timingSafeEqual(
        Buffer.from(suppliedSecret),
        Buffer.from(expectedSecret),
      )
    ) {
      throw new UnauthorizedException(
        "Unauthorized reservation request.",
      );
    }

    return this.reservations.create(body);
  }
}
