import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import {
  AuthGuard,
  Roles,
  Session,
} from '@thallesp/nestjs-better-auth';

import type { UserSession } from '@thallesp/nestjs-better-auth';

import { DriversService } from './drivers.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverStatusDto } from './dto/update-driver-status.dto';

@Controller('drivers')
@UseGuards(AuthGuard)
export class DriversController {
  constructor(
    private readonly driversService: DriversService,
  ) {}

  // DRIVER ROUTES

  @Get('me/bookings')
  @Roles(['DRIVER'])
  async getMyBookings(
    @Session() session: UserSession,
  ) {
    return this.driversService.findMyAssignedBookings(
      session.user.id,
    );
  }

  @Patch('me/bookings/:id/start')
  @Roles(['DRIVER'])
  async startTrip(
    @Session() session: UserSession,
    @Param('id') id: string,
  ) {
    return this.driversService.startTrip(
      session.user.id,
      id,
    );
  }

  @Patch('me/bookings/:id/complete')
  @Roles(['DRIVER'])
  async completeTrip(
    @Session() session: UserSession,
    @Param('id') id: string,
  ) {
    return this.driversService.completeTrip(
      session.user.id,
      id,
    );
  }

  // ADMIN ROUTES

  @Post()
  @Roles(['ADMIN'])
  async createDriver(
    @Body() dto: CreateDriverDto,
  ) {
    return this.driversService.create(dto);
  }

  @Get()
  @Roles(['ADMIN'])
  async getDrivers() {
    return this.driversService.findAll();
  }

  @Get(':id')
  @Roles(['ADMIN'])
  async getDriver(
    @Param('id') id: string,
  ) {
    return this.driversService.findOne(id);
  }

  @Patch(':id/status')
  @Roles(['ADMIN'])
  async updateDriverStatus(
    @Param('id') id: string,
    @Body() dto: UpdateDriverStatusDto,
  ) {
    return this.driversService.updateStatus(
      id,
      dto.status,
    );
  }
}