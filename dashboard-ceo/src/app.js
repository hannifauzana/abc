/* Lukisan: setiap elemen data-draw diisi di sini. */
(function () {
  const BIE = (window.BIE = {});

  const fmt = {
    rm: (v) => { const a = Math.abs(v), s = v < 0 ? '-' : ''; if (a >= 1e6) return s + 'RM' + (a / 1e6).toFixed(2) + 'j'; if (a >= 1e3) return s + 'RM' + (a / 1e3).toFixed(1) + 'k'; return s + 'RM' + a.toFixed(0); },
    rmfull: (v) => (v < 0 ? '-' : '') + 'RM' + d3.format(',.0f')(Math.abs(v)),
    pct: (v) => d3.format('.1f')(v) + '%',
    pct0: (v) => d3.format('.0f')(v) + '%',
    spct: (v) => (v > 0 ? '+' : '') + d3.format('.1f')(v) + '%',
    pt: (v) => (v > 0 ? '+' : '') + d3.format('.2f')(v) + ' mata',
    int: (v) => d3.format(',.0f')(v),
    text: (v) => String(v),
  };
  BIE.fmt = (kind, v) => {
    if (v == null || v === '' || (typeof v === 'number' && isNaN(v))) return 'tiada data';
    if (kind === 'text') return String(v);
    if (typeof v !== 'number') return String(v);
    return (fmt[kind] || fmt.text)(v);
  };

  const dec = (s) => decodeURIComponent(s);
  BIE.pick = (el) => {
    const d = dash.data(el.dataset.source);
    if (d.status !== 'ok') return {status: d.status};
    const rows = Array.isArray(d.data) ? d.data : [d.data];
    let row;
    if (el.dataset.where) {
      const conds = el.dataset.where.split('&').map((p) => p.split('=').map(dec));
      row = rows.find((r) => conds.every(([k, v]) => String(r[k]) === v));
    } else row = rows[+(el.dataset.row || 0)];
    return {status: 'ok', value: row ? row[el.dataset.field] : undefined, row};
  };

  const settle = (el, status) => { if (status !== 'loading') el.classList.remove('dash-skeleton'); };

  // Satu nombor atau perkataan.
  dash.draw('v', (el) => {
    const p = BIE.pick(el);
    settle(el, p.status);
    el.classList.remove('tone-ok', 'tone-bad');
    if (p.status !== 'ok') { el.textContent = '—'; return; }
    el.textContent = BIE.fmt(el.dataset.fmt || 'text', p.value);
    const tone = el.dataset.tone;
    if (tone && typeof p.value === 'number' && p.value !== 0) {
      const good = tone === 'up' ? p.value > 0 : p.value < 0;
      el.classList.add(good ? 'tone-ok' : 'tone-bad');
    }
  });

  // Lampu status dengan ikon dan label.
  const LAMPU = {ok: ['●', 'Baik'], warn: ['▲', 'Perhatian'], bad: ['■', 'Kritikal']};
  BIE.lampu = (el, s) => {
    const [ic, lb] = LAMPU[s] || ['○', '—'];
    const i = document.createElement('span'); i.className = 'lampu-ic'; i.setAttribute('aria-hidden', 'true'); i.textContent = ic;
    const t = document.createElement('span'); t.textContent = lb;
    el.replaceChildren(i, t);
    el.className = 'lampu is-' + (s || 'none');
  };
  dash.draw('lampu', (el) => {
    const p = BIE.pick(el);
    if (p.status !== 'ok') { el.textContent = '—'; el.className = 'lampu'; return; }
    BIE.lampu(el, p.value);
  });

  // Jadual: <tbody data-draw="tbl"> di dalam <table data-source data-row-key>.
  dash.draw('tbl', (tb) => {
    const t = tb.closest('table');
    const d = dash.data(t.dataset.source);
    const ths = [...t.querySelectorAll('thead th')];
    const msg = (text) => {
      const tr = document.createElement('tr'); const td = document.createElement('td');
      td.colSpan = ths.length; td.className = 'tbl-msg'; td.textContent = text; tr.appendChild(td); tb.replaceChildren(tr);
    };
    if (d.status === 'loading') { msg('Memuatkan…'); return; }
    if (d.status === 'error') { msg('Data gagal dimuatkan. Lihat Sumber.'); return; }
    if (d.status !== 'ok') { msg('—'); return; }
    let rows = Array.isArray(d.data) ? d.data.slice() : [];
    if (t.dataset.skip) { const [k, v] = t.dataset.skip.split('='); rows = rows.filter((r) => String(r[k]) !== v); }
    if (t.dataset.limit) rows = rows.slice(0, +t.dataset.limit);
    if (!rows.length) { msg(t.dataset.empty || 'Tiada rekod.'); return; }
    const keys = (t.dataset.rowKey || '').split(',').filter(Boolean);
    tb.replaceChildren(...rows.map((r) => {
      const tr = document.createElement('tr');
      if (keys.length) tr.dataset.key = keys.map((k) => encodeURIComponent(String(r[k]))).join(',');
      ths.forEach((th) => {
        const td = document.createElement('td');
        const f = th.dataset.field, kind = th.dataset.fmt || 'text';
        if (kind === 'lampu') { const s = document.createElement('span'); BIE.lampu(s, r[f]); td.appendChild(s); }
        else td.textContent = r[f] == null || r[f] === '' ? '—' : BIE.fmt(kind, r[f]);
        if (th.classList.contains('num')) td.className = 'num';
        if (th.dataset.bad && typeof r[f] === 'number' && r[f] < +th.dataset.bad) td.classList.add('tone-bad');
        tr.appendChild(td);
      });
      return tr;
    }));
  });

  // Tooltip di dalam kotak carta.
  BIE.tip = (box) => {
    let tip = box.querySelector('.tip');
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; box.appendChild(tip); }
    return {
      show(lines, x, y) {
        tip.replaceChildren(...lines.map(([a, b], i) => {
          const d = document.createElement('div'); if (i === 0) d.className = 'tip-h';
          const s1 = document.createElement('span'); s1.textContent = a; d.appendChild(s1);
          if (b != null) { const s2 = document.createElement('b'); s2.textContent = b; d.appendChild(s2); }
          return d;
        }));
        tip.hidden = false;
        const w = tip.offsetWidth, bw = box.clientWidth;
        tip.style.left = Math.max(0, Math.min(bw - w, x - w / 2)) + 'px';
        tip.style.top = Math.max(0, y - tip.offsetHeight - 10) + 'px';
      },
      hide() { tip.hidden = true; },
    };
  };

  // Carta bar berkumpulan, satu paksi.
  BIE.bars = (el, o) => {
    const rows = o.rows;
    el.replaceChildren();
    const W = Math.max(280, el.clientWidth), H = o.height || 240;
    const m = {t: 14, r: 8, b: 26, l: 8};
    const vals = rows.flatMap((r) => o.series.map((s) => r[s.field])).concat(o.target ? rows.map((r) => r[o.target]) : []).filter((v) => v != null);
    const y = d3.scaleLinear().domain([Math.min(0, d3.min(vals) || 0), Math.max(0, d3.max(vals) || 1)]).nice().range([H - m.b, m.t]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', o.aria);
    const ticks = y.ticks(4);
    const tl = svg.append('g').attr('class', 'ytick');
    tl.selectAll('text').data(ticks).join('text').attr('x', 0).attr('y', (d) => y(d) + 4).text((d) => o.tick(d));
    let lw = 0; tl.selectAll('text').each(function () { lw = Math.max(lw, this.getComputedTextLength()); });
    m.l = lw + 8;
    svg.append('g').selectAll('line').data(ticks).join('line').attr('class', (d) => (d === 0 ? 'zero' : 'gl'))
      .attr('x1', m.l).attr('x2', W - m.r).attr('y1', (d) => y(d)).attr('y2', (d) => y(d));
    const x0 = d3.scaleBand().domain(rows.map((r) => r[o.x])).range([m.l, W - m.r]).paddingInner(0.28).paddingOuter(0.1);
    const x1 = d3.scaleBand().domain(o.series.map((s) => s.field)).range([0, x0.bandwidth()]).padding(0.12);
    const every = x0.bandwidth() < 26 ? 2 : 1;
    svg.append('g').attr('class', 'xtick').selectAll('text').data(rows.filter((r, i) => i % every === 0)).join('text')
      .attr('x', (r) => x0(r[o.x]) + x0.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text((r) => o.xlabel ? o.xlabel(r) : r[o.x]);
    const g = svg.append('g');
    o.series.forEach((s, si) => {
      g.selectAll('rect.s' + si).data(rows.filter((r) => r[s.field] != null)).join('rect').attr('class', 's' + si)
        .attr('x', (r) => x0(r[o.x]) + x1(s.field)).attr('width', x1.bandwidth())
        .attr('y', (r) => Math.min(y(r[s.field]), y(0))).attr('height', (r) => Math.max(1, Math.abs(y(r[s.field]) - y(0))))
        .attr('rx', Math.min(3, x1.bandwidth() / 3))
        .style('fill', (r) => (o.negBad && r[s.field] < 0 ? 'var(--cds-chart-status-critical)' : s.color));
    });
    if (o.target) {
      svg.append('g').selectAll('line').data(rows.filter((r) => r[o.target] != null)).join('line').attr('class', 'target')
        .attr('x1', (r) => x0(r[o.x]) - 2).attr('x2', (r) => x0(r[o.x]) + x0.bandwidth() + 2)
        .attr('y1', (r) => y(r[o.target])).attr('y2', (r) => y(r[o.target]));
    }
    const tip = BIE.tip(el);
    svg.append('g').selectAll('rect').data(rows).join('rect').attr('class', 'hit')
      .attr('x', (r) => x0(r[o.x]) - (x0.step() - x0.bandwidth()) / 2).attr('width', x0.step()).attr('y', m.t).attr('height', H - m.t - m.b)
      .on('mousemove', (ev, r) => {
        const lines = [[o.xlabel ? o.xlabel(r) : r[o.x], null]].concat(o.series.map((s) => [s.label, BIE.fmt(o.fmt, r[s.field])]));
        if (o.target) lines.push([o.targetLabel, BIE.fmt(o.fmt, r[o.target])]);
        const [px] = d3.pointer(ev, el);
        tip.show(lines, px, y(d3.max([0].concat(o.series.map((s) => r[s.field] || 0)))));
      })
      .on('mouseleave', () => tip.hide());
  };

  const chartState = (el, id) => {
    const d = dash.data(id);
    if (d.status === 'loading') return null;
    el.classList.remove('dash-skeleton');
    if (d.status === 'error') { el.replaceChildren(); const p = document.createElement('p'); p.className = 'chart-msg'; p.textContent = 'Data gagal dimuatkan. Lihat Sumber.'; el.appendChild(p); return null; }
    if (d.status !== 'ok') return null;
    return d.data;
  };

  dash.draw('c-jualan', (el) => {
    const rows = chartState(el, 'sale_collection'); if (!rows) return;
    BIE.bars(el, {rows, x: 'bulan', fmt: 'rmfull', tick: (v) => (v / 1e6).toFixed(1) + 'j', aria: 'Jualan dan kutipan bulanan 2026 berbanding target bulanan',
      series: [{field: 'jualan_2026', label: 'Jualan', color: dash.colors[0]}, {field: 'kutipan_2026', label: 'Kutipan', color: dash.colors[1]}],
      target: 'target_2026', targetLabel: 'Target'});
  });

  dash.draw('c-np', (el) => {
    const rows = chartState(el, 'akaun_pnl'); if (!rows) return;
    BIE.bars(el, {rows, x: 'bulan', fmt: 'rmfull', tick: (v) => (Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(1) + 'j' : (v / 1e3).toFixed(0) + 'k'), aria: 'Untung bersih setiap bulan 2026', negBad: true,
      series: [{field: 'net_profit', label: 'Untung bersih', color: dash.colors[0]}], height: 200});
  });

  dash.draw('c-ads', (el) => {
    const rows = chartState(el, 'kos_bulanan'); if (!rows) return;
    BIE.bars(el, {rows, x: 'bulan', fmt: 'rmfull', tick: (v) => (v / 1e3).toFixed(0) + 'k', aria: 'Kos iklan setiap bulan 2026 berbanding bajet bulanan', height: 200,
      series: [{field: 'jumlah_ads', label: 'Kos iklan', color: dash.colors[0]}],
      target: 'bajet', targetLabel: 'Bajet'});
  });

  dash.draw('c-staf', (el) => {
    const rows = chartState(el, 'hr'); if (!rows) return;
    BIE.bars(el, {rows, x: 'bulan', xlabel: (r) => String(r.bulan).split(' ')[0], fmt: 'int', tick: (v) => String(v), aria: 'Bilangan staf setiap bulan 2026', height: 180,
      series: [{field: 'staf', label: 'Staf', color: dash.colors[0]}]});
  });

  // Corong jualan: bar mendatar HTML.
  dash.draw('c-corong', (el) => {
    const rows = chartState(el, 'corong'); if (!rows) return;
    const r = rows.find((x) => x.bulan === 'JUMLAH 2026');
    el.replaceChildren();
    if (!r) { const p = document.createElement('p'); p.className = 'chart-msg'; p.textContent = 'Tiada baris JUMLAH 2026.'; el.appendChild(p); return; }
    const st = [['Lead', 'lead'], ['Boleh proses', 'boleh_proses'], ['Appointment', 'appointment'], ['Booking', 'booking'], ['Signed', 'signed']];
    const max = r.lead || 1;
    let prev = null;
    st.forEach(([lb, f]) => {
      const v = r[f];
      const row = document.createElement('div'); row.className = 'fn-row';
      const l = document.createElement('span'); l.className = 'fn-l'; l.textContent = lb;
      const track = document.createElement('span'); track.className = 'fn-track';
      const bar = document.createElement('span'); bar.className = 'fn-bar'; bar.style.width = Math.max(0.6, ((v || 0) / max) * 100) + '%'; bar.style.background = dash.colors[0];
      track.appendChild(bar);
      const n = document.createElement('span'); n.className = 'fn-n';
      n.textContent = v == null ? '—' : d3.format(',')(v) + (prev ? '  (' + d3.format('.1f')((v / prev) * 100) + '%)' : '');
      row.append(l, track, n); el.appendChild(row);
      if (v) prev = v;
    });
  });

  // Warna petak legenda ikut warna siri.
  document.querySelectorAll('.bie [data-sw]').forEach((i) => { i.style.background = dash.colors[+i.dataset.sw]; });

  // Pautan seksyen.
  document.querySelectorAll('.bie-nav a').forEach((a) => a.addEventListener('click', () => dash.setLink(a.getAttribute('href').slice(1))));
})();
