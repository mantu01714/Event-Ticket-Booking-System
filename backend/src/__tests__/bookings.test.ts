import request from 'supertest';
import app from '../app';
import pool from '../db/pool';

let adminToken: string;
let userToken: string;
let user2Token: string;
let eventId: number;

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

beforeAll(async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'user',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      event_code VARCHAR(50) UNIQUE NOT NULL,
      name VARCHAR(200) NOT NULL,
      venue VARCHAR(200) NOT NULL,
      category VARCHAR(50) NOT NULL,
      event_date TIMESTAMPTZ NOT NULL,
      ticket_price NUMERIC(10,2) NOT NULL,
      seats_available INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      event_id INTEGER NOT NULL REFERENCES events(id),
      tickets INTEGER NOT NULL,
      total_price NUMERIC(10,2) NOT NULL,
      booked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
    );
  `);

  const bcrypt = require('bcryptjs');
  const hash = await bcrypt.hash('adminpass', 10);
  await pool.query("INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', 'badmin@test.com', $1, 'admin')", [hash]);
  const adminRes = await request(app).post('/api/auth/login').send({ email: 'badmin@test.com', password: 'adminpass' });
  adminToken = adminRes.body.token;

  const u1 = await request(app).post('/api/auth/register').send({ name: 'User1', email: 'buser1@test.com', password: 'pass' });
  userToken = u1.body.token;

  const u2 = await request(app).post('/api/auth/register').send({ name: 'User2', email: 'buser2@test.com', password: 'pass' });
  user2Token = u2.body.token;
});

afterAll(async () => {
  await pool.query('DROP TABLE IF EXISTS bookings CASCADE');
  await pool.query('DROP TABLE IF EXISTS events CASCADE');
  await pool.query('DROP TABLE IF EXISTS users CASCADE');
  await pool.end();
});

beforeEach(async () => {
  await pool.query('DELETE FROM bookings');
  await pool.query('DELETE FROM events');
  const ev = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
    .send({ event_code: 'BK001', name: 'Big Show', venue: 'Hall', category: 'concert', event_date: futureDate, ticket_price: 20, seats_available: 10 });
  eventId = ev.body.id;
});

describe('POST /api/events/:id/book', () => {
  it('books tickets and reduces seats', async () => {
    const res = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(res.status).toBe(201);
    expect(res.body.tickets).toBe(2);
    expect(res.body.total_price).toBe('40.00');
    expect(res.body.status).toBe('confirmed');

    const ev = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    const updated = ev.body.find((e: any) => e.id === eventId);
    expect(updated.seats_available).toBe(8);
  });

  it('rejects booking more tickets than seats available', async () => {
    const res = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 15 });
    expect(res.status).toBe(400);
  });

  it('rejects zero or negative tickets', async () => {
    const res = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 0 });
    expect(res.status).toBe(400);
  });

  it('rejects non-integer tickets', async () => {
    const res = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1.5 });
    expect(res.status).toBe(400);
  });

  it('rejects booking a past event', async () => {
    await pool.query('DELETE FROM events');
    const past = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'PAST01', name: 'Past Show', venue: 'Hall', category: 'concert', event_date: pastDate, ticket_price: 10, seats_available: 50 });
    const res = await request(app).post(`/api/events/${past.body.id}/book`).set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('admin can add seats', async () => {
    const res = await request(app).post(`/api/events/${eventId}/add-seats`).set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.seats_available).toBe(60);
  });

  it('non-admin cannot add seats', async () => {
    const res = await request(app).post(`/api/events/${eventId}/add-seats`).set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 10 });
    expect(res.status).toBe(403);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the logged-in user bookings', async () => {
    await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 });
    await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${user2Token}`).send({ tickets: 1 });

    const res = await request(app).get('/api/bookings/me').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('user can cancel their own booking', async () => {
    const book = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 2 });
    const res = await request(app).post(`/api/bookings/${book.body.id}/cancel`).set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('cancelled');

    // seats should be restored
    const ev = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    const updated = ev.body.find((e: any) => e.id === eventId);
    expect(updated.seats_available).toBe(10);
  });

  it('another user cannot cancel someone else booking', async () => {
    const book = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 });
    const res = await request(app).post(`/api/bookings/${book.body.id}/cancel`).set('Authorization', `Bearer ${user2Token}`);
    expect(res.status).toBe(403);
  });

  it('cannot cancel an already cancelled booking', async () => {
    const book = await request(app).post(`/api/events/${eventId}/book`).set('Authorization', `Bearer ${userToken}`).send({ tickets: 1 });
    await request(app).post(`/api/bookings/${book.body.id}/cancel`).set('Authorization', `Bearer ${userToken}`);
    const res = await request(app).post(`/api/bookings/${book.body.id}/cancel`).set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(400);
  });
});
