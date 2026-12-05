const crypto = require('crypto');
const mysql = require('mysql2/promise');
const cfg = require('./config');
(async () => {
  const c = await mysql.createConnection({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, database: cfg.name });
  const salt = crypto.randomBytes(8).toString('hex');
  const hash = crypto.scryptSync('admin123', salt, 32).toString('hex');
  const [r] = await c.query("UPDATE users SET salt=?, password=?, must_change=1, status='Active' WHERE email='admin@almarc.local'", [salt, hash]);
  console.log(r.affectedRows ? 'Done. Log in with admin@almarc.local / admin123' : 'admin@almarc.local was not found in the users table.');
  await c.end();
})().catch(e => console.error('Failed:', e.message));