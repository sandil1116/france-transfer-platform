
import { Module } from "@nestjs/common";

import { PrismaModule } from "../prisma/prisma.module";

import { PublicReservationsController } from "./public-reservations.controller";

import { PublicReservationsService } from "./public-reservations.service";

@Module({
  imports: [PrismaModule],
  controllers: [PublicReservationsController],
  providers: [PublicReservationsService],
})
export class PublicReservationsModule {}
