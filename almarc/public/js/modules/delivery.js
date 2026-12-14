// Delivery module (api name: deliveries)
(() => {
  const STATUS = ['Scheduled', 'Preparing', 'Ready', 'Out for Delivery', 'Completed'];

  MODULES.deliveries = {
    label: 'Pickup / Delivery',
    sub: 'Organize pickup and delivery schedules and update fulfillment status.',
    fields: [
      ['order_code', 'Order No.', 'order'], ['recipient', 'Recipient', 'text'], ['type', 'Fulfillment', 'select', ['Pickup', 'Delivery']], ['schedule', 'Schedule', 'date'],
      ['contact', 'Contact', 'text'], ['address', 'Address / Notes', 'text'], ['status', 'Status', 'select', STATUS]],
    stats: [by('Ready for Pickup', 'status', 'Ready'), by('Scheduled', 'status', 'Scheduled'), by('Out for Delivery', 'status', 'Out for Delivery'), by('Completed', 'status', 'Completed')],
    onOrderPick(o, set) { set('recipient', o.customer); }
  };
})();
