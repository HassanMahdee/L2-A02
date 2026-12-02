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

bookingRouter.use(authenticate);

bookingRouter.post("/", validate({ body: bookTicketsBodySchema }), bookTickets);
bookingRouter.get("/", getUserBookings);
bookingRouter.patch(
  "/:id/cancel",
  validate({ params: bookingIdParamsSchema }),
  cancelBooking,
);

export default bookingRouter;
