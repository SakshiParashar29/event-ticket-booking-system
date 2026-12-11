
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client.js";

import { env } from "./env.js";

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL
});

// Reuse one Prisma Client instance throughout the application.
export const prisma = new PrismaClient({
  adapter
});
