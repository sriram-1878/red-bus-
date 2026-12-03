/**
 * Elite Miles - Node.js + Express + MongoDB Atlas backend.
 * Demo bus inventory and fares; no real payment is processed.
 */
require('dotenv').config();
const express = require('express');
const path = require('path');
const { MongoClient } = require('mongodb');
const crypto = require('crypto');
const { promisify } = require('util');
const scrypt = promisify(crypto.scrypt);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const ROOT = path.resolve(__dirname, '..');
const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || 'elite_miles';
let bookings, users, sessions;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(ROOT));


// Authentication additions. Existing booking endpoints and data flow are unchanged.
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
async function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = await scrypt(String(password), salt, 64);
  return { salt, hash: derived.toString('hex') };
}
async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await sessions.insertOne({ tokenHash: crypto.createHash('sha256').update(token).digest('hex'),
    userId, createdAt: new Date(), expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) });
  return token;
}
async function findSession(req) {
  const header = String(req.headers.authorization || '');
  if (!header.startsWith('Bearer ')) return null;
  const tokenHash = crypto.createHash('sha256').update(header.slice(7)).digest('hex');
  const session = await sessions.findOne({ tokenHash, expiresAt: { $gt: new Date() } });
  if (!session) return null;
  return users.findOne({ _id: session.userId }, { projection: { passwordHash: 0, passwordSalt: 0 } });
}
app.post('/api/auth/signup', async (req, res) => {
  try {
    if (!users || !sessions) return res.status(503).json({ error: 'Database is not connected.' });
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (name.length < 2) return res.status(400).json({ error: 'Enter your name (at least 2 characters).' });
    if (!emailPattern.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    if (await users.findOne({ email })) return res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
    const secured = await hashPassword(password);
    const result = await users.insertOne({ name, email, passwordHash: secured.hash, passwordSalt: secured.salt, createdAt: new Date() });
    const token = await createSession(result.insertedId);
    res.status(201).json({ token, user: { id: result.insertedId, name, email } });
  } catch (error) { res.status(500).json({ error: 'Could not create account.' }); }
});
app.post('/api/auth/signin', async (req, res) => {
  try {
    if (!users || !sessions) return res.status(503).json({ error: 'Database is not connected.' });
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const user = await users.findOne({ email });
    if (!user) return res.status(401).json({ error: 'Invalid email or password.' });
    const attempt = await scrypt(password, user.passwordSalt, 64);
    const expected = Buffer.from(user.passwordHash, 'hex');
    if (attempt.length !== expected.length || !crypto.timingSafeEqual(attempt, expected))
      return res.status(401).json({ error: 'Invalid email or password.' });
    const token = await createSession(user._id);
    res.json({ token, user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) { res.status(500).json({ error: 'Could not sign in.' }); }
});
app.get('/api/auth/me', async (req, res) => {
  try {
    const user = await findSession(req);
    if (!user) return res.status(401).json({ error: 'Not signed in.' });
    res.json({ user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) { res.status(500).json({ error: 'Could not verify session.' }); }
});
app.post('/api/auth/signout', async (req, res) => {
  try {
    const header = String(req.headers.authorization || '');
    if (header.startsWith('Bearer ') && sessions) {
      const tokenHash = crypto.createHash('sha256').update(header.slice(7)).digest('hex');
      await sessions.deleteOne({ tokenHash });
    }
    res.json({ ok: true });
  } catch (error) { res.status(500).json({ error: 'Could not sign out.' }); }
});

app.get('/api/health', async (req, res) => {
  try {
    if (!bookings) throw new Error('Database is not connected');
    await bookings.database.command({ ping: 1 });
    res.json({ ok: true, service: 'Elite Miles API', database: 'connected', timestamp: new Date().toISOString() });
  } catch (error) {
    res.status(503).json({ ok: false, service: 'Elite Miles API', database: 'disconnected', error: error.message });
  }
});

app.get('/api/buses', (req, res) => {
  res.json({ note: 'Demo inventory only; availability and fares are not live.', buses: [] });
});

app.get('/api/bookings', async (req, res) => {
  try {
    if (!bookings) return res.status(503).json({ error: 'MongoDB is not connected. Check MONGODB_URI.' });
    const filter = {};
    if (req.query.email) filter.email = String(req.query.email).toLowerCase();
    const rows = await bookings.find(filter).sort({ createdAt: -1 }).limit(500).toArray();
    res.json({ bookings: rows });
  } catch (error) {
    res.status(500).json({ error: 'Could not retrieve bookings', details: error.message });
  }
});

app.post('/api/bookings', async (req, res) => {
  try {
    if (!bookings) return res.status(503).json({ error: 'MongoDB is not connected. Check MONGODB_URI.' });
    const body = req.body || {};
    const required = ['name', 'phone', 'email', 'route', 'seats'];
    const missing = required.filter(key => body[key] == null || body[key] === '');
    if (missing.length) return res.status(400).json({ error: 'Missing required fields', fields: missing });
    if (!/^[0-9]{10}$/.test(String(body.phone))) return res.status(400).json({ error: 'Phone must contain 10 digits' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(body.email))) return res.status(400).json({ error: 'Enter a valid email address' });
    if (!Array.isArray(body.seats) || body.seats.length < 1) return res.status(400).json({ error: 'Select at least one seat' });

    const booking = {
      ...body,
      email: String(body.email).toLowerCase(),
      bookingId: body.bookingId || 'EM' + crypto.randomBytes(4).toString('hex').toUpperCase(),
      status: 'Confirmed',
      createdAt: new Date().toISOString()
    };
    await bookings.insertOne(booking);
    res.status(201).json({ booking });
  } catch (error) {
    res.status(500).json({ error: 'Could not save booking', details: error.message });
  }
});

app.delete('/api/bookings/:id', async (req, res) => {
  try {
    if (!bookings) return res.status(503).json({ error: 'MongoDB is not connected. Check MONGODB_URI.' });
    const result = await bookings.deleteOne({ bookingId: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ error: 'Booking not found' });
    res.json({ deleted: true });
  } catch (error) {
    res.status(500).json({ error: 'Could not delete booking', details: error.message });
  }
});

app.get('*', (req, res) => res.sendFile(path.join(ROOT, 'index.html')));

async function start() {
  if (!MONGODB_URI) {
    console.error('MONGODB_URI is missing. Copy .env.example to .env and add your MongoDB Atlas connection string.');
    process.exit(1);
  }
  const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(DB_NAME);
  bookings = db.collection('bookings');
  users = db.collection('users');
  sessions = db.collection('sessions');
  await users.createIndex({ email: 1 }, { unique: true });
  await sessions.createIndex({ tokenHash: 1 }, { unique: true });
  await sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  await bookings.createIndex({ bookingId: 1 }, { unique: true });
  await bookings.createIndex({ email: 1, createdAt: -1 });
  app.listen(PORT, () => console.log(`Elite Miles running at http://localhost:${PORT} | MongoDB: ${DB_NAME}`));
}
start().catch(error => {
  console.error('MongoDB connection failed:', error.message);
  console.error('Check your Atlas URI, database user password, network access allowlist, and internet connection.');
  process.exit(1);
});
