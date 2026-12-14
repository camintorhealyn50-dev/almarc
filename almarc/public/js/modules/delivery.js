// Delivery module (api name: deliveries). Each delivery is linked to its order by tracking code.
(() => {
  const STATUS = ['Scheduled', 'Preparing', 'Ready', 'Out for Delivery', 'Completed'];

  MODULES.deliveries = {
    label: 'Pickup / Delivery',
    sub: 'Organize pickup and delivery schedules and update fulfillment status. The linked order and tracking code are shown for tracing.',
    fields: [
      ['order_code', 'Order No.', 'order'], ['recipient', 'Recipient', 'text'], ['type', 'Fulfillment', 'select', ['Pickup', 'Delivery']], ['schedule', 'Schedule', 'date'],
      ['contact', 'Contact', 'text'], ['address', 'Address / Notes', 'text'], ['status', 'Status', 'select', STATUS]],
    extra: [
      { head: 'Tracking Code', cell: r => `<span class="ref">${esc(r.track_code || '—')}</span>` },
      { head: 'Order Status', cell: r => r.order_status ? badge(r.order_status) : '—' }],
    stats: [by('Ready for Pickup', 'status', 'Ready'), by('Scheduled', 'status', 'Scheduled'), by('Out for Delivery', 'status', 'Out for Delivery'), by('Completed', 'status', 'Completed')],
    onOrderPick(o, set) { set('recipient', o.customer); set('contact', o.contact); set('address', o.address); }
  };
})();
