// Dashboard module
(() => {
  const PCT = { 'Queued': 10, 'Design Prep': 30, 'Printing': 60, 'Finishing': 85 };

  MODULES.dashboard = {
    label: 'Dashboard',
    async render() {
      const s = await api('dashboard'), can = x => me.allowed.includes(x);
      $('#view').innerHTML = `<h2>Dashboard</h2><p class="sub">Overview of orders, production, payments and stock.</p>
      <div class="stats">${statCard('Total Orders', s.totalOrders, can('orders') && "goStat('orders',0)")}${statCard('Pending Orders', s.pending, can('orders') && "goStat('orders',1)")}${statCard('Payments Received', peso(s.sales), can('payments') && "go('payments')")}${statCard('Low Stock Items', s.lowStock, can('materials') && "go('materials')")}</div>
      <div class="grid2"><div class="card"><h3>Recent Orders</h3><div class="tablewrap"><table><tr><th>Order</th><th>Customer</th><th>Product</th><th>Due</th><th>Status</th></tr>
        ${s.recent.map(r => `<tr ${clk('orders', `viewOrder(${r.id})`)}><td class="ref">#${esc(r.code)}</td><td>${esc(r.customer)}</td><td>${esc(r.product)}</td><td>${esc(r.due_date)}</td><td>${badge(r.status)}</td></tr>`).join('')}</table></div></div>
        <div class="card"><h3>Production Queue</h3>${s.queue.map(q => `<div ${clk('production', "go('production')")}><div><b class="ref">#${esc(q.order_code)}</b> ${esc(q.description)} <small>· ${esc(q.stage)}</small></div><div class="bar"><i style="width:${PCT[q.stage] || 10}%"></i></div></div>`).join('') || '<p>No active production.</p>'}</div></div>
      <div class="grid2 eq"><div class="card"><h3>Inventory Alerts</h3>${s.lowItems.map(i => `<p ${clk('materials', "go('materials')")}>${esc(i.name)} — <b>${i.on_hand} ${esc(i.unit)}</b> left (min ${i.reorder_level})</p>`).join('') || '<p>All stocks are healthy.</p>'}</div>
        <div class="card"><h3>Quick Actions</h3><div class="qa">
          ${canEdit('orders') ? `<button onclick="quick('orders')">➕ Create order<small>Record a new customer request</small></button>` : ''}
          ${can('designs') ? `<button onclick="go('designs')">🎨 Review designs<small>Approve customer artwork</small></button>` : ''}
          ${can('payments') ? `<button onclick="quick('payments')">💵 Record payment<small>Update payment status</small></button>` : ''}
          ${can('materials') ? `<button onclick="quick('materials')">📦 Add material<small>Register new stock</small></button>` : ''}</div></div></div>`;
    }
  };
})();
