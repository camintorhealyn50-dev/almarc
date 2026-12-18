// Default role permissions and dropdown lists. They are copied into the database the first time the system runs;
// after that the Administrator changes them in the system (Roles & Permissions, Dropdown Lists).
// [view, create, edit, delete] for each module.
const MODULE_LABELS = {
  orders: 'Order Management', designs: 'Design Approval', materials: 'Inventory Management', production: 'Production Management', print_queue: 'Print Queue',
  payments: 'Payment Records', deliveries: 'Pickup Tracking', reports: 'Sales Reports', users: 'User Management', logs: 'Activity Log',
  products: 'Price List', product_materials: 'Material Formulas', suppliers: 'Suppliers', stock_in: 'Stock-in', usage: 'Usage Log',
  options: 'Dropdown Lists', permissions: 'Roles & Permissions'
};
const MODULES_ALL = Object.keys(MODULE_LABELS);

const DEFAULT_PERMS = {
  admin: {
    orders: [1, 1, 1, 1], materials: [1, 1, 1, 1], production: [1, 1, 1, 1], print_queue: [1, 0, 0, 0], payments: [1, 1, 1, 1], deliveries: [1, 1, 1, 1],
    reports: [1, 0, 0, 0], users: [1, 1, 1, 1], logs: [1, 0, 0, 0], products: [1, 1, 1, 1], product_materials: [1, 1, 1, 1], suppliers: [1, 1, 1, 1],
    stock_in: [1, 1, 0, 0], usage: [1, 0, 0, 0], options: [1, 1, 1, 1], permissions: [1, 0, 1, 0], designs: [0, 0, 0, 0]
  },
  staff: {
    orders: [1, 1, 1, 0], designs: [1, 1, 1, 1], materials: [1, 1, 1, 0], production: [1, 1, 1, 0], print_queue: [1, 0, 0, 0], payments: [1, 1, 1, 0], deliveries: [1, 1, 1, 0],
    suppliers: [1, 1, 1, 0], stock_in: [1, 1, 0, 0], usage: [1, 0, 0, 0], logs: [1, 0, 0, 0],
    reports: [0, 0, 0, 0], users: [0, 0, 0, 0], products: [0, 0, 0, 0], product_materials: [0, 0, 0, 0], options: [0, 0, 0, 0], permissions: [0, 0, 0, 0]
  }
};

// Dropdown lists the Administrator can add to, rename and delete. [table, column] says where the value is used.
const OPTION_LISTS = {
  material_category: { label: 'Material category', table: 'materials', col: 'category', values: ['Printing Media', 'Ink & Toner', 'ID Supplies', 'Sublimation', 'Finishing', 'Paper', 'Other'] },
  material_unit: { label: 'Material stock unit', table: 'materials', col: 'unit', values: ['sq ft', 'ml', 'pcs', 'sheet', 'roll', 'bottle', 'box', 'pack', 'kg'] },
  payment_method: { label: 'Payment method', table: 'payments', col: 'method', values: ['Cash', 'GCash', 'Bank Transfer'] },
  approval_method: { label: 'Design approval method', table: 'designs', col: 'approval_method', values: ['In person', 'Messenger', 'Phone call'] },
  delivery_type: { label: 'Pickup / delivery type', table: 'deliveries', col: 'type', values: ['Pickup', 'Delivery'] }
};

module.exports = { MODULE_LABELS, MODULES_ALL, DEFAULT_PERMS, OPTION_LISTS };
