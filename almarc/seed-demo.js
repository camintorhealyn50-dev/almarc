// Demo data: adds 350+ sample (fictional) records so the system can be shown with realistic volume.
// Every order gets a concatenated tracking code (ORD-####-REF-PROD-SIZExQTY) and is linked to
// production, payment, design and delivery records.
// Run once:  node seed-demo.js      (MySQL must be running)
const db = require('./db');
const { makeTrackCode } = require('./lib/codes');

let s = 777; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
const pick = a => a[Math.floor(rnd() * a.length)];
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pad = (n, w) => String(n).padStart(w, '0');
const day = off => { const d = new Date('2026-09-01T00:00:00Z'); d.setUTCDate(d.getUTCDate() + off); return d.toISOString().slice(0, 10); };

async function seed() {
  if (await db.get("SELECT id FROM logs WHERE action='Demo data loaded'")) return console.log('Demo data already loaded - nothing added.');
  const first = ['Maria', 'Jose', 'Ana', 'Mark', 'Joy', 'Ramon', 'Liza', 'Carlo', 'Grace', 'Noel', 'Rhea', 'Jun', 'Mylene', 'Dennis', 'Cherry', 'Arnel', 'Jessa', 'Rey', 'Lorna', 'Paolo', 'Kristine', 'Eric', 'Sheila', 'Bong', 'Nina'];
  const last = ['Santos', 'Reyes', 'Cruz', 'Bautista', 'Garcia', 'Mendoza', 'Flores', 'Villanueva', 'Torres', 'Ramos', 'Aquino', 'Dela Cruz', 'Castillo', 'Navarro', 'Pascual', 'Lopez'];
  const orgs = ['Padada National HS', 'Municipality of Padada', 'Padada Youth Org.', 'Brgy. Piape Council', 'Padada Central Elementary', 'DepEd District Office', 'Padada Rural Health Unit', 'Sta. Cruz Cooperative', 'Walk-in Customer', ''];
  const places = ['Poblacion, Padada', 'Brgy. Piape, Padada', 'Brgy. Lower Katipunan, Padada', 'Brgy. Quirino, Padada', 'Brgy. Harada Butai, Padada', 'Brgy. Almendras, Davao del Sur'];
  const counts = { customers: 0, orders: 0, items: 0, designs: 0, production: 0, payments: 0, deliveries: 0, stock_in: 0, usage: 0, materials: 0, suppliers: 0 };

  // suppliers + extra materials
  const sup = {};
  for (const [n, l] of [['Touchart', 3], ['Local Supplier', 2], ['Davao Print Supply', 4], ['Mindanao Sublimation Hub', 5], ['Sta. Cruz Paper Trading', 3]]) {
    const e = await db.get('SELECT id FROM suppliers WHERE name=?', [n]);
    if (e) sup[n] = e.id; else { sup[n] = (await db.run('INSERT INTO suppliers(name,contact_no,lead_time_days) VALUES(?,?,?)', [n, '0917' + ri(1000000, 9999999), l])).insertId; counts.suppliers++; }
  }
  for (const r of [['Ink - Magenta', 'INK-MG', 'Ink & Toner', 2400, 'ml', 5000, 'Touchart', 0.35], ['Ink - Yellow', 'INK-YL', 'Ink & Toner', 2100, 'ml', 5000, 'Touchart', 0.35], ['Ink - Black', 'INK-BK', 'Ink & Toner', 3000, 'ml', 5000, 'Touchart', 0.3],
    ['Laminating Film', 'LAM-01', 'Finishing', 120, 'sq ft', 100, 'Davao Print Supply', 6], ['Sticker Vinyl', 'VIN-01', 'Printing Media', 300, 'sq ft', 100, 'Davao Print Supply', 12],
    ['Sublimation Paper', 'SUB-01', 'Sublimation', 250, 'pcs', 100, 'Mindanao Sublimation Hub', 3], ['Photo Paper A4', 'PAP-A4', 'Paper', 400, 'pcs', 150, 'Sta. Cruz Paper Trading', 4], ['Magnet Sheet', 'MAG-01', 'Sublimation', 90, 'pcs', 40, 'Local Supplier', 20]]) {
    if (!(await db.get('SELECT id FROM materials WHERE sku=?', [r[1]]))) {
      await db.run('INSERT INTO materials(name,sku,category,on_hand,unit,reorder_level,supplier,cost,supplier_id) VALUES(?,?,?,?,?,?,?,?,?)', [...r, sup[r[6]]]); counts.materials++;
    }
  }
  const mats = await db.all('SELECT id,cost,supplier_id FROM materials');
  const prods = await db.all("SELECT id,name,code,size,unit,unit_price FROM products WHERE status IS NULL OR status<>'Inactive'");
  const users = ['Staff User', 'Andrea M.'];

  // customers
  const custs = [];
  for (let i = 0; i < 40; i++) {
    const name = pick(first) + ' ' + pick(last), org = pick(orgs), contact = '09' + ri(10, 99) + pad(ri(0, 9999999), 7), addr = pick(places);
    const r = await db.run('INSERT INTO customers(name,contact_no,messenger_name,organization,address) VALUES(?,?,?,?,?)', [name, contact, name.split(' ')[0] + ' ' + pick(last), org, addr]);
    custs.push({ id: r.insertId, name, contact, org, addr }); counts.customers++;
  }

  // next order number after the normal AL-#### codes (ignores odd test codes such as AL-03045)
  let code = 0;
  for (const o of await db.all('SELECT code FROM orders')) { const m = /^AL-(\d{4})$/.exec(o.code || ''); if (m && Number(m[1]) < 1000) code = Math.max(code, Number(m[1])); }

  for (let i = 0; i < 50; i++) {
    const c = pick(custs), od = Math.round(i * 2 + ri(0, 1)), due = od + ri(3, 7), age = 104 - od;
    const status = age > 30 ? pick(['Completed', 'Completed', 'Completed', 'Ready']) : age > 14 ? pick(['Completed', 'Completed', 'In Production']) : age > 7 ? pick(['In Production', 'For Approval', 'Pending']) : pick(['Pending', 'For Approval', 'In Production']);
    code++; const oc = 'AL-' + pad(code, 4);
    const items = []; let total = 0;
    for (let k = 0; k < ri(1, 2); k++) {
      const p = pick(prods), qty = p.unit === 'per_sqft' ? ri(1, 4) : ri(1, 50);
      const w = p.unit === 'per_sqft' ? pick([2, 3, 4, 5, 6]) : null, h = p.unit === 'per_sqft' ? pick([2, 3, 4, 6, 8]) : null;
      const size = p.unit === 'per_sqft' ? `${w}x${h} ft` : (p.size || '');
      const line = p.unit === 'per_sqft' ? w * h * qty * p.unit_price : qty * p.unit_price;
      items.push({ p, qty, w, h, size, line }); total += line;
    }
    const o = await db.run('INSERT INTO orders(code,customer,product,qty,amount,order_date,due_date,status,contact,organization,address,customer_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
      [oc, c.name, items.map(x => x.p.name).join(', ').slice(0, 140), items.reduce((a, x) => a + x.qty, 0), total, day(od), day(due), status, c.contact, c.org, c.addr, c.id]);
    counts.orders++;
    for (const x of items) {
      await db.run('INSERT INTO order_items(order_id,product,size,width_ft,height_ft,qty,specs,unit_price,line_total,product_id) VALUES(?,?,?,?,?,?,?,?,?,?)',
        [o.insertId, x.p.name, x.size, x.w, x.h, x.qty, pick(['Glossy', 'Matte', 'With eyelets', 'Full color', 'With lamination']), x.p.unit_price, x.line, x.p.id]); counts.items++;
    }
    // concatenated tracking code (same function the system uses), saved on order, production and delivery
    const f = items[0];
    const track = makeTrackCode({ id: o.insertId, customer: c.name, productCode: f.p.code, product: f.p.name, size: f.size, qty: f.qty });
    await db.run('UPDATE orders SET track_code=? WHERE id=?', [track, o.insertId]);

    // production: every order has one production job
    const stage = status === 'Completed' || status === 'Ready' ? 'Done' : status === 'In Production' ? pick(['Printing', 'Printing', 'Finishing']) : status === 'For Approval' ? 'Design Prep' : 'Queued';
    await db.run('INSERT INTO production(order_code,track_code,description,stage,assigned_to,scheduled_date,priority) VALUES(?,?,?,?,?,?,?)',
      [oc, track, (f.p.name + ' ' + f.size).trim(), stage, 'Staff User', day(due), rnd() < 0.15 ? 'Rush' : 'Normal']); counts.production++;

    if (status !== 'Pending') {
      const ds = status === 'For Approval' ? 'For Review' : pick(['Approved', 'Approved', 'Approved', 'Revision Requested']);
      await db.run('INSERT INTO designs(order_code,customer,file,product,submitted,status,agreed_price,approval_date,approval_method) VALUES(?,?,?,?,?,?,?,?,?)',
        [oc, c.name, 'design-' + oc + '-v1.pdf', f.p.name, day(od + 1), ds, total, ds === 'Approved' ? day(od + 2) : null, ds === 'Approved' ? pick(['Messenger', 'In person', 'SMS']) : null]); counts.designs++;
      const paid = status === 'Completed' || status === 'Ready' ? total : Math.round(total * pick([0.3, 0.5, 0.5, 1]) * 100) / 100;
      await db.run('INSERT INTO payments(ref,order_code,customer,total,paid,method,pay_date,reference_no,verification_status) VALUES(?,?,?,?,?,?,?,?,?)',
        ['PAY-' + pad(100 + i, 4), oc, c.name, total, paid, pick(['Cash', 'GCash', 'Cash', 'Bank Transfer']), day(od + 2), rnd() < 0.4 ? 'GC' + ri(10000000, 99999999) : '', pick(['Verified', 'Verified', 'Pending'])]); counts.payments++;
    }
    if (status === 'Completed' || status === 'Ready' || (status === 'In Production' && rnd() < 0.5)) {
      const dst = status === 'Completed' ? (age > 40 ? 'Completed' : pick(['Scheduled', 'Completed'])) : status === 'Ready' ? 'Ready' : 'Scheduled';
      await db.run('INSERT INTO deliveries(order_code,track_code,recipient,`type`,`schedule`,contact,address,status) VALUES(?,?,?,?,?,?,?,?)',
        [oc, track, c.name, pick(['Pickup', 'Pickup', 'Delivery']), day(due), c.contact, c.addr, dst]); counts.deliveries++;
    }
    for (const [d, a] of [[od, 'Created order'], [od + 2, 'Recorded payment']]) if (rnd() < 0.7)
      await db.run('INSERT INTO logs(`at`,`user`,action,module,detail) VALUES(?,?,?,?,?)', [day(d) + ' ' + pad(ri(8, 17), 2) + ':' + pad(ri(0, 59), 2), pick(users), a, a.includes('pay') ? 'payments' : 'orders', oc]);
  }

  // stock-in and material usage
  for (let i = 0; i < 20; i++) {
    const m = pick(mats), q = ri(5, 50) * 10;
    await db.run('INSERT INTO stock_in(material_id,supplier_id,user_name,qty_received,unit_cost,date_received,remarks) VALUES(?,?,?,?,?,?,?)', [m.id, m.supplier_id || sup['Local Supplier'], 'Staff User', q, m.cost || 1, day(ri(0, 100)), pick(['Regular restock', 'Delivered by supplier', 'Low stock refill'])]);
    await db.run('UPDATE materials SET on_hand=on_hand+? WHERE id=?', [q, m.id]); counts.stock_in++;
  }
  for (const o of await db.all('SELECT code,order_date FROM orders ORDER BY id DESC LIMIT 25')) {
    await db.run('INSERT INTO material_usage(order_code,material_id,qty_used,date_used) VALUES(?,?,?,?)', [o.code, pick(mats).id, ri(2, 40), o.order_date]); counts.usage++;
  }
  await db.run('INSERT INTO logs(`at`,`user`,action,module,detail) VALUES(?,?,?,?,?)', [day(104) + ' 09:00', 'Andrea M.', 'Demo data loaded', 'system', 'Sample records added for demonstration']);
  console.log('Demo data added:', counts, 'TOTAL =', Object.values(counts).reduce((a, b) => a + b, 0));
}


// New dropdown values used by the demo records are added to the dropdown lists
async function syncOptions() {
  const { OPTION_LISTS } = require('./lib/defaults');
  for (const [list, o] of Object.entries(OPTION_LISTS))
    for (const r of await db.all(`SELECT DISTINCT \`${o.col}\` v FROM ${o.table} WHERE \`${o.col}\` IS NOT NULL AND \`${o.col}\`<>''`))
      if (!(await db.get('SELECT 1 x FROM options WHERE list_name=? AND value=?', [list, r.v]))) await db.run('INSERT INTO options(list_name,value) VALUES(?,?)', [list, r.v]);
}
const seedAll = async () => { await seed(); await syncOptions(); };
module.exports = seedAll;
if (require.main === module) db.init().then(seedAll).then(() => process.exit(0)).catch(e => { console.error(e.message); process.exit(1); });
