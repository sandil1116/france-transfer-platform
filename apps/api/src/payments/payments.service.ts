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

    const amountInCents = Math.round(
      Number(totalAmount) * 100,
    );

    if (amountInCents <= 0) {
      throw new BadRequestException(
        'Booking amount must be greater than zero',
      );
    }

    /*
     * A completed payment means this booking
     * must never receive another PaymentIntent.
     */
    const paidPayment =
      await this.prisma.payment.findFirst({
        where: {
          bookingId: booking.id,
          status: 'PAID',
        },
      });

    if (paidPayment) {
      throw new BadRequestException(
        'This booking has already been paid',
      );
    }

    /*
     * If a PENDING payment already exists,
     * reuse the existing Stripe PaymentIntent.
     *
     * This protects us from normal duplicate
     * requests such as double-clicking Pay or
     * retrying after a network interruption.
     */
    const pendingPayment =
      await this.prisma.payment.findFirst({
        where: {
          bookingId: booking.id,
          status: 'PENDING',
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

    if (
      pendingPayment &&
      pendingPayment.providerRef
    ) {
      try {
        const existingIntent =
          await this.stripe.paymentIntents.retrieve(
            pendingPayment.providerRef,
          );

        /*
         * Only reuse an intent that Stripe still
         * considers usable.
         */
        if (
          existingIntent.status ===
            'requires_payment_method' ||
          existingIntent.status ===
            'requires_confirmation' ||
          existingIntent.status ===
            'requires_action' ||
          existingIntent.status ===
            'processing'
        ) {
          return {
            paymentIntentId: existingIntent.id,
            clientSecret:
              existingIntent.client_secret,
            amount: pendingPayment.amount,
            currency: pendingPayment.currency,
            reused: true,
          };
        }

        /*
         * If Stripe says the intent succeeded but
         * our webhook has not updated the database
         * yet, do not create another payment.
         */
        if (
          existingIntent.status === 'succeeded'
        ) {
          throw new BadRequestException(
            'Payment has already succeeded and is being confirmed',
          );
        }

        /*
         * A cancelled Stripe intent cannot be reused.
         * Mark our local attempt as FAILED so a new
         * payment attempt can safely be created.
         */
        if (
          existingIntent.status === 'canceled'
        ) {
          await this.prisma.payment.update({
            where: {
              id: pendingPayment.id,
            },
            data: {
              status: 'FAILED',
            },
          });
        }
      } catch (error) {
        if (
          error instanceof BadRequestException
        ) {
          throw error;
        }

        /*
         * Do not silently create another Stripe
         * payment if Stripe could not be reached.
         * Otherwise a temporary network problem
         * could create duplicate payment attempts.
         */
        throw new BadRequestException(
          'Unable to verify the existing payment attempt. Please try again.',
        );
      }
    }

    /*
     * No reusable payment exists.
     *
     * FAILED payments are intentionally ignored
     * here so the customer can try paying again.
     */
    const paymentIntent =
      await this.stripe.paymentIntents.create(
        {
          amount: amountInCents,
          currency:
            booking.currency.toLowerCase(),

          metadata: {
            bookingId: booking.id,
            bookingReference:
              booking.reference,
          },

          automatic_payment_methods: {
            enabled: true,
            allow_redirects: 'never',
          },
        },
        {
          /*
           * Protect Stripe itself from receiving
           * the same create request more than once
           * during a short-lived request retry.
           */
          idempotencyKey: `booking-${booking.id}-payment-${Date.now()}`,
        },
      );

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
      reused: false,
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
      event =
        this.stripe.webhooks.constructEvent(
          rawBody,
          signature,
          this.webhookSecret,
        );
    } catch {
      throw new BadRequestException(
        'Invalid Stripe webhook signature',
      );
    }

    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent =
          event.data
            .object as Stripe.PaymentIntent;

        await this.handlePaymentSucceeded(
          paymentIntent,
        );

        break;
      }

      case 'payment_intent.payment_failed': {
        const paymentIntent =
          event.data
            .object as Stripe.PaymentIntent;

        await this.handlePaymentFailed(
          paymentIntent,
        );

        break;
      }

      case 'payment_intent.canceled': {
        const paymentIntent =
          event.data
            .object as Stripe.PaymentIntent;

        await this.handlePaymentCanceled(
          paymentIntent,
        );

        break;
      }

      default:
        break;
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

    // Stripe may retry the webhook.
    if (payment.status === 'PAID') {
      return;
    }

    const booking =
      await this.prisma.booking.findUnique({
        where: {
          id: payment.bookingId,
        },
      });

    if (!booking) {
      throw new BadRequestException(
        'Booking linked to payment was not found',
      );
    }

    const stripeBookingId =
      paymentIntent.metadata.bookingId;

    if (!stripeBookingId) {
      throw new BadRequestException(
        'Stripe payment is missing booking metadata',
      );
    }

    if (stripeBookingId !== booking.id) {
      throw new BadRequestException(
        'Stripe booking ID does not match local booking',
      );
    }

    if (booking.totalAmount === null) {
      throw new BadRequestException(
        'Booking does not have a payable amount',
      );
    }

    const bookingAmountInCents =
      Math.round(
        Number(booking.totalAmount) * 100,
      );

    const paymentAmountInCents =
      Math.round(
        Number(payment.amount) * 100,
      );

    if (
      paymentIntent.amount !==
      bookingAmountInCents
    ) {
      throw new BadRequestException(
        'Stripe payment amount does not match booking amount',
      );
    }

    /*
     * For a successful PaymentIntent, verify
     * Stripe actually received the full amount.
     */
    if (
      paymentIntent.amount_received !==
      bookingAmountInCents
    ) {
      throw new BadRequestException(
        'Stripe received amount does not match booking amount',
      );
    }

    if (
      paymentAmountInCents !==
      bookingAmountInCents
    ) {
      throw new BadRequestException(
        'Stored payment amount does not match booking amount',
      );
    }

    const stripeCurrency =
      paymentIntent.currency.toUpperCase();

    const bookingCurrency =
      booking.currency.toUpperCase();

    const paymentCurrency =
      payment.currency.toUpperCase();

    if (
      stripeCurrency !== bookingCurrency
    ) {
      throw new BadRequestException(
        'Stripe payment currency does not match booking currency',
      );
    }

    if (
      paymentCurrency !== bookingCurrency
    ) {
      throw new BadRequestException(
        'Stored payment currency does not match booking currency',
      );
    }

    if (booking.status !== 'PENDING') {
      throw new BadRequestException(
        'Booking is not awaiting payment',
      );
    }

    await this.prisma.$transaction(
      async (tx) => {
        await tx.payment.update({
          where: {
            id: payment.id,
          },
          data: {
            status: 'PAID',
            paidAt: new Date(),
          },
        });

        await tx.booking.update({
          where: {
            id: booking.id,
          },
          data: {
            status: 'CONFIRMED',
          },
        });
      },
    );
  }

  private async handlePaymentFailed(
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

    // Never downgrade a successful payment.
    if (payment.status === 'PAID') {
      return;
    }

    // Repeated webhook = no additional work.
    if (payment.status === 'FAILED') {
      return;
    }

    const booking =
      await this.prisma.booking.findUnique({
        where: {
          id: payment.bookingId,
        },
      });

    if (!booking) {
      throw new BadRequestException(
        'Booking linked to payment was not found',
      );
    }

    const stripeBookingId =
      paymentIntent.metadata.bookingId;

    if (
      !stripeBookingId ||
      stripeBookingId !== booking.id
    ) {
      throw new BadRequestException(
        'Stripe booking ID does not match local booking',
      );
    }

    await this.prisma.payment.update({
      where: {
        id: payment.id,
      },
      data: {
        status: 'FAILED',
      },
    });

    /*
     * Booking deliberately stays PENDING.
     * The customer can make another attempt.
     */
  }

  private async handlePaymentCanceled(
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

    if (
      payment.status === 'PAID' ||
      payment.status === 'FAILED'
    ) {
      return;
    }

    const booking =
      await this.prisma.booking.findUnique({
        where: {
          id: payment.bookingId,
        },
      });

    if (!booking) {
      throw new BadRequestException(
        'Booking linked to payment was not found',
      );
    }

    const stripeBookingId =
      paymentIntent.metadata.bookingId;

    if (
      !stripeBookingId ||
      stripeBookingId !== booking.id
    ) {
      throw new BadRequestException(
        'Stripe booking ID does not match local booking',
      );
    }

    await this.prisma.payment.update({
      where: {
        id: payment.id,
      },
      data: {
        status: 'FAILED',
      },
    });

    // Booking remains PENDING.
  }
}