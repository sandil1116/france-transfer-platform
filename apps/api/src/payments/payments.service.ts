import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PaymentsService {
  private readonly stripe: Stripe;
  private readonly webhookSecret: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    const secretKey =
      this.configService.getOrThrow<string>(
        'STRIPE_SECRET_KEY',
      );

    this.webhookSecret =
      this.configService.getOrThrow<string>(
        'STRIPE_WEBHOOK_SECRET',
      );

    this.stripe = new Stripe(secretKey);
  }

  async createPaymentIntent(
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

    if (booking.status !== 'PENDING') {
      throw new BadRequestException(
        'Only pending bookings can be paid',
      );
    }

    const totalAmount = booking.totalAmount;

    if (totalAmount === null) {
      throw new BadRequestException(
        'Booking does not have a payable amount',
      );
    }

    const existingPayment =
      await this.prisma.payment.findFirst({
        where: {
          bookingId: booking.id,
          status: {
            in: ['PENDING', 'PAID'],
          },
        },
      });

    if (existingPayment) {
      throw new BadRequestException(
        'A payment already exists for this booking',
      );
    }

    const amountInCents = Math.round(
      Number(totalAmount) * 100,
    );

    if (amountInCents <= 0) {
      throw new BadRequestException(
        'Booking amount must be greater than zero',
      );
    }

    const paymentIntent =
      await this.stripe.paymentIntents.create({
        amount: amountInCents,
        currency: booking.currency.toLowerCase(),

        metadata: {
          bookingId: booking.id,
          bookingReference: booking.reference,
        },

        automatic_payment_methods: {
          enabled: true,
        },
      });

    await this.prisma.payment.create({
      data: {
        bookingId: booking.id,
        provider: 'STRIPE',
        providerRef: paymentIntent.id,
        amount: totalAmount,
        currency: booking.currency,
        status: 'PENDING',
      },
    });

    return {
      paymentIntentId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret,
      amount: totalAmount,
      currency: booking.currency,
    };
  }

  async handleWebhook(
    rawBody: Buffer | undefined,
    signature: string,
  ) {
    if (!rawBody) {
      throw new BadRequestException(
        'Missing raw webhook body',
      );
    }

    if (!signature) {
      throw new BadRequestException(
        'Missing Stripe signature',
      );
    }

    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        this.webhookSecret,
      );
    } catch {
      throw new BadRequestException(
        'Invalid Stripe webhook signature',
      );
    }

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent =
        event.data.object as Stripe.PaymentIntent;

      await this.handlePaymentSucceeded(
        paymentIntent,
      );
    }

    return {
      received: true,
    };
  }

  private async handlePaymentSucceeded(
    paymentIntent: Stripe.PaymentIntent,
  ) {
    const payment =
      await this.prisma.payment.findUnique({
        where: {
          providerRef: paymentIntent.id,
        },
      });

    if (!payment) {
      return;
    }

    // Stripe can retry the same webhook.
    if (payment.status === 'PAID') {
      return;
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          status: 'PAID',
          paidAt: new Date(),
        },
      });

      const booking =
        await tx.booking.findUnique({
          where: {
            id: payment.bookingId,
          },
        });

      if (
        booking &&
        booking.status === 'PENDING'
      ) {
        await tx.booking.update({
          where: {
            id: booking.id,
          },
          data: {
            status: 'CONFIRMED',
          },
        });
      }
    });
  }
}