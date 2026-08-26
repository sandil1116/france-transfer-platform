import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { VehicleStatus } from '../generated/prisma/enums';

@Injectable()
export class VehiclesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateVehicleDto) {
    const existingVehicle = await this.prisma.vehicle.findUnique({
      where: {
        registration: dto.registration,
      },
    });

    if (existingVehicle) {
      throw new BadRequestException(
        'A vehicle with this registration already exists',
      );
    }

    return this.prisma.vehicle.create({
      data: {
        registration: dto.registration,
        make: dto.make,
        model: dto.model,
        year: dto.year,
        passengerCapacity: dto.passengerCapacity,
        luggageCapacity: dto.luggageCapacity,
        status: 'AVAILABLE',
      },
    });
  }

  async findAll() {
    return this.prisma.vehicle.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(vehicleId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: {
        id: vehicleId,
      },
      include: {
        bookings: {
          orderBy: {
            pickupDateTime: 'desc',
          },
        },
      },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return vehicle;
  }

  async updateStatus(
    vehicleId: string,
    status: VehicleStatus,
  ) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: {
        id: vehicleId,
      },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehicle not found');
    }

    return this.prisma.vehicle.update({
      where: {
        id: vehicleId,
      },
      data: {
        status,
      },
    });
  }
}