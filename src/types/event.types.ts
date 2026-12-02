export interface EventRow {
  id: number;
  title: string;
  description: string;
  category: string;
  date: Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string; // pg returns NUMERIC(10, 2) as a formatted decimal string like "1500.00"
  organizer_id: number;
  created_at: Date;
  updated_at: Date;
}

export interface EventWithOrganizer extends EventRow {
  organizer: {
    id: number;
    name: string;
    email: string;
  };
}

export interface EventJoinedOrganizerRow extends EventRow {
  org_id: number;
  org_name: string;
  org_email: string;
}
