import {
  Body,
  Controller,
  Post,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { MapsService } from '../maps/maps.service';
import { PricingService } from './pricing.service';

import { QuoteDto } from './dto/quote.dto';
import { RouteQuoteDto } from './dto/route-quote.dto';

@Controller('pricing')
export class PricingController {
  constructor(
    private readonly pricingService: PricingService,
    private readonly mapsService: MapsService,
    private readonly prisma: PrismaService,
  ) {}

  // Existing manual-distance quote
  @Post('quote')
  async getQuote(
    @Body() dto: QuoteDto,
  ) {
    return this.pricingService.calculateQuote(dto);
  }

  // Route-based quote saved for 15 minutes
  @Post('route-quote')
  async getRouteQuote(
    @Body() dto: RouteQuoteDto,
  ) {
    const {
      distanceKm,
      durationMinutes,
    } = await this.mapsService.getDrivingRoute(
      dto.pickupAddress,
      dto.dropoffAddress,
    );

    const price =
      await this.pricingService.calculateQuote({
        serviceType: dto.serviceType,
        distanceKm,
        pickupDateTime: dto.pickupDateTime,
      });

    const expiresAt = new Date(
      Date.now() + 15 * 60 * 1000,
    );

    const quote = await this.prisma.quote.create({
      data: {
        serviceType: dto.serviceType,

        pickupAddress: dto.pickupAddress,
        dropoffAddress: dto.dropoffAddress,
        pickupDateTime: new Date(dto.pickupDateTime),

        distanceKm,
        durationMinutes,

        totalAmount: price.totalAmount,
        currency: price.currency,

        expiresAt,
      },
    });

    return {
      quoteId: quote.id,

      serviceType: quote.serviceType,

      pickupAddress: quote.pickupAddress,
      dropoffAddress: quote.dropoffAddress,
      pickupDateTime: quote.pickupDateTime,

      distanceKm: quote.distanceKm,
      durationMinutes: quote.durationMinutes,

      totalAmount: quote.totalAmount,
      currency: quote.currency,

      expiresAt: quote.expiresAt,
    };
  }
}