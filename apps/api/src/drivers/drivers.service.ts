import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateDriverDto } from './dto/create-driver.dto';
import { DriverStatus } from '../generated/prisma/enums';

@Injectable()
export class DriversService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateDriverDto) {
    const existingUser = await this.prisma.user.findUnique({
      where: {
        email: dto.email,
      },
    });

    if (existingUser) {
      throw new BadRequestException(
        'A user with this email already exists',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          phone: dto.phone,
          role: 'DRIVER',
          isActive: true,
        },
      });

      return tx.driver.create({
        data: {
          userId: user.id,
          licenseNumber: dto.licenseNumber,
          status: 'AVAILABLE',
        },

        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              role: true,
              isActive: true,
            },
          },
        },
      });
    });
  }

  async findAll() {
    return this.prisma.driver.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
          },
        },
      },

      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(driverId: string) {
    const driver = await this.prisma.driver.findUnique({
      where: {
        id: driverId,
      },

      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
          },
        },

        bookings: {
          orderBy: {
            pickupDateTime: 'desc',
          },
        },
      },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return driver;
  }

  async updateStatus(
    driverId: string,
    status: DriverStatus,
  ) {
    const driver = await this.prisma.driver.findUnique({
      where: {
        id: driverId,
      },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return this.prisma.driver.update({
      where: {
        id: driverId,
      },

      data: {
        status,
      },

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
    });
  }


  async findMyAssignedBookings(userId: string) {
  const driver = await this.prisma.driver.findUnique({
    where: {
      userId,
    },
  });

  if (!driver) {
    throw new NotFoundException('Driver profile not found');
  }

  return this.prisma.booking.findMany({
    where: {
      driverId: driver.id,
    },
    include: {
      customer: {
        include: {
          user: {
            select: {
              name: true,
              phone: true,
            },
          },
        },
      },
      vehicle: true,
    },
    orderBy: {
      pickupDateTime: 'asc',
    },
  });
}

async startTrip(userId: string, bookingId: string) {
  const driver = await this.prisma.driver.findUnique({
    where: {
      userId,
    },
  });

  if (!driver) {
    throw new NotFoundException('Driver profile not found');
  }

  const booking = await this.prisma.booking.findFirst({
    where: {
      id: bookingId,
      driverId: driver.id,
    },
  });

  if (!booking) {
    throw new NotFoundException('Assigned booking not found');
  }

  if (booking.status !== 'DRIVER_ASSIGNED') {
    throw new BadRequestException(
      'Only assigned bookings can be started',
    );
  }

  return this.prisma.booking.update({
    where: {
      id: bookingId,
    },
    data: {
      status: 'IN_PROGRESS',
    },
  });
}

async completeTrip(userId: string, bookingId: string) {
  const driver = await this.prisma.driver.findUnique({
    where: {
      userId,
    },
  });

  if (!driver) {
    throw new NotFoundException('Driver profile not found');
  }

  const booking = await this.prisma.booking.findFirst({
    where: {
      id: bookingId,
      driverId: driver.id,
    },
  });

  if (!booking) {
    throw new NotFoundException('Assigned booking not found');
  }

  if (booking.status !== 'IN_PROGRESS') {
    throw new BadRequestException(
      'Only trips in progress can be completed',
    );
  }

  return this.prisma.$transaction(async (tx) => {
    const completedBooking = await tx.booking.update({
      where: {
        id: bookingId,
      },
      data: {
        status: 'COMPLETED',
      },
    });

    await tx.driver.update({
      where: {
        id: driver.id,
      },
      data: {
        status: 'AVAILABLE',
      },
    });

    if (booking.vehicleId) {
      await tx.vehicle.update({
        where: {
          id: booking.vehicleId,
        },
        data: {
          status: 'AVAILABLE',
        },
      });
    }

    return completedBooking;
  });
}
}