// Design Approval module
(() => {
  const STATUS = ['For Review', 'Awaiting Customer', 'Approved', 'Revision Needed'];

  MODULES.designs = {
    label: 'Design Approval',
    sub: 'Review artwork files, track revisions, and record customer approval.',
    required: ['order_code', 'customer', 'status'],
    sections: [['Order', ['order_code', 'customer', 'product', 'agreed_price']], ['Design file', ['file', 'submitted', 'status', 'revision_notes']], ['Customer approval', ['approval_date', 'approval_method', 'approval_proof']]],
    fields: [
      ['order_code', 'Order No.', 'order'], ['customer', 'Customer', 'text'], ['file', 'Design File', 'file'], ['product', 'Product', 'text'],
      ['submitted', 'Submitted', 'date'], ['revision_notes', 'Revision Notes', 'text'], ['agreed_price', 'Agreed Price (₱)', 'number'],
      ['status', 'Status', 'select', STATUS], ['approval_date', 'Approval Date', 'date'], ['approval_method', 'Approval Method', 'select', 'opt:approval_method'],
      ['approval_proof', 'Proof of Customer Approval (e.g. Messenger screenshot)', 'file'], ['version_no', 'Version', 'hidden']],
    cols: ['order_code', 'customer', 'version_no', 'file', 'product', 'submitted', 'agreed_price', 'status', 'approval_date', 'approval_method', 'approval_proof'],
    stats: [by('For Review', 'status', 'For Review'), by('Awaiting Customer', 'status', 'Awaiting Customer'), by('Approved', 'status', 'Approved'), by('Revision Needed', 'status', 'Revision Needed')],
    onOrderPick(o, set) { set('customer', o.customer); set('product', o.product); set('agreed_price', o.amount); }
  };
})();
