// Login, logout, change password, and the login check that protects every other /api route.
const express = require('express');
const crypto = require('crypto');
const { db, ACCESS, SESSION_MS, nowStr, log, wrap } = require('../lib/common');

const router = express.Router();
const fails = new Map();

router.post('/login', wrap(async (req, res) => {
  const { email, password, as } = req.body || {};
  const key = req.ip + '|' + String(email).toLowerCase();
  const f = fails.get(key) || { n: 0, t: Date.now() };
  if (Date.now() - f.t > 600000) { f.n = 0; f.t = Date.now(); }
  if (f.n >= 5) return res.status(429).json({ error: 'Too many failed attempts. Try again in 10 minutes.' });
  const u = await db.get("SELECT * FROM users WHERE email=? AND status='Active'", [email || '']);
  if (!u || db.hashPw(password || '', u.salt) !== u.password) {
    f.n++; fails.set(key, f); await log(String(email), 'Failed login', 'auth', req.ip);
    return res.status(401).json({ error: 'Invalid email or password' });
  }
  if (as && (as === 'admin') !== (u.role === 'admin')) return res.status(403).json({ error: `This is ${u.role === 'admin' ? 'an Administrator' : 'a Staff User'} account. Choose the ${u.role === 'admin' ? 'Administrator' : 'Staff User'} tab.` });
  fails.delete(key);
  const token = crypto.randomBytes(24).toString('hex');
  await db.run('DELETE FROM sessions WHERE created<?', [Date.now() - SESSION_MS]);
  await db.run('INSERT INTO sessions(token,user_id,created) VALUES(?,?,?)', [token, u.id, Date.now()]);
  await db.run('UPDATE users SET last_active=? WHERE id=?', [nowStr(), u.id]);
  await log(u.name, 'Login', 'auth', req.ip);
  res.json({ token, name: u.name, role: u.role, allowed: ACCESS[u.role], mustChange: u.must_change === 1 });
}));

// Everything below (and every route registered after this router) needs a valid login
router.use(wrap(async (req, res, next) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const s = await db.get("SELECT u.id,u.role,u.name,u.salt,u.password,u.must_change FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.created>? AND u.status='Active'", [token, Date.now() - SESSION_MS]);
  if (!s) return res.status(401).json({ error: 'Not logged in' });
  if (s.must_change === 1 && !['/password', '/logout'].includes(req.path)) return res.status(403).json({ error: 'You must change your password first', mustChange: true });
  req.user = s; req.token = token; next();
}));

router.post('/logout', wrap(async (req, res) => { await db.run('DELETE FROM sessions WHERE token=?', [req.token]); res.json({ ok: true }); }));

router.post('/password', wrap(async (req, res) => {
  const { old, neu } = req.body || {};
  if (!neu || neu.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });
  if (db.hashPw(old || '', req.user.salt) !== req.user.password) return res.status(400).json({ error: 'Current password is incorrect' });
  const salt = crypto.randomBytes(8).toString('hex');
  await db.run('UPDATE users SET salt=?,password=?,must_change=0 WHERE id=?', [salt, db.hashPw(neu, salt), req.user.id]);
  await log(req.user.name, 'Changed password', 'auth', '');
  res.json({ ok: true });
}));

module.exports = router;
