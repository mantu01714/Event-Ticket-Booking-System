import { Response } from 'express';
import pool from '../db/pool';
import { AuthRequest } from '../middleware/auth';

export async function createEvent(req: AuthRequest, res: Response) {
  const { event_code, name, venue, category, event_date, ticket_price, seats_available } = req.body;
  if (!event_code || !name || !venue || !category || !event_date || ticket_price == null || seats_available == null) {
    res.status(400).json({ error: 'All event fields are required' });
    return;
  }
  try {
    const result = await pool.query(
      'INSERT INTO events (event_code, name, venue, category, event_date, ticket_price, seats_available) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *',
      [event_code, name, venue, category, event_date, ticket_price, seats_available]
    );
    res.status(201).json(result.rows[0]);
  } catch (err: any) {
    if (err.code === '23505') {
      res.status(409).json({ error: 'Event code already exists' });
      return;
    }
    res.status(500).json({ error: 'Server error' });
  }
}

export async function getEvents(_req: AuthRequest, res: Response) {
  const result = await pool.query('SELECT * FROM events ORDER BY event_date ASC');
  res.json(result.rows);
}

export async function searchEvents(req: AuthRequest, res: Response) {
  const { name, venue, category, min_date, max_date, min_price, max_price } = req.query;
  const conditions: string[] = [];
  const params: any[] = [];
  let i = 1;

  if (name) { conditions.push(`name ILIKE $${i++}`); params.push(`%${name}%`); }
  if (venue) { conditions.push(`venue ILIKE $${i++}`); params.push(`%${venue}%`); }
  if (category) { conditions.push(`category = $${i++}`); params.push(category); }
  if (min_date) { conditions.push(`event_date >= $${i++}`); params.push(min_date); }
  if (max_date) { conditions.push(`event_date <= $${i++}`); params.push(max_date); }
  if (min_price) { conditions.push(`ticket_price >= $${i++}`); params.push(Number(min_price)); }
  if (max_price) { conditions.push(`ticket_price <= $${i++}`); params.push(Number(max_price)); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await pool.query(`SELECT * FROM events ${where} ORDER BY event_date ASC`, params);
  res.json(result.rows);
}

export async function updateEvent(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const fields = req.body;
  const allowed = ['event_code', 'name', 'venue', 'category', 'event_date', 'ticket_price', 'seats_available'];
  const updates: string[] = [];
  const params: any[] = [];
  let i = 1;

  for (const key of allowed) {
    if (fields[key] !== undefined) {
      updates.push(`${key} = $${i++}`);
      params.push(fields[key]);
    }
  }
  if (updates.length === 0) {
    res.status(400).json({ error: 'No valid fields to update' });
    return;
  }
  params.push(id);
  try {
    const result = await pool.query(
      `UPDATE events SET ${updates.join(', ')} WHERE id = $${i} RETURNING *`,
      params
    );
    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Event not found' });
      return;
    }
    res.json(result.rows[0]);
  } catch (err: any) {
    if (err.code === '23505') {
      res.status(409).json({ error: 'Event code already exists' });
      return;
    }
    res.status(500).json({ error: 'Server error' });
  }
}

export async function deleteEvent(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const result = await pool.query('DELETE FROM events WHERE id = $1 RETURNING id', [id]);
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  res.json({ message: 'Event deleted' });
}

export async function addSeats(req: AuthRequest, res: Response) {
  const { id } = req.params;
  const { seats } = req.body;
  if (!seats || seats < 1) {
    res.status(400).json({ error: 'seats must be at least 1' });
    return;
  }
  const result = await pool.query(
    'UPDATE events SET seats_available = seats_available + $1 WHERE id = $2 RETURNING *',
    [seats, id]
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  res.json(result.rows[0]);
}
