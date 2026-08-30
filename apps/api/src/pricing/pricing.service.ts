import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { QuoteDto } from './dto/quote.dto';

@Injectable()
export class PricingService {
  constructor(private readonly prisma: PrismaService) {}

  async calculateQuote(dto: QuoteDto) {
    const rule = await this.prisma.pricingRule.findUnique({
      where: {
        serviceType: dto.serviceType,
      },
    });

    if (!rule || !rule.isActive) {
      throw new NotFoundException(
        'No active pricing rule found for this service type',
      );
    }

    const baseFare = Number(rule.baseFare);
    const perKmRate = Number(rule.perKmRate);
    const minimumFare = Number(rule.minimumFare);
    const airportFee = Number(rule.airportFee);
    const nightSurchargePercent = Number(
      rule.nightSurchargePercent,
    );

    const distanceCharge = dto.distanceKm * perKmRate;

    let subtotal =
      baseFare +
      distanceCharge +
      airportFee;

    const pickupDate = new Date(dto.pickupDateTime);

const franceHour = Number(
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris',
    hour: '2-digit',
    hour12: false,
  }).format(pickupDate),
);

const isNight =
  franceHour >= 22 ||
  franceHour < 6;

    let nightSurcharge = 0;

    if (isNight && nightSurchargePercent > 0) {
      nightSurcharge =
        subtotal * (nightSurchargePercent / 100);

      subtotal += nightSurcharge;
    }

    const total = Math.max(
      subtotal,
      minimumFare,
    );

    return {
      serviceType: dto.serviceType,
      distanceKm: dto.distanceKm,

      breakdown: {
        baseFare: this.roundMoney(baseFare),
        distanceCharge: this.roundMoney(distanceCharge),
        airportFee: this.roundMoney(airportFee),
        nightSurcharge: this.roundMoney(nightSurcharge),
        minimumFare: this.roundMoney(minimumFare),
      },

      isNight,
      totalAmount: this.roundMoney(total),
      currency: 'EUR',
    };
  }

  private roundMoney(value: number): number {
    return Math.round(
      (value + Number.EPSILON) * 100,
    ) / 100;
  }
}