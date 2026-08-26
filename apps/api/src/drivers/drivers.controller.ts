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
} from '@thallesp/nestjs-better-auth';

import { DriversService } from './drivers.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { UpdateDriverStatusDto } from './dto/update-driver-status.dto';

@Controller('drivers')
@UseGuards(AuthGuard)
@Roles(['ADMIN'])
export class DriversController {
  constructor(
    private readonly driversService: DriversService,
  ) {}

  @Post()
  async createDriver(
    @Body() dto: CreateDriverDto,
  ) {
    return this.driversService.create(dto);
  }

  @Get()
  async getDrivers() {
    return this.driversService.findAll();
  }

  @Get(':id')
  async getDriver(
    @Param('id') id: string,
  ) {
    return this.driversService.findOne(id);
  }

  @Patch(':id/status')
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