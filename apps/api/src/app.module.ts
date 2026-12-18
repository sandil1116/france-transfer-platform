
import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuthModule } from "@thallesp/nestjs-better-auth";

import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { PrismaModule } from "./prisma/prisma.module";
import { HealthModule } from "./health/health.module";
import { auth } from "./auth/auth";
import { AccountModule } from "./account/account.module";
import { BookingsModule } from "./bookings/bookings.module";
import { AdminModule } from "./admin/admin.module";
import { DriversModule } from "./drivers/drivers.module";
import { VehiclesModule } from "./vehicles/vehicles.module";
import { PricingModule } from "./pricing/pricing.module";
import { MapsModule } from "./maps/maps.module";
import { PaymentsModule } from "./payments/payments.module";

import { PublicReservationsModule } from "./public-reservations/public-reservations.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    PrismaModule,

    AuthModule.forRoot({
      auth,
      disableGlobalAuthGuard: true,
    }),

    HealthModule,
    AccountModule,
    BookingsModule,
    AdminModule,
    DriversModule,
    VehiclesModule,
    PricingModule,
    MapsModule,
    PaymentsModule,

    // New public, no-payment reservation requests
    PublicReservationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
