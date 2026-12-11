
import { Router } from "express";

import { prisma } from "../../config/prisma.js";

const router = Router();

// Liveness check: confirms the application process is running.
router.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    service: "event-ticket-booking-api",
    timestamp: new Date().toISOString()
  });
});

// Readiness check: confirms PostgreSQL is reachable.
router.get("/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.status(200).json({
      success: true,
      status: "ready",
      database: "connected"
    });
  } catch {
    res.status(503).json({
      success: false,
      status: "not_ready",
      database: "disconnected"
    });
  }
});

export default router;
