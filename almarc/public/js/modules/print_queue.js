// Print Queue: a live view of the ONGOING orders connected to Production (no separate data).
// Changing a stage here changes the same production job and the linked order. Click a row to open the order.
(() => {
  const STAGES = ['Queued', 'Design Prep', 'Printing', 'Finishing', 'Done'];
  window.pqRows = [];

  MODULES.print_queue = {
    label: 'Print Queue',
    sub: 'Ongoing orders from the production board, linked to Orders and Delivery by the tracking code.',
    async render() {
      let pq;
      try { pq = window.pqRows = await api('print-queue'); } catch (e) { $('#view').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
      if (cur !== 'print_queue') return;
      const w = canEdit('production'), q = ($('#search').value || '').toLowerCase().trim();
      const list = pq.filter(r => !q || JSON.stringify(Object.values(r)).toLowerCase().includes(q));
      const body = list.map(r => `<tr class="click" title="Click to open this order" onclick="openOrder('${esc(r.order_code)}')">
          <td class="ref lnk">${esc(r.track_code || '—')}</td><td>${esc(r.product || '—')}</td><td>${esc(r.size || '—')}</td><td>${esc(r.qty || 0)}</td><td>${esc(r.customer || '—')}</td>
          <td>${badge(r.stage)}${r.priority === 'Rush' ? ' <b class="rush">Rush</b>' : ''}</td><td>${esc(r.due_date || '—')}</td>
          <td><span class="ref">#${esc(r.order_code)}</span> ${badge(r.order_status || 'Pending')}${r.delivery_status ? ` · ${esc(r.delivery_status)}` : ''}</td>
          <td onclick="event.stopPropagation()">${w ? `<select aria-label="Stage" onchange="moveStage(${r.id},this.value)">${STAGES.map(s => `<option ${s === r.stage ? 'selected' : ''}>${s}</option>`).join('')}</select>` : ''}</td></tr>`).join('') || '<tr><td colspan="9">No ongoing orders.</td></tr>';
      const keep = document.activeElement && document.activeElement.id === 'psearch';
      $('#view').innerHTML = `<div class="top"><div><h2>Print Queue ${live()}</h2><p class="sub">${MODULES.print_queue.sub}</p></div>
        <div class="tools"><input id="psearch" class="psearch" type="search" placeholder="🔍 Search print queue..." value="${esc($('#search').value)}" oninput="$('#search').value=this.value;MODULES.print_queue.render()">${can('production') ? '<button class="btn ghost" onclick="go(\'production\')">⚙ Production Board</button>' : ''}</div></div>
        <div class="stats">${statCard('In Queue', cnt(pq, r => ['Queued', 'Design Prep'].includes(r.stage)))}${statCard('Printing', cnt(pq, r => r.stage === 'Printing'))}${statCard('Finishing', cnt(pq, r => r.stage === 'Finishing'))}${statCard('Ongoing Orders', pq.length)}</div>
        <div class="card"><div class="tablewrap"><table><tr><th>Tracking Code</th><th>Product</th><th>Size</th><th>Qty</th><th>Customer</th><th>Stage</th><th>Due</th><th>Order / Delivery</th><th>Move to</th></tr>${body}</table></div></div>`;
      if (keep) { const p = $('#psearch'); p.focus(); p.setSelectionRange(p.value.length, p.value.length); }
    }
  };
})();
