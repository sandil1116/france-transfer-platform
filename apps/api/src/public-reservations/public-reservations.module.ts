
import { Module } from "@nestjs/common";

import { PrismaModule } from "../prisma/prisma.module";

import { PublicReservationsController } from "./public-reservations.controller";

import { PublicReservationsAdminController } from "./public-reservations.admin.controller";

import { PublicReservationsService } from "./public-reservations.service";

import {
  TransferCatalogPublicController,
  TransferCatalogAdminController,
} from "./transfer-catalog.controller";

import { TransferCatalogService } from "./transfer-catalog.service";

@Module({
  imports: [PrismaModule],

  controllers: [
    PublicReservationsController,
    PublicReservationsAdminController,
    TransferCatalogPublicController,
    TransferCatalogAdminController,
  ],

  providers: [
    PublicReservationsService,
    TransferCatalogService,
  ],
})
export class PublicReservationsModule {}
