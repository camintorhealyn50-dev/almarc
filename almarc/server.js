// Almarc Print Shop - server setup only. The real work lives in routes/ (one file per module).
const express = require('express');
const fs = require('fs');
const os = require('os');
const db = require('./db');

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', 1);
app.use((req, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' }); next(); });
app.use(express.json({ limit: '15mb' }));
fs.mkdirSync('uploads', { recursive: true });
app.use(express.static('public'));

// Public order tracking for customers (no login)
require('./routes/track')(app);

// Login + login check (everything registered after this requires a valid session)
app.use('/api', require('./routes/auth'));

// One file per module
['shared', 'dashboard', 'orders', 'designs', 'inventory', 'suppliers', 'products', 'stock_in', 'usage', 'production', 'print_queue', 'payments', 'delivery', 'reports', 'users', 'logs']
  .forEach(name => require('./routes/' + name)(app));

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown module' }));

const PORT = process.env.PORT || 3000;
const { autoBackup } = require('./routes/logs');

// Connect to MySQL first, then start the web server
db.init().then(async () => {
  await autoBackup(); setInterval(autoBackup, 6 * 3600 * 1000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Almarc system running at http://localhost:${PORT}  (MySQL database: ${require('./config').name})`);
    Object.values(os.networkInterfaces()).flat().filter(n => n.family === 'IPv4' && !n.internal)
      .forEach(n => console.log(`Other computers on the same network can open: http://${n.address}:${PORT}`));
  });
}).catch(e => { console.error('Startup failed:', e.message); process.exit(1); });
