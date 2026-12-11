
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { env } from "./config/env.js";

import healthRoutes from "./modules/health/health.routes.js";

import {
  errorHandler,
  notFoundHandler
} from "./middlewares/error-handler.js";

const app = express();

// Security headers.
app.use(helmet());

// Allow requests from the configured frontend.
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true
  })
);

// Limit request body size.
app.use(express.json({ limit: "10kb" }));

app.use(
  express.urlencoded({
    extended: false,
    limit: "10kb"
  })
);

// Health endpoints.
app.use("/health", healthRoutes);

// Unknown routes.
app.use(notFoundHandler);

// Centralized error handler must be last.
app.use(errorHandler);

export default app;
