import { Response } from 'express';
import pool from '../db/pool';
import { AuthRequest } from '../middleware/auth';

export async function bookTickets(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const { tickets } = req.body;
  const userId = req.user!.id;

  if (!Number.isInteger(tickets) || tickets < 1) {
    res.status(400).json({ error: 'tickets must be a whole number of at least 1' });
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const evResult = await client.query('SELECT * FROM events WHERE id = $1 FOR UPDATE', [id]);
    const event = evResult.rows[0];
    if (!event) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Event not found' });
      return;
    }

    if (new Date(event.event_date) <= new Date()) {
      await client.query('ROLLBACK');
      res.status(400).json({ error: 'Cannot book a past event' });
      return;
    }

    if (tickets > event.seats_available) {
      await client.query('ROLLBACK');
      res.status(400).json({ error: 'Not enough seats available' });
      return;
    }

    const totalPrice = Number(event.ticket_price) * tickets;
    await client.query('UPDATE events SET seats_available = seats_available - $1 WHERE id = $2', [tickets, id]);
    const booking = await client.query(
      'INSERT INTO bookings (user_id, event_id, tickets, total_price) VALUES ($1,$2,$3,$4) RETURNING *',
      [userId, id, tickets, totalPrice]
    );

    await client.query('COMMIT');
    res.status(201).json(booking.rows[0]);
  } catch {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
}

export async function getMyBookings(req: AuthRequest, res: Response) {
  const userId = req.user!.id;
  const result = await pool.query(
    `SELECT b.*, e.name as event_name, e.venue, e.event_date, e.category
     FROM bookings b JOIN events e ON b.event_id = e.id
     WHERE b.user_id = $1 ORDER BY b.booked_at DESC`,
    [userId]
  );
  res.json(result.rows);
}

export async function cancelBooking(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const userId = req.user!.id;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const bResult = await client.query('SELECT * FROM bookings WHERE id = $1 FOR UPDATE', [id]);
    const booking = bResult.rows[0];
    if (!booking) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    if (booking.user_id !== userId) {
      await client.query('ROLLBACK');
      res.status(403).json({ error: 'Not your booking' });
      return;
    }

    if (booking.status === 'cancelled') {
      await client.query('ROLLBACK');
      res.status(400).json({ error: 'Booking already cancelled' });
      return;
    }

    const evResult = await client.query('SELECT event_date FROM events WHERE id = $1', [booking.event_id]);
    const event = evResult.rows[0];
    if (new Date(event.event_date) <= new Date()) {
      await client.query('ROLLBACK');
      res.status(400).json({ error: 'Cannot cancel after event has started' });
      return;
    }

    await client.query('UPDATE events SET seats_available = seats_available + $1 WHERE id = $2', [booking.tickets, booking.event_id]);
    const updated = await client.query(
      "UPDATE bookings SET status = 'cancelled' WHERE id = $1 RETURNING *",
      [id]
    );

    await client.query('COMMIT');
    res.json(updated.rows[0]);
  } catch {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
}
