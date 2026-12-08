// Pickup module (api name: deliveries)
(() => {
  const STATUS = ['Scheduled', 'Preparing', 'Ready', 'Out for Pickup', 'Completed'];

  MODULES.deliveries = {
    label: 'Pickup',
    sub: 'Organize pickup schedules and update fulfillment status.',
    fields: [
      ['order_code', 'Order No.', 'order'], ['recipient', 'Recipient', 'text'], ['type', 'Fulfillment', 'select', ['Pickup']], ['schedule', 'Schedule', 'date'],
      ['contact', 'Contact', 'text'], ['address', 'Address / Notes', 'text'], ['status', 'Status', 'select', STATUS]],
    stats: [
      by('Ready for Pickup', 'status', 'Ready'),
      by('Scheduled', 'status', 'Scheduled'),
      by('Out for Pickup', 'status', 'Out for Pickup'),
      by('Completed', 'status', 'Completed')
    ],
    onOrderPick(o, set) { set('recipient', o.customer); }
  };
})();