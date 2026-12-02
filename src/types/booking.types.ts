export type BookingStatus = "confirmed" | "cancelled";

export interface BookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string; // pg returns NUMERIC(10, 2) as formatted string like "3000.00"
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface BookingWithEvent {
  id: number;
  event: {
    id: number;
    title: string;
    date: Date;
    location: string;
  };
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
}

export interface LockedEventRow {
  id: number;
  organizer_id: number;
  date: Date;
  available_seats: number;
  price: string;
}

export interface UserBookingJoinedRow {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  event_id: number;
  event_title: string;
  event_date: Date;
  event_location: string;
}

export interface LockedBookingRow {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  status: BookingStatus;
  event_date: Date;
}
