// Production module: live kanban board, drag cards between stages. Tracking code links each card to its order, print queue and delivery.
(() => {
  const STAGES = ['Queued', 'Design Prep', 'Printing', 'Finishing', 'Done'];

  MODULES.production = {
    label: 'Production',
    sub: 'Live board of confirmed orders. Drag cards between stages; materials are deducted when a job reaches Printing.',
    board: true,
    required: ['order_code'],
    fields: [
      ['order_code', 'Order No.', 'order'], ['description', 'Description', 'text'], ['stage', 'Stage', 'select', STAGES], ['assigned_to', 'Assigned To', 'text'],
      ['scheduled_date', 'Scheduled Date', 'date'], ['priority', 'Priority', 'select', ['Normal', 'Rush']]],
    stats: [by('Queued', 'stage', 'Queued'), ['In Progress', R => cnt(R, r => ['Design Prep', 'Printing', 'Finishing'].includes(r.stage)), r => ['Design Prep', 'Printing', 'Finishing'].includes(r.stage)], by('Completed', 'stage', 'Done')],
    onOrderPick(o, set) { set('description', o.product); },
    drawBoard(list) {
      const w = canEdit('production');
      $('#board').innerHTML = STAGES.map(s => {
        // Queue order: Rush jobs first, then Normal jobs; inside each group the earliest due date comes first
        const c = list.filter(r => r.stage === s).sort((a, b) => (b.priority === 'Rush') - (a.priority === 'Rush') || String(a.due_date || '9999').localeCompare(String(b.due_date || '9999')));
        return `<div class="col" ondragover="event.preventDefault()" ondrop="dropCard(event,'${s}')"><div class="colh">${s.toUpperCase()}<span>${c.length} orders</span></div>` +
          c.map(r => `<div class="kcard" title="${w ? 'Click to view details, drag to move' : 'Click to view'}" onclick="${w ? `openModal(${r.id})` : `openOrder('${esc(r.order_code)}')`}" draggable="${w}" ondragstart="event.dataTransfer.setData('text/plain',${r.id})"><b class="ref">${esc(r.track_code || '#' + r.order_code)}</b><div>${esc(r.customer || '')} · ${esc(r.order_products || r.description)}</div><small>Qty: ${esc(r.order_qty || '')} | Order: ${esc(r.order_status || '—')} | Pickup/Delivery: ${esc(r.delivery_status || 'Not scheduled')}</small>${r.assigned_to ? `<small>Assigned to: ${esc(r.assigned_to)}</small>` : ''}${r.scheduled_date ? `<small>Scheduled: ${esc(r.scheduled_date)}</small>` : ''}${r.due_date ? `<small>Due: ${esc(r.due_date)}</small>` : ''}${r.priority === 'Rush' ? '<small class="rush">RUSH ORDER</small>' : ''}` +
            (w && s !== 'Done' ? `<div class="mv">${STAGES[STAGES.indexOf(s) + 1] ? `<button class="link" onclick="event.stopPropagation();moveStage(${r.id},'${STAGES[STAGES.indexOf(s) + 1]}')">Move to ${STAGES[STAGES.indexOf(s) + 1]} ›</button>` : ''}</div>` : '') + '</div>').join('') + '</div>';
      }).join('');
    }
  };

  window.moveStage = async function (id, stage) {
    const r = rows.find(x => x.id === id) || (window.pqRows || []).find(x => x.id === id);
    if (!r || r.stage === stage) return;
    try {
      const d = await api(`production/${id}`, 'PUT', { order_code: r.order_code, description: r.description, stage, assigned_to: r.assigned_to, scheduled_date: r.scheduled_date, priority: r.priority });
      toast(`${r.track_code || r.order_code} moved to ${stage}.`); if (d.warning) toast(d.warning, 'warn');
    } catch (err) { toast(err.message, 'err'); }
    if (cur === 'production') { rows = await api('production'); filter(); } else if (MODULES[cur].render) MODULES[cur].render(cur);
    notes();
  };
  window.dropCard = function (e, stage) { e.preventDefault(); moveStage(Number(e.dataTransfer.getData('text/plain')), stage); };
})();
