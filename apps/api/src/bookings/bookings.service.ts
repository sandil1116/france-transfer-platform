import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { MapsService } from '../maps/maps.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pricingService: PricingService,
    private readonly mapsService: MapsService,
  ) {}

  // Create a new booking
  async create(userId: string, dto: CreateBookingDto) {
    const customer = await this.prisma.customer.findUnique({
      where: {
        userId,
      },
    });

    if (!customer) {
      throw new NotFoundException('Customer profile not found');
    }

    // Calculate real driving distance and duration
    // using Google Routes API
    const {
      distanceKm,
      durationMinutes,
    } = await this.mapsService.getDrivingRoute(
      dto.pickupAddress,
      dto.dropoffAddress,
    );

    // Calculate fare using the real driving distance
    const quote = await this.pricingService.calculateQuote({
      serviceType: dto.serviceType,
      distanceKm,
      pickupDateTime: dto.pickupDateTime,
    });

    const reference = this.generateBookingReference();

    return this.prisma.booking.create({
      data: {
        reference,
        customerId: customer.id,

        serviceType: dto.serviceType,
        distanceKm,
        durationMinutes,

        pickupAddress: dto.pickupAddress,
        dropoffAddress: dto.dropoffAddress,
        pickupDateTime: new Date(dto.pickupDateTime),

        flightNumber: dto.flightNumber,
        passengerCount: dto.passengerCount,
        luggageCount: dto.luggageCount ?? 0,
        specialRequests: dto.specialRequests,

        status: 'PENDING',

        totalAmount: quote.totalAmount,
        currency: quote.currency,
      },
    });
  }

  // Get all bookings belonging to the logged-in customer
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

  // Get one booking belonging to the logged-in customer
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

  // Cancel a booking belonging to the logged-in customer
  async cancelBooking(userId: string, bookingId: string) {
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

    if (booking.status === 'CANCELLED') {
      throw new BadRequestException(
        'Booking is already cancelled',
      );
    }

    if (booking.status === 'COMPLETED') {
      throw new BadRequestException(
        'Completed bookings cannot be cancelled',
      );
    }

    if (booking.status === 'IN_PROGRESS') {
      throw new BadRequestException(
        'Bookings in progress cannot be cancelled',
      );
    }

    return this.prisma.booking.update({
      where: {
        id: booking.id,
      },
      data: {
        status: 'CANCELLED',
      },
    });
  }

  // Generate a unique-looking customer booking reference
  private generateBookingReference(): string {
    const timestamp = Date.now()
      .toString(36)
      .toUpperCase();

    const random = Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase();

    return `FT-${timestamp}-${random}`;
  }
}