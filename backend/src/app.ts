
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { env } from "./config/env.js";
import eventRoutes from "./modules/events/event.routes.js";

import healthRoutes from "./modules/health/health.routes.js";
import authRoutes from "./modules/auth/auth.routes.js";

import {
  errorHandler,
  notFoundHandler
} from "./middlewares/error-handler.js";

import bookingRoutes from "./modules/bookings/booking.routes.js";

const app = express();

// Security headers.
app.use(helmet());

// Restrict cross-origin access to the configured frontend.
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true
  })
);

// Request body limits.
app.use(express.json({ limit: "10kb" }));

app.use(
  express.urlencoded({
    extended: false,
    limit: "10kb"
  })
);

// Health endpoints.
app.use("/health", healthRoutes);

// Versioned API routes.
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

// Unknown routes.
app.use(notFoundHandler);

// Centralized error handling must remain last.
app.use(errorHandler);

export default app;
