// Inventory module (api name: materials)
(() => {
  const low = r => r.on_hand > 0 && r.on_hand <= r.reorder_level, out = r => r.on_hand <= 0;

  MODULES.materials = {
    label: 'Inventory',
    sub: 'Monitor printing materials, stock levels, suppliers, and usage (stock is kept in the unit it is consumed in).',
    cols: ['name', 'sku', 'category', 'on_hand', 'unit', 'reorder_level', 'supplier', 'cost'],
    fields: [
      ['name', 'Material', 'text'], ['sku', 'SKU', 'text'], ['category', 'Category', 'text'], ['on_hand', 'Stock Qty', 'number'], ['unit', 'Stock Unit (e.g. sq ft)', 'text'],
      ['purchase_unit', 'Purchase Unit (e.g. roll)', 'text'], ['units_per_purchase', 'Stock Units per Purchase Unit', 'number'],
      ['reorder_level', 'Reorder Level', 'number'], ['supplier', 'Supplier', 'text'], ['cost', 'Unit Cost (₱)', 'number']],
    stats: [
      ['Total Materials', R => R.length, () => true],
      ['Low Stock', R => cnt(R, low), low],
      ['Out of Stock', R => cnt(R, out), out],
      ['Stock Value', R => peso(sum(R, r => r.on_hand * r.cost))]],
    extra: [{ head: 'In Purchase Units', cell: r => r.units_per_purchase > 0 ? `${Math.round(r.on_hand / r.units_per_purchase * 100) / 100} ${esc(r.purchase_unit || '')}` : '—' },
      { head: 'Stock Status', cell: r => badge(r.on_hand <= 0 ? 'Out of Stock' : r.on_hand <= r.reorder_level ? 'Low Stock' : 'In Stock') }]
  };
})();
