
import { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";

import {
  addEventSeatsController,
  createEventController,
  deleteEventController,
  getEventController,
  listEventsController,
  updateEventController
} from "./event.controller.js";

const router = Router();

// Public event browsing.
router.get("/", listEventsController);
router.get("/:id", getEventController);

// Admin-only event management.
router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  createEventController
);

router.patch(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  updateEventController
);

router.delete(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  deleteEventController
);

router.post(
  "/:id/seats",
  authenticate,
  authorize("ADMIN"),
  addEventSeatsController
);

export default router;
