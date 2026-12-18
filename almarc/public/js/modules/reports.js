// Sales Reports module: daily or monthly report of orders and payments (Owner and Sales Staff)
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
      $('#view').innerHTML = `<div class="top"><div><h2>Sales Reports</h2><p class="sub">Daily or monthly summary of orders, payments received, and outstanding balances.</p></div>
        <div class="tools"><select id="rtype" onchange="reportPick()"><option value="daily" ${type === 'daily' ? 'selected' : ''}>Daily</option><option value="monthly" ${type === 'monthly' ? 'selected' : ''}>Monthly</option></select>
        ${type === 'daily' ? `<input id="rdate" type="date" value="${date}" onchange="reportPick()">` : `<input id="rmonth" type="month" value="${month}" onchange="reportPick()">`}
        <button class="btn" onclick="window.print()">Print / Save as PDF</button></div></div>
      <div class="stats">${statCard('Report Period', period)}${statCard('Orders', s.totalOrders, "goStat('orders',0)")}${statCard('Total Sales', peso(s.totalSales))}${statCard('Payments Received', peso(s.received), "go('payments')")}${statCard('Outstanding Balance', peso(s.outstanding), "goStat('payments',1)")}</div>
      <div class="card"><h3>Sales by Product &amp; Size <small>${period} (cancelled orders and quotations are not counted)</small></h3><div class="tablewrap"><table><tr><th>Product / Service</th><th>Size</th><th>Orders</th><th>Qty sold</th><th>Sales</th></tr>
        ${s.byProduct.map(p => `<tr><td>${esc(p.product)}</td><td>${esc(p.size)}</td><td>${p.orders}</td><td>${p.qty}</td><td>${peso(p.sales)}</td></tr>`).join('') || '<tr><td colspan="5">No sales in this period.</td></tr>'}</table></div>
        <h3 style="margin-top:14px">Orders by Status</h3><p class="sub"> ${Object.entries(s.byStatus).map(([k, v]) => badge(k) + ' ' + v).join(' &nbsp; ') || '—'}</p></div>
      <div class="card"><h3>Orders <small>${s.totalOrders} order(s) dated ${period}</small></h3><div class="tablewrap"><table><tr><th>Order</th><th>Customer</th><th>Product</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th></tr>
        ${s.orders.map(o => `<tr ${clk('orders', `openOrder('${esc(o.code)}')`)}><td class="ref">#${esc(o.code)}</td><td>${esc(o.customer)}</td><td>${esc(o.product)}</td><td>${esc(o.order_date)}</td><td>${peso(o.amount)}</td><td>${peso(o.paid)}</td><td>${peso(o.balance)}</td><td>${badge(o.status)}</td></tr>`).join('') || '<tr><td colspan="8">No orders in this period.</td></tr>'}</table></div></div>
      <div class="card"><h3>Payments <small>${s.payments.length} payment(s) dated ${period}</small></h3><div class="tablewrap"><table><tr><th>Ref</th><th>Order</th><th>Customer</th><th>Date</th><th>Method</th><th>GCash Ref. No.</th><th>Verification</th><th>Amount</th></tr>
        ${s.payments.map(p => `<tr><td class="ref">${esc(p.ref)}</td><td class="ref">#${esc(p.order_code)}</td><td>${esc(p.customer)}</td><td>${esc(p.pay_date)}</td><td>${esc(p.method)}</td><td>${esc(p.reference_no || '—')}</td><td>${badge(p.verification_status || 'Pending')}</td><td>${peso(p.paid)}</td></tr>`).join('') || '<tr><td colspan="8">No payments in this period.</td></tr>'}</table></div></div>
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
