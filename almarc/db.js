// MySQL database layer. Creates the database and tables on first run, then adds sample data.
// Usage in the rest of the code (all async):
//   await db.all(sql, [params])   -> array of rows
//   await db.get(sql, [params])   -> first row or undefined
//   await db.run(sql, [params])   -> { insertId, affectedRows }
const mysql = require('mysql2/promise');
const crypto = require('crypto');
const cfg = require('./config');
const { abbr, makeTrackCode } = require('./lib/codes');
const { DEFAULT_PERMS, OPTION_LISTS } = require('./lib/defaults');

const ENGINE = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';

// One CREATE TABLE per table (this is also what the backup file contains)
const TABLES = {
  users: `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120), email VARCHAR(190) NOT NULL UNIQUE, role VARCHAR(20),
    status VARCHAR(20) DEFAULT 'Active', last_active VARCHAR(20), salt VARCHAR(32), password VARCHAR(128), must_change TINYINT DEFAULT 0
  )${ENGINE}`,
  orders: `CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(30), track_code VARCHAR(60), customer VARCHAR(150), product VARCHAR(150), qty INT, amount DOUBLE,
    order_date VARCHAR(20), due_date VARCHAR(20), status VARCHAR(30) DEFAULT 'Pending',
    material_id INT NULL, material_qty DOUBLE NULL, deducted TINYINT DEFAULT 0,
    contact VARCHAR(60), organization VARCHAR(150), address VARCHAR(255)
  )${ENGINE}`,
  order_items: `CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT, product VARCHAR(150), size VARCHAR(40), width_ft DOUBLE, height_ft DOUBLE, qty INT,
    specs VARCHAR(255), unit_price DOUBLE, line_total DOUBLE, material_id INT NULL
  )${ENGINE}`,
  designs: `CREATE TABLE IF NOT EXISTS designs (
    id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), customer VARCHAR(150), file VARCHAR(255), product VARCHAR(150),
    submitted VARCHAR(20), status VARCHAR(30) DEFAULT 'For Review', file_url VARCHAR(255),
    revision_notes VARCHAR(500), agreed_price DOUBLE, approval_date VARCHAR(20), approval_method VARCHAR(30)
  )${ENGINE}`,
  materials: `CREATE TABLE IF NOT EXISTS materials (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150), sku VARCHAR(50), category VARCHAR(80), on_hand DOUBLE,
    unit VARCHAR(30), reorder_level DOUBLE, supplier VARCHAR(150), cost DOUBLE,
    purchase_unit VARCHAR(30), units_per_purchase DOUBLE
  )${ENGINE}`,
  material_usage: `CREATE TABLE IF NOT EXISTS material_usage (
    id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), material_id INT, qty_used DOUBLE, date_used VARCHAR(20)
  )${ENGINE}`,
  production: `CREATE TABLE IF NOT EXISTS production (
    id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), track_code VARCHAR(60), description VARCHAR(255), stage VARCHAR(30) DEFAULT 'Queued', assigned_to VARCHAR(100),
    scheduled_date VARCHAR(20), priority VARCHAR(10) DEFAULT 'Normal'
  )${ENGINE}`,
  payments: `CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY, ref VARCHAR(30), order_code VARCHAR(30), customer VARCHAR(150), total DOUBLE, paid DOUBLE,
    method VARCHAR(30), pay_date VARCHAR(20),
    reference_no VARCHAR(60), verification_status VARCHAR(20) DEFAULT 'Pending'
  )${ENGINE}`,
  deliveries: `CREATE TABLE IF NOT EXISTS deliveries (
    id INT AUTO_INCREMENT PRIMARY KEY, order_code VARCHAR(30), track_code VARCHAR(60), recipient VARCHAR(150), \`type\` VARCHAR(20), \`schedule\` VARCHAR(20),
    contact VARCHAR(50), address VARCHAR(255), status VARCHAR(30) DEFAULT 'Scheduled'
  )${ENGINE}`,
  logs: `CREATE TABLE IF NOT EXISTS logs (
    id INT AUTO_INCREMENT PRIMARY KEY, \`at\` VARCHAR(20), \`user\` VARCHAR(120), action VARCHAR(60), module VARCHAR(40), detail VARCHAR(255)
  )${ENGINE}`,
  customers: `CREATE TABLE IF NOT EXISTS customers (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150), contact_no VARCHAR(60), messenger_name VARCHAR(120), email VARCHAR(190),
    organization VARCHAR(150), address VARCHAR(255)
  )${ENGINE}`,
  suppliers: `CREATE TABLE IF NOT EXISTS suppliers (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150), contact_no VARCHAR(60), lead_time_days INT DEFAULT 0
  )${ENGINE}`,
  products: `CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(150), code VARCHAR(10), size VARCHAR(40),
    unit VARCHAR(20) DEFAULT 'per_piece', unit_price DOUBLE DEFAULT 0, status VARCHAR(20) DEFAULT 'Active'
  )${ENGINE}`,
  product_materials: `CREATE TABLE IF NOT EXISTS product_materials (
    id INT AUTO_INCREMENT PRIMARY KEY, product_id INT, material_id INT, basis VARCHAR(20) DEFAULT 'per_sqft', qty_per_unit DOUBLE DEFAULT 0
  )${ENGINE}`,
  stock_in: `CREATE TABLE IF NOT EXISTS stock_in (
    id INT AUTO_INCREMENT PRIMARY KEY, material_id INT, supplier_id INT NULL, user_name VARCHAR(120), qty_received DOUBLE, unit_cost DOUBLE NULL,
    date_received VARCHAR(20), remarks VARCHAR(255)
  )${ENGINE}`,
  role_permissions: `CREATE TABLE IF NOT EXISTS role_permissions (
    id INT AUTO_INCREMENT PRIMARY KEY, role VARCHAR(20), module VARCHAR(40), can_view TINYINT DEFAULT 0, can_create TINYINT DEFAULT 0, can_edit TINYINT DEFAULT 0, can_delete TINYINT DEFAULT 0
  )${ENGINE}`,
  options: `CREATE TABLE IF NOT EXISTS options (
    id INT AUTO_INCREMENT PRIMARY KEY, list_name VARCHAR(40), value VARCHAR(100)
  )${ENGINE}`,
  sessions: `CREATE TABLE IF NOT EXISTS sessions (
    token VARCHAR(64) PRIMARY KEY, user_id INT, created BIGINT
  )${ENGINE}`
};

let pool = null;
const db = { TABLES };

db.all = async (sql, params = []) => (await pool.query(sql, params))[0];
db.get = async (sql, params = []) => (await db.all(sql, params))[0];
db.run = async (sql, params = []) => {
  const [r] = await pool.query(sql, params);
  return { insertId: r.insertId, affectedRows: r.affectedRows };
};

db.hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
db.newUser = (name, email, role, pw) => {
  const salt = crypto.randomBytes(8).toString('hex');
  return [name, email, role, salt, db.hashPw(pw, salt)];
};

// Text for a SQL backup file (run it in MySQL Workbench to restore)
const sqlValue = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v)
  : "'" + String(v).replace(/[\\'\0\n\r\x1a]/g, c => ({ '\\': '\\\\', "'": "\\'", '\0': '\\0', '\n': '\\n', '\r': '\\r', '\x1a': '\\Z' }[c])) + "'";
db.dump = async () => {
  let out = `-- Almarc Print Shop backup ${new Date().toISOString()}\nSET NAMES utf8mb4;\n\n`;
  for (const [t, ddl] of Object.entries(TABLES)) {
    out += `DROP TABLE IF EXISTS \`${t}\`;\n${ddl};\n`;
    for (const r of await db.all(`SELECT * FROM \`${t}\``)) {
      const cols = Object.keys(r);
      out += `INSERT INTO \`${t}\` (${cols.map(c => '`' + c + '`').join(',')}) VALUES (${cols.map(c => sqlValue(r[c])).join(',')});\n`;
    }
    out += '\n';
  }
  return out;
};

db.addColumns = async () => {
  // Databases made by older versions: add the new columns (an error "duplicate column" just means it is already there)
  for (const [t, col] of [
    ['orders', 'contact VARCHAR(60)'], ['orders', 'organization VARCHAR(150)'], ['orders', 'address VARCHAR(255)'],
    ['designs', 'revision_notes VARCHAR(500)'], ['designs', 'agreed_price DOUBLE'], ['designs', 'approval_date VARCHAR(20)'], ['designs', 'approval_method VARCHAR(30)'],
    ['materials', 'purchase_unit VARCHAR(30)'], ['materials', 'units_per_purchase DOUBLE'],
    ['production', 'scheduled_date VARCHAR(20)'], ['production', "priority VARCHAR(10) DEFAULT 'Normal'"],
    ['orders', 'customer_id INT NULL'], ['order_items', 'product_id INT NULL'],
    ['materials', 'supplier_id INT NULL'], ['material_usage', 'job_id INT NULL'], ['material_usage', 'item_id INT NULL'],
    ['production', 'deducted TINYINT DEFAULT 0'],
    ['designs', 'version_no INT DEFAULT 1'], ['designs', 'approval_proof VARCHAR(255)'], ['designs', 'approval_proof_url VARCHAR(255)'],
    ['payments', 'reference_no VARCHAR(60)'], ['payments', "verification_status VARCHAR(20) DEFAULT 'Pending'"],
    ['orders', 'track_code VARCHAR(60)'], ['order_items', 'size VARCHAR(40)'],
    ['production', 'track_code VARCHAR(60)'], ['deliveries', 'track_code VARCHAR(60)'], ['orders', 'cancel_reason VARCHAR(255)'],
    ['products', 'code VARCHAR(10)'], ['products', 'size VARCHAR(40)']]) {
    try { await pool.query(`ALTER TABLE ${t} ADD COLUMN ${col}`); }
    catch (e) { if (!/duplicate column/i.test(e.message)) throw e; }
  }

};

// Restore a backup made by db.dump(). Every statement is checked first (only our own tables, only DROP / CREATE / INSERT),
// the "sessions" table is left alone so the administrator stays logged in unless the user list changes.
db.restore = async text => {
  const clean = String(text).split(/\r?\n/).filter(l => !/^\s*--/.test(l)).join('\n');
  const plan = [];
  for (const raw of clean.split(/;[ \t]*\n/)) {
    const s = raw.trim().replace(/;$/, ''); if (!s) continue;
    if (/^SET NAMES utf8mb4$/i.test(s)) continue;
    const m = /^DROP TABLE IF EXISTS `(\w+)`$/.exec(s) || /^CREATE TABLE IF NOT EXISTS (\w+) \(/.exec(s) || /^INSERT INTO `(\w+)` \(/.exec(s);
    if (!m) throw new Error('This is not a valid Almarc backup file.');
    if (!TABLES[m[1]]) throw new Error('The backup contains an unknown table: ' + m[1]);
    if (m[1] !== 'sessions') plan.push(s);
  }
  if (!plan.some(s => /^DROP TABLE/.test(s))) throw new Error('This is not a valid Almarc backup file.');
  for (const s of plan.filter(x => !/^INSERT/.test(x))) await pool.query(s);   // 1. drop and re-create the tables
  for (const ddl of Object.values(TABLES)) await pool.query(ddl);              //    tables missing from an older backup
  await db.addColumns();                                                       // 2. columns added in newer versions (before the data goes in)
  for (const s of plan.filter(x => /^INSERT/.test(x))) await pool.query(s);    // 3. the data
  return plan.filter(s => /^INSERT/.test(s)).length;
};

// Connect, create the database + tables if missing, add sample data on the very first run
db.init = async () => {
  try {
    const boot = await mysql.createConnection({ host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password });
    await boot.query(`CREATE DATABASE IF NOT EXISTS \`${cfg.name}\` CHARACTER SET utf8mb4`);
    await boot.end();
  } catch (e) {
    console.error('\nCannot connect to MySQL (' + cfg.user + '@' + cfg.host + ':' + cfg.port + '): ' + (e.code || e.message));
    if (e.code === 'ER_ACCESS_DENIED_ERROR') console.error('Wrong MySQL user or password. Open the .env file in this folder and set DB_USER and DB_PASSWORD (the password you chose when installing MySQL).\n');
    else if (e.code === 'ECONNREFUSED') console.error('MySQL is not running or the port is different. Start the MySQL service (Windows: Win+R > services.msc > MySQL80 > Start) and check DB_PORT in the .env file (default 3306).\n');
    else console.error('Check DB_HOST, DB_PORT, DB_USER and DB_PASSWORD in the .env file.\n');
    process.exit(1);
  }
  pool = mysql.createPool({
    host: cfg.host, port: cfg.port, user: cfg.user, password: cfg.password, database: cfg.name,
    waitForConnections: true, connectionLimit: 10, charset: 'UTF8MB4_UNICODE_CI', decimalNumbers: true
  });
  for (const ddl of Object.values(TABLES)) await pool.query(ddl);

  await db.addColumns();

  if (!(await db.get('SELECT COUNT(*) c FROM users')).c) {
    for (const [n, e, r, p] of [
      ['Andrea M.', 'admin@almarc.local', 'admin', 'admin1234'], ['Staff User', 'staff@almarc.local', 'staff', 'staff123']])
      await db.run('INSERT INTO users(name,email,role,salt,password) VALUES(?,?,?,?,?)', db.newUser(n, e, r, p));

    for (const r of [['AL-0248', 'Padada National HS', 'Tarpaulin 4x8 ft', 1, 2800, '2026-11-12', '2026-11-14', 'In Production'],
      ['AL-0247', 'Municipality of Padada', 'Event backdrop', 1, 4500, '2026-11-12', '2026-11-14', 'For Approval'],
      ['AL-0246', 'Maria L. Santos', 'Customized mugs', 24, 3600, '2026-11-11', '2026-11-15', 'Pending'],
      ['AL-0245', 'Padada Youth Org.', 'Ref magnets', 50, 1750, '2026-11-10', '2026-11-16', 'Completed']])
      await db.run('INSERT INTO orders(code,customer,product,qty,amount,order_date,due_date,status) VALUES(?,?,?,?,?,?,?,?)', r);

    for (const r of [['Tarpaulin 13oz', 'MAT-001', 'Printing Media', 600, 'sq ft', 200, 'Touchart', 9, 'roll', 500],
      ['Ink - Cyan', 'INK-CY', 'Ink & Toner', 1800, 'ml', 5000, 'Touchart', 0.35, 'bottle', 1000],
      ['PVC ID Cards', 'PVC-01', 'ID Supplies', 35, 'pcs', 50, 'Local Supplier', 8, 'pack', 100],
      ['Mug Blanks', 'MUG-01', 'Sublimation', 64, 'pcs', 30, 'Local Supplier', 55, 'box', 12]])
      await db.run('INSERT INTO materials(name,sku,category,on_hand,unit,reorder_level,supplier,cost,purchase_unit,units_per_purchase) VALUES(?,?,?,?,?,?,?,?,?,?)', r);

    for (const o of await db.all('SELECT id,product,qty,amount FROM orders'))
      await db.run('INSERT INTO order_items(order_id,product,qty,unit_price,line_total) VALUES(?,?,?,?,?)', [o.id, o.product, o.qty, o.amount / o.qty, o.amount]);
    await db.run('INSERT INTO payments(ref,order_code,customer,total,paid,method,pay_date) VALUES(?,?,?,?,?,?,?)', ['PAY-0088', 'AL-0248', 'Padada National HS', 2800, 1400, 'Cash', '2026-11-12']);
    await db.run('INSERT INTO production(order_code,description,stage,assigned_to) VALUES(?,?,?,?)', ['AL-0248', 'Tarpaulin 4x8', 'Printing', 'Ramon S.']);
    await db.run('INSERT INTO designs(order_code,customer,file,product,submitted,status) VALUES(?,?,?,?,?,?)', ['AL-0247', 'Municipality of Padada', 'Foundation-Day-v2.pdf', 'Tarpaulin', '2026-11-13', 'For Review']);
    await db.run('INSERT INTO deliveries(order_code,recipient,`type`,`schedule`,contact,address,status) VALUES(?,?,?,?,?,?,?)', ['AL-0248', 'Padada NHS', 'Delivery', '2026-11-14', '09171112048', 'School Office', 'Scheduled']);
  }


  // Products & services (sample values; the owner edits them in the system).
  // Ref Magnets are kept as separate sized/priced products so their size is part of the order and tracking code.
  if (!(await db.get('SELECT COUNT(*) c FROM products')).c) {
    for (const r of [['Tarpaulin', 'TA', '', 'per_sqft', 15], ['PVC ID Card', 'PVC', '', 'per_piece', 150], ['Lamination', 'LM', '', 'per_piece', 150],
      ['Layout Service', 'LY', '', 'per_piece', 150], ['Customized Mug', 'MUG', '', 'per_piece', 150],
      ['Ref Magnet 2x3', 'RM', '2x3 in', 'per_piece', 35], ['Ref Magnet 3x4', 'RM', '3x4 in', 'per_piece', 50]])
      await db.run('INSERT INTO products(name,code,size,unit,unit_price) VALUES(?,?,?,?,?)', r);
    // a sample formula is only added when the material is kept in the expected stock unit
    const mat = async (n, unit) => (await db.get('SELECT id FROM materials WHERE name LIKE ? AND unit=?', [n + '%', unit]) || {}).id;
    const prod = async n => (await db.get('SELECT id FROM products WHERE name=?', [n])).id;
    for (const [p, m, u, b, q] of [['Tarpaulin', 'Tarpaulin', 'sq ft', 'per_sqft', 1], ['Tarpaulin', 'Ink - Cyan', 'ml', 'per_sqft', 0.3], ['PVC ID Card', 'PVC ID', 'pcs', 'per_piece', 1], ['Customized Mug', 'Mug', 'pcs', 'per_piece', 1]]) {
      const mid = await mat(m, u); if (mid) await db.run('INSERT INTO product_materials(product_id,material_id,basis,qty_per_unit) VALUES(?,?,?,?)', [await prod(p), mid, b, q]);
    }
  }
  // Add the Ref Magnet sizes/prices to databases made by older versions
  for (const r of [['Ref Magnet 2x3', 'RM', '2x3 in', 'per_piece', 35], ['Ref Magnet 3x4', 'RM', '3x4 in', 'per_piece', 50]])
    if (!(await db.get('SELECT 1 x FROM products WHERE name=?', [r[0]])))
      await db.run('INSERT INTO products(name,code,size,unit,unit_price) VALUES(?,?,?,?,?)', r);
  // Give existing products a short code used by the tracking code
  for (const p of await db.all("SELECT id,name FROM products WHERE code IS NULL OR code=''"))
    await db.run('UPDATE products SET code=? WHERE id=?', [abbr(p.name), p.id]);
  // Supplier names typed in older versions become supplier records
  for (const m of await db.all("SELECT id,supplier FROM materials WHERE supplier_id IS NULL AND supplier IS NOT NULL AND supplier<>''")) {
    let s = await db.get('SELECT id FROM suppliers WHERE name=?', [m.supplier]);
    if (!s) s = { id: (await db.run('INSERT INTO suppliers(name,lead_time_days) VALUES(?,?)', [m.supplier, 3])).insertId };
    await db.run('UPDATE materials SET supplier_id=? WHERE id=?', [s.id, m.id]);
  }
  // Customers typed in older orders become customer records
  for (const o of await db.all("SELECT id,customer,contact,organization,address FROM orders WHERE customer_id IS NULL AND customer IS NOT NULL AND customer<>''")) {
    let c = await db.get("SELECT id FROM customers WHERE name=? AND COALESCE(contact_no,'')=?", [o.customer, o.contact || '']);
    if (!c) c = { id: (await db.run('INSERT INTO customers(name,contact_no,organization,address) VALUES(?,?,?,?)', [o.customer, o.contact || '', o.organization || '', o.address || ''])).insertId };
    await db.run('UPDATE orders SET customer_id=? WHERE id=?', [c.id, o.id]);
  }

  // Orders made before order items existed get one item built from their old product / qty / amount
  for (const o of await db.all('SELECT id,product,qty,amount FROM orders WHERE id NOT IN (SELECT order_id FROM order_items WHERE order_id IS NOT NULL)'))
    await db.run('INSERT INTO order_items(order_id,product,qty,unit_price,line_total) VALUES(?,?,?,?,?)', [o.id, o.product, o.qty || 1, (o.amount || 0) / (o.qty || 1), o.amount || 0]);

  // Concatenated tracking code on every order: ORD-####-REF-PROD-SIZExQTY
  for (const o of await db.all("SELECT id,code,customer,product,qty FROM orders WHERE track_code IS NULL OR track_code=''")) {
    const it = await db.get('SELECT product,size,width_ft,height_ft,qty,product_id FROM order_items WHERE order_id=? ORDER BY id LIMIT 1', [o.id]);
    const pr = it && it.product_id ? await db.get('SELECT code,size FROM products WHERE id=?', [it.product_id])
      : it ? await db.get('SELECT code,size FROM products WHERE LOWER(name)=LOWER(?)', [it.product]) : null;
    const size = (it && it.size) || (it && it.width_ft > 0 && it.height_ft > 0 ? `${it.width_ft}x${it.height_ft} ft` : (pr && pr.size) || '');
    const track = makeTrackCode({ id: o.id, customer: o.customer, productCode: pr && pr.code, product: (it && it.product) || o.product, size, qty: (it && it.qty) || o.qty });
    await db.run('UPDATE orders SET track_code=? WHERE id=?', [track, o.id]);
  }
  // Older orders without a tracking code get one (customer + product + size + quantity)
  for (const o of await db.all("SELECT id,customer,product,qty FROM orders WHERE track_code IS NULL OR track_code=''")) {
    const it = await db.get('SELECT product,size,qty FROM order_items WHERE order_id=? ORDER BY id LIMIT 1', [o.id]);
    await db.run('UPDATE orders SET track_code=? WHERE id=?', [require('./lib/codes').makeTrackCode({ id: o.id, customer: o.customer, product: (it && it.product) || o.product, size: it && it.size, qty: (it && it.qty) || o.qty }), o.id]);
  }
  // Existing production and delivery rows follow their order's tracking code
  await db.run("UPDATE production SET track_code=(SELECT o.track_code FROM orders o WHERE o.code=production.order_code) WHERE order_code IN (SELECT code FROM orders WHERE track_code IS NOT NULL AND track_code<>'') AND (track_code IS NULL OR track_code<>(SELECT o.track_code FROM orders o WHERE o.code=production.order_code))");
  await db.run("UPDATE deliveries SET track_code=(SELECT o.track_code FROM orders o WHERE o.code=deliveries.order_code) WHERE order_code IN (SELECT code FROM orders WHERE track_code IS NOT NULL AND track_code<>'') AND (track_code IS NULL OR track_code<>(SELECT o.track_code FROM orders o WHERE o.code=deliveries.order_code))");
  // Production states ALL product orders: give any older order a production row
  const stageOf = s => s === 'Completed' || s === 'Ready' ? 'Done' : s === 'In Production' ? 'Printing' : s === 'For Approval' ? 'Design Prep' : 'Queued';
  for (const o of await db.all('SELECT o.id,o.code,o.track_code,o.product,o.qty,o.status FROM orders o WHERE NOT EXISTS (SELECT 1 FROM production p WHERE p.order_code=o.code)')) {
    const it = await db.get('SELECT product,size FROM order_items WHERE order_id=? ORDER BY id LIMIT 1', [o.id]);
    const desc = [(it && it.product) || o.product, it && it.size].filter(Boolean).join(' ');
    await db.run('INSERT INTO production(track_code,order_code,description,stage,priority) VALUES(?,?,?,?,?)', [o.track_code, o.code, desc, stageOf(o.status), 'Normal']);
  }


  // Role permissions and dropdown lists (defaults are added once; later edits in the system are kept)
  for (const [role, mods] of Object.entries(DEFAULT_PERMS))
    for (const [mod, p] of Object.entries(mods))
      if (!(await db.get('SELECT 1 x FROM role_permissions WHERE role=? AND module=?', [role, mod])))
        await db.run('INSERT INTO role_permissions(role,module,can_view,can_create,can_edit,can_delete) VALUES(?,?,?,?,?,?)', [role, mod, ...p]);
  if (!(await db.get('SELECT COUNT(*) c FROM options')).c) {
    for (const [list, o] of Object.entries(OPTION_LISTS)) for (const v of o.values) await db.run('INSERT INTO options(list_name,value) VALUES(?,?)', [list, v]);
    // values already typed in records of older versions stay valid
    for (const [list, o] of Object.entries(OPTION_LISTS))
      for (const r of await db.all(`SELECT DISTINCT \`${o.col}\` v FROM ${o.table} WHERE \`${o.col}\` IS NOT NULL AND \`${o.col}\`<>''`))
        if (!(await db.get('SELECT 1 x FROM options WHERE list_name=? AND value=?', [list, r.v]))) await db.run('INSERT INTO options(list_name,value) VALUES(?,?)', [list, r.v]);
  }

  // Version 5 has two roles only (admin and staff): the older role names become Staff User
  await db.run("UPDATE users SET role='staff' WHERE role NOT IN ('admin','staff')");

  // Teacher / panel test accounts: admin@almarc.local / admin1234 and staff@almarc.local / staff123.
  // An account still on an OLDER default password (admin123, staff1234) is moved to these, and they do not force a password change
  // (change them in Users > Reset Password after the defense). Any other account on a default password must change it at first login.
  const TEST = { 'admin@almarc.local': ['admin1234', ['admin123']], 'staff@almarc.local': ['staff123', ['staff1234']] };
  const DEFAULTS = { 'sales@almarc.local': 'sales123', 'design@almarc.local': 'design123', 'stock@almarc.local': 'stock123', 'production@almarc.local': 'prod123' };
  for (const u of await db.all('SELECT id,email,salt,password FROM users')) {
    const t = TEST[u.email];
    if (t) {
      if (t[1].some(old => db.hashPw(old, u.salt) === u.password)) {
        const salt = require('crypto').randomBytes(8).toString('hex');
        await db.run('UPDATE users SET salt=?,password=?,must_change=0 WHERE id=?', [salt, db.hashPw(t[0], salt), u.id]);
      } else if (db.hashPw(t[0], u.salt) === u.password) await db.run('UPDATE users SET must_change=0 WHERE id=?', [u.id]);
    } else if (DEFAULTS[u.email] && db.hashPw(DEFAULTS[u.email], u.salt) === u.password) await db.run('UPDATE users SET must_change=1 WHERE id=?', [u.id]);
  }
};

module.exports = db;
