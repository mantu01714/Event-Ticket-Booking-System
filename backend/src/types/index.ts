export interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: 'user' | 'admin';
  created_at: Date;
}

export interface Event {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_date: Date;
  ticket_price: number;
  seats_available: number;
  created_at: Date;
}

export interface Booking {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: Date;
  status: 'confirmed' | 'cancelled';
}

export interface AuthRequest extends Express.Request {
  user?: { id: number; role: string };
}
