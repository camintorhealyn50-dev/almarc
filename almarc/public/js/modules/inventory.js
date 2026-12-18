// Inventory module (api name: materials) and its sub pages: Stock-in, Suppliers, Material Formulas, Usage Log
(() => {
  const low = r => r.on_hand > 0 && r.on_hand <= r.reorder_level;
  const isOut = r => r.on_hand <= 0;
  const back = '<button class="btn ghost" onclick="go(\'materials\')">← Inventory</button>';

  MODULES.materials = {
    label: 'Inventory',
    sub: 'Monitor printing materials, stock levels, suppliers, and usage (stock is kept in the unit it is consumed in).',
    toolbar: () => ['stock_in:📥 Stock-in', 'suppliers:🏭 Suppliers', 'product_materials:🧪 Material Formulas', 'usage:📋 Usage Log'].filter(x => can(x.split(':')[0]))
      .map(x => `<button class="btn ghost" onclick="go('${x.split(':')[0]}')">${x.split(':')[1]}</button>`).join(''),
    required: ['name', 'category', 'unit'],
    sections: [['Material', ['name', 'sku', 'category', 'supplier_id']], ['Stock', ['on_hand', 'unit', 'reorder_level', 'cost']], ['Purchasing', ['purchase_unit', 'units_per_purchase']]],
    cols: ['name', 'sku', 'category', 'on_hand', 'unit', 'reorder_level', 'supplier_id', 'cost'],
    fields: [
      ['name', 'Material', 'text'], ['sku', 'SKU', 'text'], ['category', 'Category', 'select', 'opt:material_category'], ['on_hand', 'Stock Qty (opening balance; later use Stock-in)', 'number'], ['unit', 'Stock Unit', 'select', 'opt:material_unit'],
      ['purchase_unit', 'Purchase Unit (e.g. roll, bottle)', 'text'], ['units_per_purchase', 'Stock Units per Purchase Unit', 'number'],
      ['reorder_level', 'Reorder Level', 'number'], ['supplier_id', 'Supplier', 'supplier'], ['cost', 'Unit Cost (₱ per stock unit)', 'number']],
    stats: [
      ['Total Materials', R => R.length, () => true],
      ['Low Stock', R => cnt(R, low), low],
      ['Out of Stock', R => cnt(R, isOut), isOut],
      ['Stock Value', R => peso(sum(R, r => r.on_hand * r.cost))]],
    extra: [{ head: 'In Purchase Units', cell: r => r.units_per_purchase > 0 ? `${Math.round(r.on_hand / r.units_per_purchase * 100) / 100} ${esc(r.purchase_unit || '')}` : '—' },
      { head: 'Lead Time', cell: r => r.supplier_id ? `${r.lead_time_days || 0} days` : '—' },
      { head: 'Stock Status', cell: r => badge(r.on_hand <= 0 ? 'Out of Stock' : r.on_hand <= r.reorder_level ? 'Low Stock' : 'In Stock') }]
  };

  MODULES.stock_in = {
    label: 'Stock-in Log', parent: 'materials', addOnly: true,
    sub: 'Record stock received from suppliers. The quantity is added to the material automatically; records cannot be edited or deleted.',
    toolbar: () => back,
    required: ['date_received', 'material_id', 'qty_received'], positive: ['qty_received'],
    fields: [['date_received', 'Date Received', 'date'], ['material_id', 'Material', 'material'], ['supplier_id', 'Supplier', 'supplier'],
      ['qty_received', 'Quantity Received (in stock unit, e.g. sq ft, ml, pcs)', 'number'], ['unit_cost', 'Unit Cost (₱ per stock unit, optional)', 'number'],
      ['remarks', 'Remarks', 'text'], ['user_name', 'Received By', 'hidden']],
    stats: [['Deliveries Logged', R => R.length, () => true]]
  };

  MODULES.suppliers = {
    label: 'Suppliers', parent: 'materials',
    sub: 'Suppliers of printing materials and how many days they usually take to deliver (lead time).',
    toolbar: () => back,
    required: ['name'],
    fields: [['name', 'Supplier', 'text'], ['contact_no', 'Contact No.', 'text'], ['lead_time_days', 'Lead Time (days)', 'number']],
    stats: [['Suppliers', R => R.length, () => true]]
  };

  MODULES.product_materials = {
    label: 'Material Formulas', parent: 'materials',
    sub: 'What each product consumes. When a production job reaches Printing, the materials listed here are deducted automatically (and returned if the job goes back or the order is cancelled).',
    toolbar: () => back + (can('products') ? '<button class="btn ghost" onclick="go(\'products\')">🏷 Price List</button>' : ''),
    required: ['product_id', 'material_id', 'qty_per_unit'], positive: ['qty_per_unit'],
    fields: [['product_id', 'Product', 'product'], ['material_id', 'Material', 'material'], ['basis', 'Consumed', 'select', ['per_sqft', 'per_piece']], ['qty_per_unit', 'Quantity per sq ft / per piece (in stock unit)', 'number']],
    stats: [['Formulas', R => R.length, () => true]]
  };

  MODULES.usage = {
    label: 'Usage Log', parent: 'materials', readOnly: true,
    sub: 'Materials deducted automatically when production jobs reached Printing.',
    toolbar: () => back,
    fields: [['date_used', 'Date', 'date'], ['order_code', 'Order No.', 'order'], ['material_id', 'Material', 'material'], ['qty_used', 'Quantity Used', 'number'], ['job_id', 'Job No.', 'number']],
    stats: [['Records', R => R.length, () => true]]
  };
})();
