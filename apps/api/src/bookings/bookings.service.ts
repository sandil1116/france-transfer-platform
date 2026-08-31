import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // Create a booking using a previously generated quote
  async create(userId: string, dto: CreateBookingDto) {
  const customer = await this.prisma.customer.findUnique({
    where: {
      userId,
    },
  });

  if (!customer) {
    throw new NotFoundException(
      'Customer profile not found',
    );
  }

  const quote = await this.prisma.quote.findUnique({
    where: {
      id: dto.quoteId,
    },
  });

  if (!quote) {
    throw new NotFoundException(
      'Quote not found',
    );
  }

  if (quote.expiresAt <= new Date()) {
    throw new BadRequestException(
      'Quote has expired. Please request a new quote.',
    );
  }

  // Check whether this quote has already created a booking
  const existingBooking =
    await this.prisma.booking.findUnique({
      where: {
        quoteId: quote.id,
      },
    });

  if (existingBooking) {
    throw new BadRequestException(
      'This quote has already been used to create a booking.',
    );
  }

  const reference =
    this.generateBookingReference();

  try {
    return await this.prisma.booking.create({
      data: {
        reference,

        // Permanently link this booking to the quote
        quoteId: quote.id,

        customerId: customer.id,

        serviceType: quote.serviceType,
        distanceKm: quote.distanceKm,
        durationMinutes: quote.durationMinutes,

        pickupAddress: quote.pickupAddress,
        dropoffAddress: quote.dropoffAddress,
        pickupDateTime: quote.pickupDateTime,

        flightNumber: dto.flightNumber,
        passengerCount: dto.passengerCount,
        luggageCount: dto.luggageCount ?? 0,
        specialRequests: dto.specialRequests,

        status: 'PENDING',

        totalAmount: quote.totalAmount,
        currency: quote.currency,
      },
    });
  } catch (error) {
    // The unique quoteId constraint also protects against
    // two requests trying to use the same quote simultaneously.
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      throw new BadRequestException(
        'This quote has already been used to create a booking.',
      );
    }

    throw error;
  }
}

  // Get all bookings belonging to the logged-in customer
  async findMyBookings(userId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: {
        userId,
      },
    });

    if (!customer) {
      throw new NotFoundException(
        'Customer profile not found',
      );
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
  async findOne(
    userId: string,
    bookingId: string,
  ) {
    const customer = await this.prisma.customer.findUnique({
      where: {
        userId,
      },
    });

    if (!customer) {
      throw new NotFoundException(
        'Customer profile not found',
      );
    }

    const booking =
      await this.prisma.booking.findFirst({
        where: {
          id: bookingId,
          customerId: customer.id,
        },
      });

    if (!booking) {
      throw new NotFoundException(
        'Booking not found',
      );
    }

    return booking;
  }

  // Cancel a booking belonging to the logged-in customer
  async cancelBooking(
    userId: string,
    bookingId: string,
  ) {
    const customer =
      await this.prisma.customer.findUnique({
        where: {
          userId,
        },
      });

    if (!customer) {
      throw new NotFoundException(
        'Customer profile not found',
      );
    }

    const booking =
      await this.prisma.booking.findFirst({
        where: {
          id: bookingId,
          customerId: customer.id,
        },
      });

    if (!booking) {
      throw new NotFoundException(
        'Booking not found',
      );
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

  // Generate booking reference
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