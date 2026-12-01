import { Router } from "express";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from "./event.controller.js";
import {
  createEventBodySchema,
  eventIdParamsSchema,
  getAllEventsQuerySchema,
  updateEventBodySchema,
} from "./event.validation.js";

const eventRouter = Router();

// Public event discovery routes
eventRouter.get("/", validate({ query: getAllEventsQuerySchema }), getAllEvents);
eventRouter.get("/:id", validate({ params: eventIdParamsSchema }), getEventById);

// Protected organizer-only management routes
eventRouter.post(
  "/",
  authenticate,
  authorize("organizer"),
  validate({ body: createEventBodySchema }),
  createEvent,
);

eventRouter.patch(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate({ params: eventIdParamsSchema, body: updateEventBodySchema }),
  updateEvent,
);

eventRouter.delete(
  "/:id",
  authenticate,
  authorize("organizer"),
  validate({ params: eventIdParamsSchema }),
  deleteEvent,
);

export default eventRouter;
