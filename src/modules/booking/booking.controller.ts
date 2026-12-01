import type { RequestHandler } from "express";
import { AppError } from "../../utils/appError.js";
import { sendResponse } from "../../utils/sendResponse.js";
import * as bookingService from "./booking.service.js";
import type { BookTicketsInput } from "./booking.validation.js";

export const bookTickets: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Unauthorized: authentication required", 401);
  }

  const booking = await bookingService.bookTickets(
    req.user.id,
    req.body as BookTicketsInput,
  );
  sendResponse(res, 201, "Tickets booked successfully", booking);
};

export const getUserBookings: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Unauthorized: authentication required", 401);
  }

  const bookings = await bookingService.getUserBookings(req.user.id);
  sendResponse(res, 200, "Bookings retrieved successfully", bookings);
};

export const cancelBooking: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new AppError("Unauthorized: authentication required", 401);
  }

  const bookingId = Number(req.params.id);
  const cancelled = await bookingService.cancelBooking(bookingId, req.user.id);
  sendResponse(res, 200, "Booking cancelled successfully", cancelled);
};
