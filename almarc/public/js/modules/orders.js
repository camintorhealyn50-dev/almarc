// Orders module.  Flow: Quotation -> Confirm (customer agrees) -> Pending -> For Approval -> In Production -> Ready -> Completed.  An order can be cancelled (with a reason) until it is completed.
(() => {
  const STATUS = ['Quotation', 'Pending', 'For Approval', 'In Production', 'Ready', 'Completed'];

  MODULES.orders = {
    label: 'Orders',
    sub: 'Quotation, confirmation, production, payment and pickup/delivery of each customer order. Every order has a tracking code.',
    toolbar: () => can('products') ? '<button class="btn ghost" onclick="go(\'products\')">🏷 Price List</button>' : '',
    required: ['customer', 'contact'],
    sections: [
      ['1. Customer', ['customer', 'contact', 'messenger_name', 'email', 'organization', 'address']],
      ['2. Order items', ['items']],
      ['3. Schedule and status', ['order_date', 'due_date', 'status', 'code']]],
    fields: [
      ['customer', 'Customer Name', 'text'], ['contact', 'Contact No.', 'text'],
      ['messenger_name', 'Messenger Name (Facebook)', 'text'], ['email', 'Email (optional)', 'text'],
      ['organization', 'Organization', 'text'], ['address', 'Address', 'text'],
      ['items', 'Order Items', 'items'],
      ['track_code', 'Tracking Code', 'hidden'], ['items_text', 'Items (size x qty)', 'hidden'], ['production_stage', 'Production', 'hidden'], ['delivery_status', 'Pickup / Delivery', 'hidden'], ['qty', 'Qty', 'hidden'], ['amount', 'Total (₱)', 'hidden'],
      ['order_date', 'Order Date', 'date'], ['due_date', 'Due Date', 'date'], ['status', 'Status', 'select', STATUS], ['code', 'Order No. (automatic)', 'text']],
    filterOpts: [...STATUS, 'Cancelled'],
    cols: ['code', 'track_code', 'customer', 'items_text', 'amount', 'due_date', 'production_stage', 'delivery_status', 'status'],
    stats: [['All Orders', R => R.length, () => true], by('Quotation', 'status', 'Quotation'), by('Pending', 'status', 'Pending'), by('In Production', 'status', 'In Production'), by('Ready for Pickup', 'status', 'Ready'), by('Completed', 'status', 'Completed'), by('Cancelled', 'status', 'Cancelled')],
    locked: r => r.status === 'Cancelled',
    rowClass: r => r.status === 'Cancelled' ? 'cancelled' : '',
    onOpen(r, id) {
      if ($('#f_code')) { $('#f_code').disabled = true; if (!id) $('#f_code').value = 'automatic'; }
      if (!id && $('#f_status')) { $('#f_status').value = 'Quotation'; }
      if ($('#f_order_date') && !id) $('#f_order_date').value = new Date(Date.now() + 288e5).toISOString().slice(0, 10);
      if (id && r.status === 'Quotation' && $('#f_status')) $('#f_status').title = 'Use the Confirm button when the customer agrees';
    },
    validate: v => v.due_date && v.order_date && v.due_date < v.order_date ? { due_date: 'The due date cannot be earlier than the order date.' } : null,
    actions(r) {
      const w = canEdit('orders'); let h = `<button class="link" onclick="orderPrint(${r.id})">Print</button>`;
      if (w && r.status === 'Quotation') h += `<button class="link ok" onclick="orderConfirm(${r.id})">Confirm</button>`;
      if (w && !['Completed', 'Cancelled'].includes(r.status)) h += `<button class="link dng" onclick="orderCancel(${r.id})">Cancel</button>`;
      if (r.status === 'Cancelled') h = `<small class="why" title="${esc(r.cancel_reason || '')}">Cancelled: ${esc((r.cancel_reason || '—').slice(0, 40))}</small>`;
      return h;
    }
  };

  window.orderConfirm = async id => {
    const r = rows.find(x => x.id === id);
    if (!(await confirmBox(`Confirm quotation ${r.code}? The customer agreed, so the order goes to production and the print queue.`, 'Confirm order'))) return;
    try { await api(`orders/${id}/confirm`, 'POST'); toast(`${r.code} confirmed. It is now in the production queue.`); table('orders'); notes(); } catch (e) { toast(e.message, 'err'); }
  };
  window.orderCancel = async id => {
    const r = rows.find(x => x.id === id);
    const ok = await dialog({ title: `Cancel order ${r.code}`, danger: true, ok: 'Cancel order', cancel: 'Keep order',
      html: `<p class="dmsg">Production stops, materials already used go back to stock, and any payment is marked <b>Refund Due</b>. This cannot be undone.</p><div class="f"><label for="c_reason">Reason for cancelling <i class="req">*</i></label><input id="c_reason" maxlength="200" placeholder="e.g. Customer changed mind"></div>`,
      async onOk() { const reason = $('#c_reason').value.trim(); if (reason.length < 3) throw new Error('Enter the reason for cancelling (at least 3 characters).'); return api(`orders/${id}/cancel`, 'POST', { reason }); } });
    if (ok) { toast(ok.refund > 0 ? `${r.code} cancelled. A refund of ${peso(ok.refund)} is due to the customer.` : `${r.code} cancelled.`, 'warn'); table('orders'); notes(); }
  };
  // Printable quotation / order slip
  window.orderPrint = id => {
    const r = rows.find(x => x.id === id), w = window.open('', '_blank', 'width=820,height=900'); if (!w) { toast('Allow pop-ups to print the quotation.', 'warn'); return; }
    const items = (r.items && r.items.length ? r.items : [{ product: r.product, qty: r.qty, unit_price: r.amount / (r.qty || 1), line_total: r.amount }]);
    const t = r.status === 'Quotation' ? 'QUOTATION' : 'ORDER SLIP';
    w.document.write(`<!DOCTYPE html><html><head><title>${t} ${esc(r.code)}</title><style>body{font-family:Arial,sans-serif;margin:36px;color:#111}h1{margin:0;font-size:26px}small{color:#555}table{width:100%;border-collapse:collapse;margin:18px 0}th,td{border:1px solid #bbb;padding:7px 9px;text-align:left;font-size:14px}th{background:#f0f2f7}.r{text-align:right}.tot{font-size:18px;text-align:right;font-weight:bold}.sig{display:flex;justify-content:space-between;margin-top:60px}.sig div{border-top:1px solid #333;width:42%;text-align:center;padding-top:4px;font-size:13px}</style></head><body>
      <h1>ALMARC PRINT SHOP</h1><small>Padada, Davao del Sur</small><h2>${t}</h2>
      <p><b>No.:</b> ${esc(r.code)} &nbsp; <b>Tracking code:</b> ${esc(r.track_code || '')}<br><b>Date:</b> ${esc(r.order_date || '')} &nbsp; <b>Due:</b> ${esc(r.due_date || '—')}<br><b>Customer:</b> ${esc(r.customer)} ${r.organization ? '(' + esc(r.organization) + ')' : ''}<br><b>Contact:</b> ${esc(r.contact || '—')}</p>
      <table><tr><th>Product / Service</th><th>Size</th><th class="r">Qty</th><th class="r">Unit price</th><th class="r">Total</th></tr>
      ${items.map(i => `<tr><td>${esc(i.product)}${i.specs ? '<br><small>' + esc(i.specs) + '</small>' : ''}</td><td>${esc(sizeText(i))}</td><td class="r">${i.qty}</td><td class="r">₱${Number(i.unit_price || 0).toLocaleString()}</td><td class="r">₱${Number(i.line_total || 0).toLocaleString()}</td></tr>`).join('')}</table>
      <p class="tot">Total: ₱${Number(r.amount || 0).toLocaleString()}</p>
      <p><small>${r.status === 'Quotation' ? 'This quotation is an estimate. The order starts after the customer confirms it.' : 'Track this order online with the tracking code and your contact number.'}</small></p>
      <div class="sig"><div>Customer signature</div><div>Almarc representative</div></div><script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  };

  // Price list (products and services). Opened from the Orders page.
  MODULES.products = {
    label: 'Price List', parent: 'orders',
    sub: 'Standard prices used for the automatic quotation of an order (per sq ft for tarpaulin, per piece for the others).',
    toolbar: () => '<button class="btn ghost" onclick="go(\'orders\')">← Orders</button>' + (can('product_materials') ? '<button class="btn ghost" onclick="go(\'product_materials\')">🧪 Material Formulas</button>' : ''),
    required: ['name', 'unit_price'],
    fields: [['name', 'Product / Service', 'text'], ['code', 'Short Code (tracking code)', 'text'], ['size', 'Standard Size (e.g. 2x3 in)', 'text'], ['unit', 'Priced', 'select', ['per_sqft', 'per_piece']], ['unit_price', 'Unit Price (₱)', 'number'], ['status', 'Status', 'select', ['Active', 'Inactive']]],
    stats: [['Products', R => R.length, () => true], by('Active', 'status', 'Active'), by('Inactive', 'status', 'Inactive')]
  };
})();
