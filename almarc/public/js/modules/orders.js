// Orders module
(() => {
  const STATUS = ['Pending', 'For Approval', 'In Production', 'Ready', 'Completed', 'Outsourced to branch'];

  MODULES.orders = {
    label: 'Orders',
    sub: 'Manage customer requests, designs, payments, and order progress.',
    fields: [
      ['code', 'Order No. (auto if blank)', 'text'], ['customer', 'Customer Name', 'text'], ['contact', 'Contact No. / Messenger Name', 'text'],
      ['organization', 'Organization', 'text'], ['address', 'Address', 'text'],
      ['items', 'Order Items (size in feet; material used = width × height × quantity)', 'items'],
      ['product', 'Items', 'hidden'], ['qty', 'Qty', 'hidden'], ['amount', 'Total (₱)', 'hidden'],
      ['order_date', 'Order Date', 'date'], ['due_date', 'Due Date', 'date'], ['status', 'Status', 'select', STATUS]],
    cols: ['code', 'customer', 'product', 'qty', 'amount', 'order_date', 'due_date', 'status'],
    stats: [['All Orders', R => R.length, () => true], by('Pending', 'status', 'Pending'), by('In Production', 'status', 'In Production'), by('Ready for Pickup', 'status', 'Ready'), by('Completed', 'status', 'Completed')]
  };
})();
