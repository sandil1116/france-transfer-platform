import {
  Body,
  Controller,
  Post,
} from '@nestjs/common';

import { PricingService } from './pricing.service';
import { MapsService } from '../maps/maps.service';

import { QuoteDto } from './dto/quote.dto';
import { RouteQuoteDto } from './dto/route-quote.dto';

@Controller('pricing')
export class PricingController {
  constructor(
    private readonly pricingService: PricingService,
    private readonly mapsService: MapsService,
  ) {}

  // Existing manual-distance quote
  @Post('quote')
  async getQuote(
    @Body() dto: QuoteDto,
  ) {
    return this.pricingService.calculateQuote(dto);
  }

  // Automatic route-based quote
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

    const quote =
      await this.pricingService.calculateQuote({
        serviceType: dto.serviceType,
        distanceKm,
        pickupDateTime: dto.pickupDateTime,
      });

    return {
      serviceType: dto.serviceType,
      pickupAddress: dto.pickupAddress,
      dropoffAddress: dto.dropoffAddress,
      distanceKm,
      durationMinutes,
      totalAmount: quote.totalAmount,
      currency: quote.currency,
    };
  }
}