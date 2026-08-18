import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not defined');
}

const adapter = new PrismaPg({
  connectionString,
});

const prisma = new PrismaClient({
  adapter,
});

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),

  emailAndPassword: {
    enabled: true,
  },

  user: {
    additionalFields: {
      firstName: {
        type: 'string',
        required: false,
      },

      lastName: {
        type: 'string',
        required: false,
      },

      phone: {
        type: 'string',
        required: false,
      },

      role: {
        type: ['ADMIN', 'DRIVER', 'CUSTOMER'],
        required: false,
        defaultValue: 'CUSTOMER',
        input: false,
      },

      isActive: {
        type: 'boolean',
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          if (user.role === 'CUSTOMER') {
            await prisma.customer.create({
              data: {
                userId: user.id,
              },
            });
          }
        },
      },
    },
  },
});