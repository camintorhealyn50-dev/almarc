// Print Queue: a live view of ONGOING orders connected to Production (no separate data store).
// Changing a stage here updates the same production record and the linked order status.
// Click any row to open the linked order.
(() => {
  const STAGES = ['Queued', 'Design Prep', 'Printing', 'Finishing', 'Done'];
  let pq = [];

  MODULES.print_queue = {
    label: 'Print Queue',
    sub: 'Ongoing orders from the production board, linked to Orders and Delivery by the concatenated tracking code.',
    async render() {
      try { pq = await api('print-queue'); }
      catch (e) { $('#view').innerHTML = `<p class="err">${e.message}</p>`; return; }
      const w = canEdit('production');

      const rowsHtml = pq.map(r => {
        const stage = w
          ? `<select onclick="event.stopPropagation()" onchange="pqSet(${r.id},this.value)">${STAGES.map(s => `<option ${s === r.stage ? 'selected' : ''}>${s}</option>`).join('')}</select>`
          : badge(r.stage);
        return `<tr class="click" title="Click to open this order" onclick="openOrder('${esc(r.order_code)}')">
          <td class="ref lnk">${esc(r.track_code || '—')}</td>
          <td>${esc(r.product || '—')}</td>
          <td>${esc(r.size || '—')}</td>
          <td>${esc(r.qty || 0)}</td>
          <td>${esc(r.customer || '—')}</td>
          <td>${badge(r.stage)}</td>
          <td>${esc(r.due_date || '—')}</td>
          <td><span class="ref lnk" title="Open order" onclick="event.stopPropagation();openOrder('${esc(r.order_code)}')">#${esc(r.order_code)}</span> ${badge(r.order_status || 'Pending')}${r.delivery_status ? ` · ${esc(r.delivery_status)}` : ''}</td>
          <td>${stage}</td>
        </tr>`;
      }).join('') || '<tr><td colspan="9">No ongoing orders.</td></tr>';

      $('#view').innerHTML = `<div class="top"><div><h2>Print Queue</h2><p class="sub">${MODULES.print_queue.sub}</p></div>
        <div class="tools"><button class="btn ghost" onclick="go('production')">⚙ Production Board</button><button class="btn ghost" onclick="MODULES.print_queue.render()">↻ Refresh</button></div></div>
        <div class="stats">${statCard('In Queue', cnt(pq, r => ['Queued', 'Design Prep'].includes(r.stage)))}${statCard('Printing', cnt(pq, r => r.stage === 'Printing'))}${statCard('Finishing', cnt(pq, r => r.stage === 'Finishing'))}${statCard('Ongoing Orders', pq.length)}</div>
        <div class="card"><div class="tablewrap"><table>
          <tr><th>Tracking Code</th><th>Product</th><th>Size</th><th>Qty</th><th>Customer</th><th>Stage</th><th>Due</th><th>Order / Delivery</th><th></th></tr>
          ${rowsHtml}
        </table></div></div>`;
    }
  };

  window.pqSet = async function (id, stage) {
    const r = pq.find(x => x.id === id); if (!r) return;
    try {
      const d = await api('production/' + id, 'PUT', { order_code: r.order_code, description: r.description, stage, assigned_to: r.assigned_to, scheduled_date: r.scheduled_date, priority: r.priority });
      if (d.warning) alert(d.warning);
      notes(); MODULES.print_queue.render();
    } catch (e) { alert(e.message); MODULES.print_queue.render(); }
  };
})();
