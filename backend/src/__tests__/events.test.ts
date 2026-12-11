import request from 'supertest';
import app from '../app';
import pool from '../db/pool';

let adminToken: string;
let userToken: string;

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
  `);

  // create admin user directly
  const bcrypt = require('bcryptjs');
  const hash = await bcrypt.hash('adminpass', 10);
  await pool.query(
    "INSERT INTO users (name, email, password_hash, role) VALUES ('Admin', 'admin@test.com', $1, 'admin')",
    [hash]
  );
  const adminRes = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: 'adminpass' });
  adminToken = adminRes.body.token;

  const userRes = await request(app).post('/api/auth/register').send({ name: 'User', email: 'user@test.com', password: 'userpass' });
  userToken = userRes.body.token;
});

afterAll(async () => {
  await pool.query('DROP TABLE IF EXISTS events CASCADE');
  await pool.query('DROP TABLE IF EXISTS users CASCADE');
  await pool.end();
});

afterEach(async () => {
  await pool.query('DELETE FROM events');
});

const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

describe('POST /api/events', () => {
  it('admin can create an event', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'EVT001', name: 'Rock Concert', venue: 'Arena', category: 'concert', event_date: futureDate, ticket_price: 50, seats_available: 100 });
    expect(res.status).toBe(201);
    expect(res.body.event_code).toBe('EVT001');
  });

  it('rejects duplicate event code', async () => {
    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'EVT001', name: 'Rock Concert', venue: 'Arena', category: 'concert', event_date: futureDate, ticket_price: 50, seats_available: 100 });
    const res = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'EVT001', name: 'Other', venue: 'Venue', category: 'sports', event_date: futureDate, ticket_price: 20, seats_available: 50 });
    expect(res.status).toBe(409);
  });

  it('non-admin cannot create event', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ event_code: 'EVT002', name: 'Show', venue: 'Hall', category: 'theatre', event_date: futureDate, ticket_price: 30, seats_available: 60 });
    expect(res.status).toBe(403);
  });

  it('unauthenticated request is rejected', async () => {
    const res = await request(app).post('/api/events').send({ event_code: 'EVT003' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/events', () => {
  it('returns list of upcoming events', async () => {
    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'EVT010', name: 'Jazz Night', venue: 'Club', category: 'concert', event_date: futureDate, ticket_price: 40, seats_available: 80 });
    const res = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'S001', name: 'Tech Conference', venue: 'Convention Center', category: 'conference', event_date: futureDate, ticket_price: 100, seats_available: 200 });
    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'S002', name: 'Football Match', venue: 'Stadium', category: 'sports', event_date: futureDate, ticket_price: 25, seats_available: 500 });
  });

  it('searches by name', async () => {
    const res = await request(app).get('/api/events/search?name=Tech').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].name).toBe('Tech Conference');
  });

  it('searches by category', async () => {
    const res = await request(app).get('/api/events/search?category=sports').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body[0].category).toBe('sports');
  });

  it('searches by price range', async () => {
    const res = await request(app).get('/api/events/search?min_price=20&max_price=50').set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.every((e: any) => e.ticket_price >= 20 && e.ticket_price <= 50)).toBe(true);
  });
});

describe('PUT /api/events/:id', () => {
  it('admin can update an event', async () => {
    const create = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'UPD001', name: 'Old Name', venue: 'Venue', category: 'concert', event_date: futureDate, ticket_price: 50, seats_available: 100 });
    const id = create.body.id;
    const res = await request(app).put(`/api/events/${id}`).set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'New Name' });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('New Name');
  });

  it('rejects update to duplicate event code', async () => {
    await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'CODE_A', name: 'Event A', venue: 'V', category: 'concert', event_date: futureDate, ticket_price: 10, seats_available: 10 });
    const b = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'CODE_B', name: 'Event B', venue: 'V', category: 'concert', event_date: futureDate, ticket_price: 10, seats_available: 10 });
    const res = await request(app).put(`/api/events/${b.body.id}`).set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'CODE_A' });
    expect(res.status).toBe(409);
  });
});

describe('DELETE /api/events/:id', () => {
  it('admin can delete an event', async () => {
    const create = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'DEL001', name: 'Delete Me', venue: 'V', category: 'concert', event_date: futureDate, ticket_price: 10, seats_available: 10 });
    const res = await request(app).delete(`/api/events/${create.body.id}`).set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });

  it('non-admin cannot delete', async () => {
    const create = await request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`)
      .send({ event_code: 'DEL002', name: 'Keep Me', venue: 'V', category: 'concert', event_date: futureDate, ticket_price: 10, seats_available: 10 });
    const res = await request(app).delete(`/api/events/${create.body.id}`).set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });
});
