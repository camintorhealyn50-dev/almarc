// Payments module
const crud = require('../lib/crud');
const { today, nextCode } = require('../lib/common');

module.exports = app => crud(app, 'payments', {
  cols: ['ref', 'order_code', 'customer', 'total', 'paid', 'method', 'pay_date', 'reference_no', 'verification_status'],
  required: ['order_code'],
  validate: async b => {
    if (Number(b.paid) > Number(b.total)) return 'Paid amount cannot exceed the total amount';
    if (b.method === 'GCash' && !String(b.reference_no || '').trim()) return 'Enter the GCash reference number';
    return null;
  },
  async beforeCreate(b) {
    b.ref = b.ref || await nextCode('payments', 'ref', 'PAY-', 4);   // auto reference number
    b.pay_date = b.pay_date || today();
  }
});
