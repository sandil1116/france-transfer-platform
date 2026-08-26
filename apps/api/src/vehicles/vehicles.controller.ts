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

import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleStatusDto } from './dto/update-vehicle-status.dto';

@Controller('vehicles')
@UseGuards(AuthGuard)
@Roles(['ADMIN'])
export class VehiclesController {
  constructor(
    private readonly vehiclesService: VehiclesService,
  ) {}

  @Post()
  async createVehicle(
    @Body() dto: CreateVehicleDto,
  ) {
    return this.vehiclesService.create(dto);
  }

  @Get()
  async getVehicles() {
    return this.vehiclesService.findAll();
  }

  @Get(':id')
  async getVehicle(
    @Param('id') id: string,
  ) {
    return this.vehiclesService.findOne(id);
  }

  @Patch(':id/status')
  async updateVehicleStatus(
    @Param('id') id: string,
    @Body() dto: UpdateVehicleStatusDto,
  ) {
    return this.vehiclesService.updateStatus(
      id,
      dto.status,
    );
  }
}