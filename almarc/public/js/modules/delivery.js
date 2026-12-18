// Delivery module (api name: deliveries)
(() => {
  const STATUS = ['Scheduled', 'Preparing', 'Ready', 'Out for Delivery', 'Completed'];
  const setStatus = async (id, status) => {
    const r = rows.find(x => x.id === id);
    try { await api(`deliveries/${id}`, 'PUT', { order_code: r.order_code, track_code: r.track_code, recipient: r.recipient, type: r.type, schedule: r.schedule, contact: r.contact, address: r.address, status }); toast(`Marked ${status}.`); table('deliveries'); notes(); }
    catch (e) { toast(e.message, 'err'); }
  };
  window.delStatus = setStatus;

  MODULES.deliveries = {
    label: 'Pickup / Delivery',
    sub: 'Organize pickup and delivery schedules and update fulfillment status.',
    required: ['order_code', 'recipient', 'type', 'schedule'],
    sections: [['Order', ['order_code', 'recipient', 'contact']], ['Pickup / delivery', ['type', 'schedule', 'address', 'status']]],
    fields: [
      ['order_code', 'Order No.', 'order'], ['track_code', 'Tracking Code', 'hidden'], ['recipient', 'Recipient', 'text'], ['type', 'Fulfillment', 'select', 'opt:delivery_type'], ['schedule', 'Schedule', 'date'],
      ['contact', 'Contact', 'text'], ['address', 'Address / Notes', 'text'], ['status', 'Status', 'select', STATUS]],
    cols: ['order_code', 'track_code', 'recipient', 'type', 'schedule', 'contact', 'address', 'status'],
    stats: [by('Ready for Pickup', 'status', 'Ready'), by('Scheduled', 'status', 'Scheduled'), by('Out for Delivery', 'status', 'Out for Delivery'), by('Completed', 'status', 'Completed')],
    extra: [{ head: 'Products', cell: r => esc(r.order_products || '—') }, { head: 'Production', cell: r => badge(r.production_stage || 'Not started') }, { head: 'Order Status', cell: r => badge(r.order_status || '—') }],
    actions(r) {
      if (!canEdit('deliveries') || ['Completed', 'Cancelled'].includes(r.status)) return '';
      return (r.status !== 'Ready' ? `<button class="link" onclick="delStatus(${r.id},'Ready')">Mark Ready</button>` : '') + `<button class="link ok" onclick="delStatus(${r.id},'Completed')">Complete</button>`;
    },
    onOpen(r, id) { if (!id && $('#f_schedule')) $('#f_schedule').value = new Date(Date.now() + 288e5).toISOString().slice(0, 10); },
    onOrderPick(o, set) { set('recipient', o.customer); set('contact', o.contact); set('address', o.address); }
  };
})();
