/* Dependency-free crisp SVG Executive Charts for Vespera Command Center */
window.VesperaCharts = (function () {
  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function renderSparkline(values, color = '#d9bc8c') {
    const data = Array.isArray(values) && values.length ? values : [1, 2, 2, 3, 4, 5];
    const w = 88;
    const h = 28;
    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    const range = Math.max(max - min, 1);
    const pts = data.map((v, i) => {
      const x = (i / Math.max(data.length - 1, 1)) * (w - 4) + 2;
      const y = h - 4 - ((v - min) / range) * (h - 8);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const last = pts[pts.length - 1].split(',');
    return `
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="sparkline" aria-hidden="true">
        <polyline fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" />
        <circle cx="${last[0]}" cy="${last[1]}" r="2.8" fill="${color}" />
      </svg>
    `;
  }

  function renderAreaChart(container, series, formatMoney) {
    if (!container) return;
    const data = Array.isArray(series) && series.length ? series : [];
    const w = 700;
    const h = 240;
    const pad = { top: 20, right: 20, bottom: 34, left: 68 };
    const iw = w - pad.left - pad.right;
    const ih = h - pad.top - pad.bottom;

    const maxVal = Math.max(...data.map((d) => d.revenue || 0), 1000);
    const niceMax = Math.ceil(maxVal / 1000) * 1000 || 1000;

    const points = data.map((d, i) => {
      const x = pad.left + (i / Math.max(data.length - 1, 1)) * iw;
      const y = pad.top + ih - ((d.revenue || 0) / niceMax) * ih;
      return { x, y, ...d };
    });

    const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const areaPath = points.length
      ? `${linePath} L${points[points.length - 1].x.toFixed(1)},${(pad.top + ih).toFixed(1)} L${points[0].x.toFixed(1)},${(pad.top + ih).toFixed(1)} Z`
      : '';

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const y = pad.top + ih - t * ih;
      const val = t * niceMax;
      return `
        <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${w - pad.right}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3 4"/>
        <text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#8b93a7" font-size="10.5" font-family="JetBrains Mono, monospace">${esc(formatMoney(val, true))}</text>
      `;
    }).join('');

    const xLabels = points.map((p) =>
      `<text x="${p.x.toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="#8b93a7" font-size="11" font-family="Plus Jakarta Sans, sans-serif">${esc(p.label)}</text>`
    ).join('');

    const dots = points.map((p, i) =>
      `<circle class="chart-dot" data-idx="${i}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="var(--accent)" stroke="#07090e" stroke-width="2" />`
    ).join('');

    container.innerHTML = `
      <div class="svg-chart-wrap">
        <svg viewBox="0 0 ${w} ${h}" class="svg-chart">
          <defs>
            <linearGradient id="vspAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.34"/>
              <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.01"/>
            </linearGradient>
          </defs>
          ${yTicks}
          <path d="${areaPath}" fill="url(#vspAreaGrad)"/>
          <path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
          ${dots}
          ${xLabels}
        </svg>
        <div class="chart-tooltip hidden"></div>
      </div>
    `;

    const tip = container.querySelector('.chart-tooltip');
    container.querySelectorAll('.chart-dot').forEach((dot) => {
      dot.addEventListener('mouseenter', (e) => {
        const idx = Number(dot.getAttribute('data-idx'));
        const p = points[idx];
        if (!p || !tip) return;
        tip.innerHTML = `<strong>${esc(p.label)}</strong><div class="mono">${esc(formatMoney(p.revenue))}</div><div class="muted">${p.orders || 0} order(s)</div>`;
        tip.style.left = `${(p.x / w) * 100}%`;
        tip.style.top = `${Math.max(8, (p.y / h) * 100 - 16)}%`;
        tip.classList.remove('hidden');
      });
      dot.addEventListener('mouseleave', () => tip && tip.classList.add('hidden'));
    });
  }

  function renderDonutChart(container, segments, formatMoney, centerLabel = 'TOTAL') {
    if (!container) return;
    const palette = ['#d9bc8c', '#38bdf8', '#34d399', '#a78bfa', '#f472b6'];
    const total = segments.reduce((s, d) => s + Number(d.value || 0), 0);
    const r = 56;
    const cx = 76;
    const cy = 76;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    const arcs = total > 0
      ? segments.map((seg, i) => {
          const frac = Number(seg.value || 0) / total;
          const dash = frac * circ;
          const color = seg.color || palette[i % palette.length];
          const el = `<circle r="${r}" cx="${cx}" cy="${cy}" fill="transparent" stroke="${color}" stroke-width="18" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
          offset += dash;
          return el;
        }).join('')
      : `<circle r="${r}" cx="${cx}" cy="${cy}" fill="transparent" stroke="rgba(255,255,255,0.08)" stroke-width="18" />`;

    const legend = segments.length
      ? segments.map((seg, i) => {
          const color = seg.color || palette[i % palette.length];
          const pct = total > 0 ? Math.round((Number(seg.value || 0) / total) * 100) : 0;
          return `
            <div class="donut-legend-row">
              <span class="legend-swatch" style="background:${color}"></span>
              <span class="legend-label">${esc(seg.label)}</span>
              <span class="legend-val mono">${pct}% · ${esc(formatMoney(seg.value, true))}</span>
            </div>
          `;
        }).join('')
      : '<div class="muted">No payment records yet.</div>';

    container.innerHTML = `
      <div class="donut-layout">
        <div class="donut-svg-box">
          <svg viewBox="0 0 152 152" width="152" height="152">
            <circle r="${r}" cx="${cx}" cy="${cy}" fill="transparent" stroke="rgba(255,255,255,0.06)" stroke-width="18" />
            ${arcs}
          </svg>
          <div class="donut-center">
            <span class="donut-center-lbl">${esc(centerLabel)}</span>
            <strong class="mono">${esc(formatMoney(total, true))}</strong>
          </div>
        </div>
        <div class="donut-legend">${legend}</div>
      </div>
    `;
  }

  function renderHorizontalBars(container, items, formatMoney) {
    if (!container) return;
    if (!items || !items.length) {
      container.innerHTML = '<div class="muted">No data available yet.</div>';
      return;
    }
    const max = Math.max(...items.map((x) => Number(x.value || 0)), 1);
    container.innerHTML = `
      <div class="hbar-list">
        ${items.map((item) => {
          const pct = Math.max(3, Math.round((Number(item.value || 0) / max) * 100));
          return `
            <div class="hbar-row">
              <div class="hbar-head">
                <span class="hbar-title">${esc(item.label)} ${item.meta ? `<em class="muted">· ${esc(item.meta)}</em>` : ''}</span>
                <span class="mono hbar-val">${esc(formatMoney(item.value))}</span>
              </div>
              <div class="hbar-track"><div class="hbar-fill" style="width:${pct}%"></div></div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  return { renderSparkline, renderAreaChart, renderDonutChart, renderHorizontalBars };
})();
