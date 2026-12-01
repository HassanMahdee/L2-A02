import type { RequestHandler } from "express";
import { AppError } from "../../utils/appError.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as eventService from "./event.service.js";
import type {
  CreateEventInput,
  UpdateEventInput,
} from "./event.validation.js";

export const createEvent: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Unauthorized: authentication required", 401);
  }

  const event = await eventService.createEvent(
    req.user.id,
    req.body as CreateEventInput,
  );
  sendResponse(res, 201, "Event created successfully", event);
};

export const getAllEvents: RequestHandler = async (req, res) => {
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;
  const events = await eventService.getAllEvents(search);
  sendResponse(res, 200, "Events retrieved successfully", events);
};

export const getEventById: RequestHandler = async (req, res) => {
  const eventId = Number(req.params.id);
  const event = await eventService.getEventById(eventId);
  sendResponse(res, 200, "Event retrieved successfully", event);
};

export const updateEvent: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Unauthorized: authentication required", 401);
  }

  const eventId = Number(req.params.id);
  const updated = await eventService.updateEvent(
    eventId,
    req.user.id,
    req.body as UpdateEventInput,
  );
  sendResponse(res, 200, "Event updated successfully", updated);
};

export const deleteEvent: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Unauthorized: authentication required", 401);
  }

  const eventId = Number(req.params.id);
  await eventService.deleteEvent(eventId, req.user.id);
  sendResponse(res, 200, "Event deleted successfully", null);
};
