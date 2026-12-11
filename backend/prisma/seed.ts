
import "dotenv/config";

import argon2 from "argon2";
import { z } from "zod";

import { prisma } from "../src/config/prisma.js";

const adminSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).max(100),
  ADMIN_EMAIL: z.string().trim().email().max(255),
  ADMIN_PASSWORD: z.string().min(12).max(128)
});

async function main(): Promise<void> {
  const adminConfig = adminSchema.parse({
    ADMIN_NAME: process.env.ADMIN_NAME,
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD
  });

  const email = adminConfig.ADMIN_EMAIL.toLowerCase();

  const passwordHash = await argon2.hash(
    adminConfig.ADMIN_PASSWORD,
    {
      type: argon2.argon2id
    }
  );

  const admin = await prisma.user.upsert({
    where: {
      email
    },
    update: {
      name: adminConfig.ADMIN_NAME,
      passwordHash,
      role: "ADMIN"
    },
    create: {
      name: adminConfig.ADMIN_NAME,
      email,
      passwordHash,
      role: "ADMIN"
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true
    }
  });

  console.log("Admin account ready:", admin);
}

main()
  .catch((error: unknown) => {
    console.error("Admin seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
