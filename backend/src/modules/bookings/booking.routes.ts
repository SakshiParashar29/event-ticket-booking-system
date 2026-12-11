
import { Router } from "express";

import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";

import {
  cancelBookingController,
  createBookingController,
  getMyBookingController,
  listMyBookingsController
} from "./booking.controller.js";

const router = Router();

// Every booking endpoint requires a logged-in customer.
router.use(authenticate, authorize("CUSTOMER"));

router.post("/", createBookingController);

router.get("/", listMyBookingsController);

router.get("/:id", getMyBookingController);

router.post("/:id/cancel", cancelBookingController);

export default router;
