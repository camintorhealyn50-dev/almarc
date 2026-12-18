// Payments module. Actions in the table: Receive Payment (adds to the amount paid) and Verify.
(() => {
  const bal = r => (r.total || 0) - (r.paid || 0);
  MODULES.payments = {
    label: 'Payments',
    sub: 'Record cash and GCash payments straight from the table, with balances and verification.',
    required: ['order_code', 'total', 'method'],
    sections: [['Order', ['order_code', 'customer', 'total']], ['Payment', ['paid', 'method', 'reference_no', 'pay_date']], ['Verification', ['verification_status', 'ref']]],
    fields: [
      ['ref', 'Reference (automatic)', 'text'], ['order_code', 'Order No.', 'order'], ['customer', 'Customer', 'text'], ['total', 'Total Amount (₱)', 'number'],
      ['paid', 'Paid so far (₱)', 'number'], ['method', 'Method', 'select', 'opt:payment_method'], ['reference_no', 'GCash Reference No.', 'text'],
      ['verification_status', 'Verification', 'select', ['Pending', 'Verified']], ['pay_date', 'Date', 'date']],
    cols: ['ref', 'order_code', 'customer', 'total', 'paid', 'method', 'reference_no', 'verification_status', 'pay_date'],
    stats: [
      ['Payments Received', R => peso(sum(R, r => r.paid)), r => r.paid > 0],
      ['Outstanding', R => peso(sum(R, r => bal(r))), r => bal(r) > 0],
      ['Partial Payments', R => cnt(R, r => r.paid > 0 && r.paid < r.total), r => r.paid > 0 && r.paid < r.total],
      ['Unpaid Orders', R => cnt(R, r => r.paid <= 0), r => r.paid <= 0]],
    extra: [
      { head: 'Balance', cell: r => peso(bal(r)) },
      { head: 'Status', cell: r => badge(r.verification_status === 'Refund Due' ? 'Refund Due' : r.paid >= r.total ? 'Paid' : r.paid > 0 ? 'Partial' : 'Unpaid') }],
    onOpen(r, id) { if ($('#f_ref')) $('#f_ref').disabled = true; if (!id && $('#f_paid')) $('#f_paid').value = 0; if (!id && $('#f_pay_date')) $('#f_pay_date').value = new Date(Date.now() + 288e5).toISOString().slice(0, 10); },
    validate: v => { const E = {}; if (Number(v.paid) > Number(v.total)) E.paid = 'Paid amount cannot be more than the total.'; if (v.method === 'GCash' && !String(v.reference_no || '').trim()) E.reference_no = 'Enter the GCash reference number.'; return E; },
    actions(r) {
      if (!canEdit('payments') || r.verification_status === 'Refund Due') return r.verification_status === 'Refund Due' ? '<small class="why">Order cancelled: refund due</small>' : '';
      return (bal(r) > 0 ? `<button class="link ok" onclick="payReceive(${r.id})">Receive Payment</button>` : '') + (r.paid > 0 && r.verification_status !== 'Verified' ? `<button class="link" onclick="payVerify(${r.id})">Verify</button>` : '');
    },
    onOrderPick(o, set) { set('customer', o.customer); set('total', o.amount); }
  };

  window.payReceive = async id => {
    const r = rows.find(x => x.id === id), b = bal(r);
    const ok = await dialog({ title: `Receive payment · ${r.ref}`, ok: 'Receive payment',
      html: `<p class="dmsg">Order <b>${esc(r.order_code)}</b> · ${esc(r.customer)}<br>Total ${peso(r.total)} · Paid ${peso(r.paid)} · <b>Balance ${peso(b)}</b></p>
        <div class="fgrid"><div class="f"><label for="p_amt">Amount received (₱) <i class="req">*</i></label><input id="p_amt" type="number" min="0" step="any" value="${b}"></div>
        <div class="f"><label for="p_m">Method</label><select id="p_m">${optList('payment_method', r.method).map(o => `<option ${o === (r.method || 'Cash') ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>
        <div class="f full" id="p_refbox"><label for="p_ref">GCash reference no. <i class="req">*</i></label><input id="p_ref" value="${esc(r.reference_no || '')}"></div></div>`,
      onOpen() { const t = () => $('#p_refbox').hidden = $('#p_m').value !== 'GCash'; $('#p_m').onchange = t; t(); },
      async onOk() {
        const amount = Number($('#p_amt').value);
        if (!(amount > 0)) throw new Error('Enter the amount received (more than 0).');
        if (amount > b + 0.001) throw new Error(`The amount is more than the balance (${peso(b)}).`);
        if ($('#p_m').value === 'GCash' && !$('#p_ref').value.trim()) throw new Error('Enter the GCash reference number.');
        return api(`payments/${id}/receive`, 'POST', { amount, method: $('#p_m').value, reference_no: $('#p_ref').value.trim() });
      } });
    if (ok) { toast('Payment received.'); table('payments'); notes(); }
  };
  window.payVerify = async id => { try { await api(`payments/${id}/verify`, 'POST'); toast('Payment verified.'); table('payments'); } catch (e) { toast(e.message, 'err'); } };
})();
