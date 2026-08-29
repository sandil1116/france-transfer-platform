import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';

import {
  AuthGuard,
  Roles,
} from '@thallesp/nestjs-better-auth';

import { AdminService } from './admin.service';
import { UpdateBookingStatusDto } from './dto/update-booking-status.dto';
import { AssignBookingDto } from './dto/assign-booking.dto';

@Controller('admin')
@UseGuards(AuthGuard)
@Roles(['ADMIN'])
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('bookings')
  async getAllBookings() {
    return this.adminService.findAllBookings();
  }

  @Get('bookings/:id')
  async getBooking(
    @Param('id') id: string,
  ) {
    return this.adminService.findBookingById(id);
  }

  @Patch('bookings/:id/status')
  async updateBookingStatus(
    @Param('id') id: string,
    @Body() dto: UpdateBookingStatusDto,
  ) {
    return this.adminService.updateBookingStatus(
      id,
      dto.status,
    );
  }

  @Patch('bookings/:id/assign')
  async assignBooking(
    @Param('id') id: string,
    @Body() dto: AssignBookingDto,
  ) {
    return this.adminService.assignDriverAndVehicle(
      id,
      dto.driverId,
      dto.vehicleId,
    );
  }
}