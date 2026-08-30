import {
  Body,
  Controller,
  Post,
} from '@nestjs/common';

import { PricingService } from './pricing.service';
import { QuoteDto } from './dto/quote.dto';

@Controller('pricing')
export class PricingController {
  constructor(
    private readonly pricingService: PricingService,
  ) {}

  @Post('quote')
  async getQuote(
    @Body() dto: QuoteDto,
  ) {
    return this.pricingService.calculateQuote(dto);
  }
}