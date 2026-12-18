// Dashboard module
(() => {
  MODULES.dashboard = {
    label: 'Dashboard',
    async render() {
      const s = await api('dashboard');
      if (cur !== 'dashboard') return;
      $('#view').innerHTML = `<h2>Dashboard ${live()}</h2><p class="sub">Overview of orders, production, payments and stock.</p>
      <div class="stats">${statCard('Total Orders', s.totalOrders, can('orders') && "goStat('orders',0)")}${statCard('Pending Orders', s.pending, can('orders') && "goStat('orders',1)")}${statCard('Payments Received', peso(s.sales), can('payments') && "go('payments')")}${statCard('Low Stock Items', s.lowStock, can('materials') && "go('materials')")}</div>
      <div class="grid2"><div class="card"><h3>Recent Orders</h3><div class="tablewrap"><table><tr><th>Order</th><th>Customer</th><th>Product</th><th>Due</th><th>Status</th></tr>
        ${s.recent.map(r => `<tr ${clk('orders', `viewOrder(${r.id})`)}><td class="ref">#${esc(r.code)}</td><td>${esc(r.customer)}</td><td>${esc(r.product)}</td><td>${esc(r.due_date)}</td><td>${badge(r.status)}</td></tr>`).join('')}</table></div></div>
        <div class="card"><h3>Ongoing Orders</h3><div class="tablewrap"><table><tr><th>Order</th><th>Product</th><th>Stage</th><th>Target finish</th></tr>${s.queue.map(q => `<tr ${clk('production', "go('production')")}><td class="ref">${esc(q.track_code || '#' + q.order_code)}</td><td>${esc(q.description)}</td><td>${badge(q.stage)}${q.priority === 'Rush' ? ' <b class="rush">Rush</b>' : ''}</td><td>${esc(q.due_date || q.scheduled_date || '—')}</td></tr>`).join('') || '<tr><td colspan="4">No ongoing orders.</td></tr>'}</table></div></div></div>
      <div class="grid1"><div class="card"><h3>Inventory Alerts</h3>${s.lowItems.map(i => `<p ${clk('materials', "go('materials')")}>${esc(i.name)} — <b>${i.on_hand} ${esc(i.unit)}</b> left (min ${i.reorder_level})</p>`).join('') || '<p>All stocks are healthy.</p>'}</div></div>`;
    }
  };
})();
