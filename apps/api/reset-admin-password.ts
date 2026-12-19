
import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./src/generated/prisma/client";
import { hashPassword } from "better-auth/crypto";

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  const newPassword = process.env.ADMIN_RESET_PASSWORD;

  if (!databaseUrl) {
    throw new Error("DATABASE_URL is missing.");
  }

  if (!newPassword || newPassword.length < 16) {
    throw new Error(
      "Please provide a new password of at least 16 characters.",
    );
  }

  const prisma = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: databaseUrl,
    }),
  });

  try {
    const user = await prisma.user.findUnique({
      where: {
        email: "admin@test.com",
      },
    });

    if (!user) {
      throw new Error("Admin account not found.");
    }

    if (user.role !== "ADMIN" || !user.isActive) {
      throw new Error(
        "This account is not an active ADMIN.",
      );
    }

    const credential = await prisma.account.findFirst({
      where: {
        userId: user.id,
        providerId: "credential",
      },
    });

    if (!credential) {
      throw new Error(
        "No password credential found for this account.",
      );
    }

    const hashedPassword =
      await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.account.update({
        where: {
          id: credential.id,
        },
        data: {
          password: hashedPassword,
        },
      }),

      prisma.session.deleteMany({
        where: {
          userId: user.id,
        },
      }),
    ]);

    console.log(
      "SUCCESS: Password reset for admin@test.com",
    );
    console.log(
      "Previous login sessions have been revoked.",
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : error,
  );

  process.exitCode = 1;
});
