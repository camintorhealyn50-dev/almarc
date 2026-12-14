// Payments module
(() => {
  MODULES.payments = {
    label: 'Payments',
    sub: 'Record cash and GCash payments (with the GCash reference number), balances, and verification.',
    fields: [
      ['ref', 'Reference (auto if blank)', 'text'], ['order_code', 'Order No.', 'order'], ['customer', 'Customer', 'text'], ['total', 'Total Amount (₱)', 'number'],
      ['paid', 'Paid (₱)', 'number'], ['method', 'Method', 'select', ['Cash', 'GCash']], ['reference_no', 'GCash Reference No.', 'text'],
      ['verification_status', 'Verification', 'select', ['Pending', 'Verified']], ['pay_date', 'Date', 'date']],
    stats: [
      ['Payments Received', R => peso(sum(R, r => r.paid)), r => r.paid > 0],
      ['Outstanding', R => peso(sum(R, r => r.total - r.paid)), r => r.total - r.paid > 0],
      ['Partial Payments', R => cnt(R, r => r.paid > 0 && r.paid < r.total), r => r.paid > 0 && r.paid < r.total],
      ['Unpaid Orders', R => cnt(R, r => r.paid <= 0), r => r.paid <= 0]],
    extra: [
      { head: 'Balance', cell: r => peso(r.total - r.paid) },
      { head: 'Status', cell: r => badge(r.paid >= r.total ? 'Paid' : r.paid > 0 ? 'Partial' : 'Unpaid') }],
    onOrderPick(o, set) { set('customer', o.customer); set('total', o.amount); }
  };
})();
