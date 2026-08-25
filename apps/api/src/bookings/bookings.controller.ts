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
  Session,
} from '@thallesp/nestjs-better-auth';

import type { UserSession } from '@thallesp/nestjs-better-auth';

import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Controller('bookings')
@UseGuards(AuthGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  async createBooking(
    @Session() session: UserSession,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(session.user.id, dto);
  }

  @Get('my')
  async getMyBookings(@Session() session: UserSession) {
    return this.bookingsService.findMyBookings(session.user.id);
  }

  @Get(':id')
  async getBooking(
    @Session() session: UserSession,
    @Param('id') id: string,
  ) {
    return this.bookingsService.findOne(session.user.id, id);
  }

  @Patch(':id/cancel')
  async cancelBooking(
    @Session() session: UserSession,
    @Param('id') id: string,
  ) {
    return this.bookingsService.cancelBooking(session.user.id, id);
  }
}