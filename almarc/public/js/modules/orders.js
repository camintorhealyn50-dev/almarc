// Orders module
(() => {
  const STATUS = ['Pending', 'For Approval', 'In Production', 'Ready', 'Completed', 'Outsourced to branch'];

  MODULES.orders = {
    label: 'Orders',
    sub: 'Manage customer requests, item sizes, quantities, tracking codes, designs, payments, and order progress.',
    toolbar: () => can('products') ? '<button class="btn ghost" onclick="go(\'products\')">🏷 Products &amp; Services</button>' : '',
    fields: [
      ['code', 'Order No. (auto if blank)', 'text'], ['customer', 'Customer Name', 'text'], ['contact', 'Contact No.', 'text'],
      ['messenger_name', 'Messenger Name (Facebook)', 'text'], ['email', 'Email (optional)', 'text'],
      ['organization', 'Organization', 'text'], ['address', 'Address', 'text'],
      ['items', 'Order Items (product/service, size, quantity; size in feet for per sq ft products)', 'items'],
      ['product', 'Items', 'hidden'], ['qty', 'Qty', 'hidden'], ['amount', 'Total (₱)', 'hidden'],
      ['order_date', 'Order Date', 'date'], ['due_date', 'Due Date', 'date'], ['status', 'Status', 'select', STATUS]],
    cols: ['code', 'customer', 'product', 'qty', 'amount', 'due_date', 'status'],
    extra: [
      { head: 'Tracking Code', cell: r => `<span class="ref">${esc(r.track_code || '—')}</span>` },
      { head: 'Size', cell: r => esc((r.items && r.items[0] && r.items[0].size) || '—') },
      { head: 'Delivery', cell: r => r.delivery_status ? badge(r.delivery_status) : '—' }],
    stats: [['All Orders', R => R.length, () => true], by('Pending', 'status', 'Pending'), by('In Production', 'status', 'In Production'), by('Ready for Pickup', 'status', 'Ready'), by('Completed', 'status', 'Completed')]
  };

  // Products & Services (the price list). Opened from the Orders page.
  MODULES.products = {
    label: 'Products & Services', parent: 'orders',
    sub: 'Maintain products offered and services, including Ref Magnets with their sizes and prices, used for automatic quotation and tracking codes.',
    toolbar: () => '<button class="btn ghost" onclick="go(\'orders\')">← Orders</button>' + (can('product_materials') ? '<button class="btn ghost" onclick="go(\'product_materials\')">🧪 Material Formulas</button>' : ''),
    fields: [['name', 'Product / Service', 'text'], ['code', 'Short Code (e.g. RM)', 'text'], ['size', 'Standard Size (e.g. 2x3 in)', 'text'],
      ['unit', 'Priced', 'select', ['per_sqft', 'per_piece']], ['unit_price', 'Unit Price (₱)', 'number'], ['status', 'Status', 'select', ['Active', 'Inactive']]],
    stats: [['Products & Services', R => R.length, () => true], by('Active', 'status', 'Active'), by('Inactive', 'status', 'Inactive')]
  };
})();
