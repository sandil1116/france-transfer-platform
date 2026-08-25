import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateBookingDto) {
    const customer = await this.prisma.customer.findUnique({
      where: {
        userId,
      },
    });

    if (!customer) {
      throw new NotFoundException('Customer profile not found');
    }

    const reference = this.generateBookingReference();

    return this.prisma.booking.create({
      data: {
        reference,
        customerId: customer.id,

        pickupAddress: dto.pickupAddress,
        dropoffAddress: dto.dropoffAddress,
        pickupDateTime: new Date(dto.pickupDateTime),

        flightNumber: dto.flightNumber,
        passengerCount: dto.passengerCount,
        luggageCount: dto.luggageCount ?? 0,
        specialRequests: dto.specialRequests,

        status: 'PENDING',
      },
    });
  }

  async findMyBookings(userId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: {
        userId,
      },
    });

    if (!customer) {
      throw new NotFoundException('Customer profile not found');
    }

    return this.prisma.booking.findMany({
      where: {
        customerId: customer.id,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }


  async findOne(userId: string, bookingId: string) {
  const customer = await this.prisma.customer.findUnique({
    where: {
      userId,
    },
  });

  if (!customer) {
    throw new NotFoundException('Customer profile not found');
  }

  const booking = await this.prisma.booking.findFirst({
    where: {
      id: bookingId,
      customerId: customer.id,
    },
  });

  if (!booking) {
    throw new NotFoundException('Booking not found');
  }

  return booking;
}

  private generateBookingReference(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();

    return `FT-${timestamp}-${random}`;
  } 
}