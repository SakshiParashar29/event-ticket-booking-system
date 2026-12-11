
import "dotenv/config";

import { z } from "zod";

const postgresUrlSchema = z
  .string()
  .url()
  .refine(
    (value) =>
      value.startsWith("postgresql://") ||
      value.startsWith("postgres://"),
    "DATABASE_URL must be a valid PostgreSQL connection string"
  );

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(4000),

  DATABASE_URL: postgresUrlSchema,

  CLIENT_ORIGIN: z
    .string()
    .url()
    .default("http://localhost:5173"),

  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must contain at least 32 characters"),

  JWT_ISSUER: z
    .string()
    .min(1)
    .default("event-ticket-booking-api"),

  JWT_AUDIENCE: z
    .string()
    .min(1)
    .default("event-ticket-booking-client")
});

export const env = envSchema.parse(process.env);
