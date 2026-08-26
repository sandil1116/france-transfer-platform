import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { BookingStatus } from '../generated/prisma/enums';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllBookings() {
    return this.prisma.booking.findMany({
      include: {
        customer: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
              },
            },
          },
        },
        driver: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                phone: true,
              },
            },
          },
        },
        vehicle: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findBookingById(bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: {
        id: bookingId,
      },
      include: {
        customer: {
          include: {
            user: true,
          },
        },
        driver: {
          include: {
            user: true,
          },
        },
        vehicle: true,
        payments: true,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    return booking;
  }

  async updateBookingStatus(
    bookingId: string,
    newStatus: BookingStatus,
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: {
        id: bookingId,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    const allowedTransitions: Record<BookingStatus, BookingStatus[]> = {
      PENDING: [
        BookingStatus.CONFIRMED,
        BookingStatus.CANCELLED,
      ],

      CONFIRMED: [
        BookingStatus.DRIVER_ASSIGNED,
        BookingStatus.CANCELLED,
      ],

      DRIVER_ASSIGNED: [
        BookingStatus.IN_PROGRESS,
        BookingStatus.CANCELLED,
      ],

      IN_PROGRESS: [
        BookingStatus.COMPLETED,
      ],

      COMPLETED: [],

      CANCELLED: [],
    };

    const allowedNextStatuses =
      allowedTransitions[booking.status];

    if (!allowedNextStatuses.includes(newStatus)) {
      throw new BadRequestException(
        `Cannot change booking status from ${booking.status} to ${newStatus}`,
      );
    }

    return this.prisma.booking.update({
      where: {
        id: bookingId,
      },
      data: {
        status: newStatus,
      },
    });
  }
}