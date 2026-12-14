// Sales Reports module: clean daily or monthly summary (totals, counts, product/size breakdown).
(() => {
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const todayStr = () => new Date(Date.now() + 288e5).toISOString().slice(0, 10);
  let type = 'monthly', date = todayStr(), month = todayStr().slice(0, 7);

  MODULES.reports = {
    label: 'Sales Reports',
    async render() {
      let s;
      try { s = await api(`reports?type=${type}&date=${date}&month=${month}`); } catch (e) { $('#view').innerHTML = `<p class="err">${e.message}</p>`; return; }
      const mmax = Math.max(1, ...s.monthly), period = type === 'daily' ? s.date : s.month;
      const breakdown = s.breakdown || [], statuses = s.byStatus || [];
      $('#view').innerHTML = `<div class="top"><div><h2>Sales Reports</h2><p class="sub">Clean summary of totals, order counts, and sales by product and size.</p></div>
        <div class="tools"><select id="rtype" onchange="reportPick()"><option value="daily" ${type === 'daily' ? 'selected' : ''}>Daily</option><option value="monthly" ${type === 'monthly' ? 'selected' : ''}>Monthly</option></select>
        ${type === 'daily' ? `<input id="rdate" type="date" value="${date}" onchange="reportPick()">` : `<input id="rmonth" type="month" value="${month}" onchange="reportPick()">`}
        <button class="btn" onclick="window.print()">Print / Save as PDF</button></div></div>
      <div class="stats">${statCard('Report Period', period)}${statCard('Orders', s.totalOrders, "goStat('orders',0)")}${statCard('Total Sales', peso(s.totalSales))}${statCard('Payments Received', peso(s.received), "go('payments')")}${statCard('Outstanding Balance', peso(s.outstanding), "goStat('payments',1)")}</div>
      <div class="grid2">
        <div class="card"><h3>Sales by Product &amp; Size <small>${breakdown.length} line(s)</small></h3><div class="tablewrap"><table><tr><th>Product / Service</th><th>Size</th><th>Qty</th><th>Sales</th></tr>
          ${breakdown.map(b => `<tr><td>${esc(b.product || '—')}</td><td>${esc(b.size || '—')}</td><td>${esc(b.qty || 0)}</td><td>${peso(b.sales)}</td></tr>`).join('') || '<tr><td colspan="4">No sales in this period.</td></tr>'}</table></div></div>
        <div class="card"><h3>Orders by Status <small>${s.totalOrders} order(s)</small></h3><div class="tablewrap"><table><tr><th>Status</th><th>Orders</th><th>Amount</th></tr>
          ${statuses.map(b => `<tr><td>${badge(b.status)}</td><td>${esc(b.count)}</td><td>${peso(b.amount)}</td></tr>`).join('') || '<tr><td colspan="3">No orders in this period.</td></tr>'}</table></div></div></div>
      <div class="card"><h3>Payments Received per Month <small>${s.year}</small></h3>
        <div class="chart">${s.monthly.map((v, i) => `<div title="${MON[i]}: ${peso(v)}"><i style="height:${v / mmax * 85}%"></i>${MON[i]}</div>`).join('')}</div></div>`;
    }
  };

  window.reportPick = function () {
    type = $('#rtype').value;
    if ($('#rdate')) date = $('#rdate').value || date;
    if ($('#rmonth')) month = $('#rmonth').value || month;
    MODULES.reports.render();
  };
})();
