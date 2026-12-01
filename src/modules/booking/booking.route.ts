import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  bookTickets,
  cancelBooking,
  getUserBookings,
} from "./booking.controller.js";
import {
  bookingIdParamsSchema,
  bookTicketsBodySchema,
} from "./booking.validation.js";

const bookingRouter = Router();

// All booking routes require a valid JWT token (both attendee and organizer roles allowed).
bookingRouter.use(authenticate);

bookingRouter.post("/", validate({ body: bookTicketsBodySchema }), bookTickets);
bookingRouter.get("/", getUserBookings);
bookingRouter.patch(
  "/:id/cancel",
  validate({ params: bookingIdParamsSchema }),
  cancelBooking,
);

export default bookingRouter;
