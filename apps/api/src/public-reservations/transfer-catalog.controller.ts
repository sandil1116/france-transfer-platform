
import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";

import {
  AuthGuard,
  Roles,
  Session,
} from "@thallesp/nestjs-better-auth";

import { TransferCatalogService } from "./transfer-catalog.service";

// ==========================================
// PUBLIC READ-ONLY CATALOGUE
// ==========================================

@Controller("transfer-catalog")
export class TransferCatalogPublicController {
  constructor(
    private readonly catalog: TransferCatalogService,
  ) {}

  @Get()
  @Header("Cache-Control", "no-store")
  async getCatalog() {
    return this.catalog.getPublicCatalog();
  }
}

// ==========================================
// PROTECTED ADMIN CATALOGUE
// ==========================================

@Controller("transfer-catalog/admin")
@UseGuards(AuthGuard)
@Roles(["ADMIN"])
export class TransferCatalogAdminController {
  constructor(
    private readonly catalog: TransferCatalogService,
  ) {}

  @Get()
  async getAdminCatalog(
    @Session() session: unknown,
  ) {
    await this.catalog.requireActiveAdmin(session);

    return this.catalog.getAdminCatalog();
  }

  @Post("locations")
  async createLocation(
    @Session() session: unknown,
    @Body() body: unknown,
  ) {
    await this.catalog.requireActiveAdmin(session);

    return this.catalog.createLocation(body);
  }

  @Patch("locations/:code")
  async updateLocation(
    @Session() session: unknown,
    @Param("code") code: string,
    @Body() body: unknown,
  ) {
    await this.catalog.requireActiveAdmin(session);

    return this.catalog.updateLocation(code, body);
  }

  @Post("fares")
  async createFare(
    @Session() session: unknown,
    @Body() body: unknown,
  ) {
    await this.catalog.requireActiveAdmin(session);

    return this.catalog.createFare(body);
  }

  @Patch("fares")
  async updateFare(
    @Session() session: unknown,
    @Body() body: unknown,
  ) {
    const adminUserId =
      await this.catalog.requireActiveAdmin(session);

    return this.catalog.updateFare(
      body,
      adminUserId,
    );
  }
}
