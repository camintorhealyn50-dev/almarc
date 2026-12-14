// Production module: states ALL product orders, kanban board, drag cards between stages.
// Product / size / quantity come from the linked order, so the board stays in sync automatically.
(() => {
  const STAGES = ['Queued', 'Design Prep', 'Printing', 'Finishing', 'Done'];

  MODULES.production = {
    label: 'Production',
    sub: 'All product orders with their tracking code, product, size, quantity and stage. Drag cards between stages to update progress.',
    board: true,
    fields: [
      ['order_code', 'Order No.', 'order'], ['description', 'Description', 'text'], ['stage', 'Stage', 'select', STAGES], ['assigned_to', 'Assigned To', 'text'],
      ['scheduled_date', 'Scheduled Date', 'date'], ['priority', 'Priority', 'select', ['Normal', 'Rush']]],
    stats: [['All Product Orders', R => R.length, () => true], by('Queued', 'stage', 'Queued'), ['In Progress', R => cnt(R, r => ['Design Prep', 'Printing', 'Finishing'].includes(r.stage)), r => ['Design Prep', 'Printing', 'Finishing'].includes(r.stage)], by('Completed', 'stage', 'Done')],
    onOrderPick(o, set) { set('description', o.product); },
    drawBoard(list) {
      const w = canEdit('production');
      $('#board').innerHTML = STAGES.map(s => {
        // Queue order: Rush jobs first, then Normal jobs; inside each group the earliest due date comes first
        const c = list.filter(r => r.stage === s).sort((a, b) => (b.priority === 'Rush') - (a.priority === 'Rush') || String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')));
        return `<div class="col" ondragover="event.preventDefault()" ondrop="dropCard(event,'${s}')"><div class="colh">${s.toUpperCase()}<span>${c.length} orders</span></div>` +
          c.map(r => `<div class="kcard" title="Click to view details, drag to move" onclick="openModal(${r.id})" draggable="true" ondragstart="event.dataTransfer.setData('text/plain',${r.id})"><b class="ref">${esc(r.track_code || ('#' + r.order_code))}</b><div>${esc(r.product || r.description || '—')}${r.size ? ' · ' + esc(r.size) : ''}</div><small>Qty: ${esc(r.qty || 0)} · ${esc(r.customer || '—')}</small><small>Order #${esc(r.order_code)}${r.delivery_status ? ' · Delivery: ' + esc(r.delivery_status) : ''}</small>${r.scheduled_date ? `<small>Scheduled: ${esc(r.scheduled_date)}</small>` : ''}${r.due_date ? `<small>Due: ${esc(r.due_date)}</small>` : ''}${r.priority === 'Rush' ? '<small class="rush">RUSH ORDER</small>' : ''}` +
            (w ? `<div><button class="link" onclick="event.stopPropagation();openModal(${r.id})">View details</button><button class="link" onclick="event.stopPropagation();del(${r.id})">Delete</button></div>` : '') + '</div>').join('') + '</div>';
      }).join('');
    }
  };

  window.dropCard = async function (e, stage) {
    e.preventDefault();
    const id = Number(e.dataTransfer.getData('text/plain')), r = rows.find(x => x.id === id);
    if (!r || r.stage === stage) return;
    try { const d = await api(`production/${id}`, 'PUT', { ...r, stage }); if (d.warning) alert(d.warning); table('production'); notes(); } catch (err) { alert(err.message); }
  };
})();
