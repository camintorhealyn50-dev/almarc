// Orders module
(() => {
  const STATUS = ['Pending', 'For Approval', 'In Production', 'Ready', 'Completed', 'Outsourced to branch'];

  MODULES.orders = {
    label: 'Orders',
    sub: 'Manage customer requests, designs, payments, and order progress.',
    toolbar: () => can('products') ? '<button class="btn ghost" onclick="go(\'products\')">🏷 Price List</button>' : '',
    fields: [
      ['code', 'Order No. (auto if blank)', 'text'], ['customer', 'Customer Name', 'text'], ['contact', 'Contact No.', 'text'],
      ['messenger_name', 'Messenger Name (Facebook)', 'text'], ['email', 'Email (optional)', 'text'],
      ['organization', 'Organization', 'text'], ['address', 'Address', 'text'],
      ['items', 'Order Items (pick a product from the price list; size in feet for tarpaulin)', 'items'],
      ['product', 'Items', 'hidden'], ['qty', 'Qty', 'hidden'], ['amount', 'Total (₱)', 'hidden'],
      ['order_date', 'Order Date', 'date'], ['due_date', 'Due Date', 'date'], ['status', 'Status', 'select', STATUS]],
    cols: ['code', 'customer', 'product', 'qty', 'amount', 'order_date', 'due_date', 'status'],
    stats: [['All Orders', R => R.length, () => true], by('Pending', 'status', 'Pending'), by('In Production', 'status', 'In Production'), by('Ready for Pickup', 'status', 'Ready'), by('Completed', 'status', 'Completed')]
  };

  // Price list (products and services). Opened from the Orders page.
  MODULES.products = {
    label: 'Price List', parent: 'orders',
    sub: 'Standard prices used for the automatic quotation of an order (per sq ft for tarpaulin, per piece for the others).',
    toolbar: () => '<button class="btn ghost" onclick="go(\'orders\')">← Orders</button>' + (can('product_materials') ? '<button class="btn ghost" onclick="go(\'product_materials\')">🧪 Material Formulas</button>' : ''),
    fields: [['name', 'Product / Service', 'text'], ['unit', 'Priced', 'select', ['per_sqft', 'per_piece']], ['unit_price', 'Unit Price (₱)', 'number'], ['status', 'Status', 'select', ['Active', 'Inactive']]],
    stats: [['Products', R => R.length, () => true], by('Active', 'status', 'Active'), by('Inactive', 'status', 'Inactive')]
  };
})();
