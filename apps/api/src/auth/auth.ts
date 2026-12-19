
import "dotenv/config";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined");
}

const adapter = new PrismaPg({
  connectionString,
});

const prisma = new PrismaClient({
  adapter,
});

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  // Staff can sign in normally.
  // New account creation is disabled unless
  // deliberately enabled for local setup.
  emailAndPassword: {
    enabled: true,
    disableSignUp:
      process.env.ALLOW_STAFF_BOOTSTRAP_SIGNUP !== "true",
  },

  // Enable rate limiting even during
  // development to test login protection.
  rateLimit: {
    enabled: true,
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 5,
      },
    },
  },

  user: {
    additionalFields: {
      firstName: {
        type: "string",
        required: false,
      },

      lastName: {
        type: "string",
        required: false,
      },

      phone: {
        type: "string",
        required: false,
      },

      role: {
        type: [
          "ADMIN",
          "DRIVER",
          "CUSTOMER",
        ],
        required: false,
        defaultValue: "CUSTOMER",
        input: false,
      },

      isActive: {
        type: "boolean",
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
          if (user.role === "CUSTOMER") {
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