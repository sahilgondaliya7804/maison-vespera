/* Vespera Autonomous MNC Enterprise Modules */
window.VesperaEnterprise = (function () {
  let warRoomTimer = null;
  let pimSelected = new Set();
  let copilotHistory = [
    { role: 'ai', text: 'Vespera Co-Pilot online. Ask me about 30-day demand forecasts, stockout risks, GST/VAT regional status, OMS routing SLAs, or security anomalies.' },
  ];

  function stopWarRoomPoll() {
    if (warRoomTimer) {
      clearInterval(warRoomTimer);
      warRoomTimer = null;
    }
  }

  function createViews(ctx) {
    const { state, api, esc, formatMoney, fmtDate, toast, statusBadge, openModal, closeModal, openDrawer, navigate, reloadAll } = ctx;

    /* ==================== 1. LIVE WAR ROOM ==================== */
    async function renderWarRoom(root) {
      stopWarRoomPoll();
      const loadAndPaint = async () => {
        if (state.activeView !== 'warroom') { stopWarRoomPoll(); return; }
        let data;
        try {
          data = await api('/api/admin/enterprise/warroom');
        } catch (err) {
          root.innerHTML = `<div class="auth-error">${esc(err.message)}</div>`;
          return;
        }
        const ov = data.overview || {};
        const anomalies = data.anomalies || [];
        const criticalCount = anomalies.filter((a) => a.severity === 'CRITICAL').length;
        const badgeEl = document.getElementById('navBadgeAnomalies');
        if (badgeEl) badgeEl.textContent = anomalies.length;

        root.innerHTML = `
          <div class="war-ticker-bar">
            <span class="badge badge-ruby">LIVE WAR ROOM</span>
            <span>UTC SYNC: <strong>${esc(new Date(data.timestamp).toLocaleTimeString('en-IN'))}</strong></span>
            <span>ACTIVE REGIONS: <strong>${(data.regions || []).filter((r) => r.active).length}/${(data.regions || []).length}</strong></span>
            <span>WORKFLOWS ARMED: <strong>${data.workflowsActive}</strong></span>
            <span>ROLLBACK SNAPSHOTS: <strong>${data.snapshotsCount}</strong></span>
            <span>GATEWAY VARIANCE: <strong>${esc(formatMoney(data.reconciliation?.varianceUsd || 0))}</strong></span>
          </div>

          <div class="toolbar">
            <div class="muted">Real-time autonomous command pulse (auto-refreshes every 5s).</div>
            <div class="toolbar-group">
              <button class="btn-outline btn-sm" id="wrAutoRoute">Auto-Route Orders</button>
              <button class="btn-outline btn-sm" id="wrRunWf">Execute Workflows</button>
              <button class="btn-outline btn-sm" id="wrRecon">Reconcile Gateways</button>
              <button class="btn-primary btn-sm" id="wrSnap">+ Safety Snapshot</button>
            </div>
          </div>

          <div class="warroom-grid">
            <div class="war-tile">
              <div class="kpi-label">Live Gross GMV</div>
              <div class="kpi-value" style="margin:6px 0">${esc(formatMoney(ov.totalRevenue))}</div>
              <div class="muted" style="font-size:11.5px">${ov.totalOrders} orders · ${ov.fulfillmentRate}% fulfilled</div>
            </div>
            <div class="war-tile">
              <div class="kpi-label">30-Day AI Forecast</div>
              <div class="kpi-value" style="margin:6px 0;color:var(--accent-bright)">${esc(formatMoney(data.projected30dRevenueUsd, true))}</div>
              <div class="muted" style="font-size:11.5px">Predictive sell-through model</div>
            </div>
            <div class="war-tile ${criticalCount ? 'critical' : ''}">
              <div class="kpi-label">Active Anomalies</div>
              <div class="kpi-value" style="margin:6px 0;color:${criticalCount ? 'var(--ruby)' : 'var(--emerald)'}">${anomalies.length}</div>
              <div class="muted" style="font-size:11.5px">${criticalCount} critical alert(s)</div>
            </div>
            <div class="war-tile">
              <div class="kpi-label">Net Settled Funds</div>
              <div class="kpi-value" style="margin:6px 0;color:var(--emerald)">${esc(formatMoney(data.reconciliation?.totalSettledUsd || 0, true))}</div>
              <div class="muted" style="font-size:11.5px">${esc(formatMoney(data.reconciliation?.totalFeesUsd || 0))} gateway fees</div>
            </div>
          </div>

          <div class="war-regions">
            ${(data.regions || []).map((r) => `
              <div class="region-beacon ${r.active ? 'online' : 'paused'}">
                <div class="region-code">
                  <span>${esc(r.code)} · ${esc(r.currency)}</span>
                  <span class="sec-dot" style="background:${r.active ? 'var(--emerald)' : 'var(--ruby)'};box-shadow:none"></span>
                </div>
                <strong style="font-size:12.5px">${esc(r.name)}</strong>
                <div class="muted mono" style="font-size:10.5px">${esc(r.taxType)} ${r.taxRate}% · ${r.sharePct}% share</div>
              </div>
            `).join('')}
          </div>

          <div class="grid-2">
            <div class="card">
              <div class="card-head"><h3 class="card-title">Real-Time Anomaly Alerts</h3><button class="btn-outline btn-sm" id="wrGoCopilot">Open Co-Pilot &rarr;</button></div>
              <div class="feed-list">
                ${anomalies.map((a) => `
                  <div class="anomaly-card ${esc(a.severity)}">
                    <div>
                      <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px">${statusBadge(a.severity)}<span class="mono muted" style="font-size:10.5px">${esc(a.category)}</span></div>
                      <strong>${esc(a.title)}</strong>
                      <div class="muted" style="font-size:11.5px;margin-top:2px">${esc(a.detail)}</div>
                    </div>
                    <button class="btn-outline btn-sm" data-wr-nav="${esc(a.targetView)}">${esc(a.recommendedAction)} &rarr;</button>
                  </div>
                `).join('') || '<div class="muted">Zero anomalies detected across global telemetry.</div>'}
              </div>
            </div>
            <div class="card">
              <div class="card-head"><h3 class="card-title">Global Bonded Hub Utilization</h3><button class="btn-outline btn-sm" id="wrGoOms">OMS &rarr;</button></div>
              <div class="feed-list">
                ${(data.warehouses || []).map((w) => {
                  const pct = Math.min(100, Math.round((w.occupied / Math.max(1, w.capacity)) * 100));
                  return `
                    <div class="hub-card">
                      <div style="display:flex;justify-content:space-between;align-items:center">
                        <strong>${esc(w.id)} · ${esc(w.name)}</strong>
                        <span class="badge badge-emerald">${pct}%</span>
                      </div>
                      <div class="hub-meter"><div style="width:${pct}%"></div></div>
                      <div class="muted" style="font-size:11px;display:flex;justify-content:space-between">
                        <span>${esc(w.courier)}</span>
                        <span class="mono">SLA ${w.slaHours}h</span>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <div class="card">
            <div class="card-head"><h3 class="card-title">Live SOC &amp; Operations Event Stream</h3><button class="btn-outline btn-sm" id="wrGoSec">Audit Log &rarr;</button></div>
            <div class="feed-list">
              ${(data.auditStream || []).slice(0, 8).map((l) => `
                <div class="feed-row">
                  <div style="min-width:0">
                    <span class="mono" style="font-size:11.5px;font-weight:600">${esc(l.action)}</span>
                    <span class="muted" style="margin-left:8px;font-size:11.5px">${esc(l.actorEmail)} · ${esc(l.details || l.target)}</span>
                  </div>
                  <div class="cell-flex">${statusBadge(l.severity)}<span class="mono muted" style="font-size:10.5px">${esc(new Date(l.timestamp).toLocaleTimeString('en-IN'))}</span></div>
                </div>
              `).join('')}
            </div>
          </div>
        `;

        document.getElementById('wrAutoRoute').onclick = async () => {
          const r = await api('/api/admin/enterprise/oms/auto-route', { method: 'POST' });
          toast(`Auto-routed ${r.routedCount} active order(s)`); loadAndPaint();
        };
        document.getElementById('wrRunWf').onclick = async () => {
          const r = await api('/api/admin/enterprise/workflows/run', { method: 'POST' });
          toast(`Workflow engine executed (${r.results.filter((x) => x.status === 'TRIGGERED').length} triggered)`); loadAndPaint();
        };
        document.getElementById('wrRecon').onclick = async () => {
          const r = await api('/api/admin/enterprise/reconciliation/run', { method: 'POST' });
          toast(`Reconciliation: ${r.run.status}`); loadAndPaint();
        };
        document.getElementById('wrSnap').onclick = async () => {
          const s = await api('/api/admin/enterprise/snapshots', { method: 'POST', body: JSON.stringify({ label: 'War Room Safety Snapshot' }) });
          toast(`Snapshot saved: ${s.id}`); loadAndPaint();
        };
        document.getElementById('wrGoCopilot').onclick = () => navigate('copilot');
        document.getElementById('wrGoOms').onclick = () => navigate('oms');
        document.getElementById('wrGoSec').onclick = () => navigate('security');
        root.querySelectorAll('[data-wr-nav]').forEach((b) => (b.onclick = () => navigate(b.dataset.wrNav)));
      };

      await loadAndPaint();
      warRoomTimer = setInterval(loadAndPaint, 5000);
    }

    /* ==================== 2. MULTI-REGION & GST/VAT TAX ==================== */
    async function renderRegions(root) {
      const regions = await api('/api/admin/enterprise/regions');
      state.cache.regions = regions;

      root.innerHTML = `
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Multi-Storefront Global Regions &amp; Tax Engine (GST / VAT / Sales Tax)</h3><div class="card-sub">Every edit automatically creates a one-click rollback snapshot before persisting.</div></div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Region</th><th>Storefront</th><th>Currency &amp; FX</th><th>Tax Regime</th><th>Rate</th><th>Breakdown</th><th>Status</th><th></th></tr></thead>
              <tbody>
                ${regions.map((r) => `
                  <tr>
                    <td><strong class="mono">${esc(r.code)}</strong> — ${esc(r.name)}<div class="muted" style="font-size:11px">${esc(r.city)} · ${esc(r.hsnDefault)}</div></td>
                    <td><a href="${esc(r.storefrontUrl)}" target="_blank" rel="noopener" class="mono" style="font-size:11px">${esc(r.storefrontUrl)}</a></td>
                    <td class="mono">${esc(r.currency)} (1 USD = ${r.fxRate})</td>
                    <td><span class="badge badge-gold">${esc(r.taxType)}</span></td>
                    <td class="mono" style="font-weight:700">${r.taxRate}%</td>
                    <td class="muted" style="font-size:11.5px">${esc(r.taxBreakdown)}</td>
                    <td>
                      <button class="switch-btn ${r.active ? 'on' : ''}" data-toggle-region="${esc(r.code)}" aria-label="Toggle ${esc(r.code)}"></button>
                    </td>
                    <td><button class="btn-outline btn-sm" data-edit-region="${esc(r.code)}">Configure</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Live Landed Price &amp; Localized Tax Simulator</h3><div class="card-sub">Compare GST/VAT-inclusive retail pricing across all 5 luxury storefronts instantly</div></div>
            <div class="toolbar-group">
              <label class="muted" style="font-size:11.5px">Base USD Price:</label>
              <input type="number" id="taxCalcUsd" value="38500" style="width:130px" />
            </div>
          </div>
          <div id="taxCalcGrid" class="war-regions"></div>
        </div>
      `;

      const paintCalc = () => {
        const usd = Math.max(0, Number(document.getElementById('taxCalcUsd').value || 0));
        document.getElementById('taxCalcGrid').innerHTML = regions.map((r) => {
          const baseLocal = usd * r.fxRate;
          const taxLocal = baseLocal * (r.taxRate / 100);
          const totalLocal = baseLocal + taxLocal;
          const sym = ({ INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED ' })[r.currency] || '';
          return `
            <div class="region-beacon ${r.active ? 'online' : 'paused'}">
              <div class="region-code"><span>${esc(r.code)} · ${esc(r.taxType)}</span><span>${r.taxRate}%</span></div>
              <div class="mono" style="font-size:16px;font-weight:700">${sym}${Math.round(totalLocal).toLocaleString('en-IN')}</div>
              <div class="muted mono" style="font-size:10.5px">Net: ${sym}${Math.round(baseLocal).toLocaleString('en-IN')}</div>
              <div class="muted mono" style="font-size:10.5px">Tax: +${sym}${Math.round(taxLocal).toLocaleString('en-IN')}</div>
            </div>
          `;
        }).join('');
      };
      paintCalc();
      document.getElementById('taxCalcUsd').oninput = paintCalc;

      root.querySelectorAll('[data-toggle-region]').forEach((btn) => (btn.onclick = async () => {
        const r = regions.find((x) => x.code === btn.dataset.toggleRegion);
        try {
          await api(`/api/admin/enterprise/regions/${r.code}`, { method: 'PUT', body: JSON.stringify({ active: !r.active }) });
          toast(`${r.code} storefront ${!r.active ? 'ACTIVATED' : 'PAUSED'} (snapshot saved)`);
          renderRegions(root);
        } catch (err) { toast(err.message, 'err'); }
      }));

      root.querySelectorAll('[data-edit-region]').forEach((btn) => (btn.onclick = () => {
        const r = regions.find((x) => x.code === btn.dataset.editRegion);
        openModal(`Configure ${r.code} — ${r.name}`, `
          <form id="regForm">
            <div class="form-grid-2">
              <label class="field"><span>Tax Regime</span><input type="text" id="rfType" value="${esc(r.taxType)}" required /></label>
              <label class="field"><span>Tax Rate (%)</span><input type="number" step="0.001" id="rfRate" value="${r.taxRate}" required /></label>
            </div>
            <div class="form-grid-2">
              <label class="field"><span>FX Rate (1 USD → ${esc(r.currency)})</span><input type="number" step="0.01" id="rfFx" value="${r.fxRate}" required /></label>
              <label class="field"><span>Duty-Free Threshold (USD)</span><input type="number" id="rfDuty" value="${r.dutyFreeThresholdUsd || 0}" /></label>
            </div>
            <label class="field"><span>Tax Breakdown Label</span><input type="text" id="rfBreak" value="${esc(r.taxBreakdown)}" /></label>
            <button type="submit" class="btn-primary w-full">Save Tax &amp; FX Policy</button>
          </form>
        `);
        document.getElementById('regForm').onsubmit = async (e) => {
          e.preventDefault();
          try {
            await api(`/api/admin/enterprise/regions/${r.code}`, {
              method: 'PUT',
              body: JSON.stringify({
                taxType: document.getElementById('rfType').value,
                taxRate: Number(document.getElementById('rfRate').value),
                fxRate: Number(document.getElementById('rfFx').value),
                dutyFreeThresholdUsd: Number(document.getElementById('rfDuty').value),
                taxBreakdown: document.getElementById('rfBreak').value,
              }),
            });
            closeModal(); toast(`${r.code} tax policy updated (snapshot created)`); renderRegions(root);
          } catch (err) { toast(err.message, 'err'); }
        };
      }));
    }

    /* ==================== 3. SMART OMS & WAREHOUSE ROUTING ==================== */
    async function renderOms(root) {
      const data = await api('/api/admin/enterprise/oms');
      const hubs = data.warehouses || [];
      const omsOrders = data.orders || [];

      root.innerHTML = `
        <div class="toolbar">
          <div class="muted">Automated omnichannel fulfillment routing across 4 bonded luxury vaults.</div>
          <button class="btn-primary btn-sm" id="omsAutoRouteBtn">&#9889; Run Smart Auto-Route Engine</button>
        </div>

        <div class="warroom-grid">
          ${hubs.map((w) => {
            const pct = Math.min(100, Math.round((w.occupied / Math.max(1, w.capacity)) * 100));
            return `
              <div class="hub-card">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong class="mono">${esc(w.id)}</strong>
                  <span class="badge badge-emerald">${esc(w.status)}</span>
                </div>
                <div><strong>${esc(w.name)}</strong><div class="muted" style="font-size:11px">${esc(w.city)}</div></div>
                <div class="hub-meter"><div style="width:${pct}%"></div></div>
                <div class="muted mono" style="font-size:10.5px">${w.occupied}/${w.capacity} vault slots · ${esc(w.temperatureControl)}</div>
                <div class="muted" style="font-size:11px">Courier: <strong>${esc(w.courier)}</strong> (${w.slaHours}h SLA)</div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="card">
          <div class="card-head"><h3 class="card-title">Order Routing Queue (${omsOrders.length})</h3></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Order #</th><th>Destination</th><th>Status</th><th>Mode</th><th>Assigned Warehouse</th><th>Courier &amp; SLA</th></tr></thead>
              <tbody>
                ${omsOrders.map((o) => `
                  <tr>
                    <td class="mono" style="font-weight:600;color:var(--accent-bright)">${esc(o.orderNumber || o._id)}</td>
                    <td><strong>${esc(o.shippingAddress?.city || '')}</strong><div class="muted" style="font-size:11px">${esc(o.shippingAddress?.country || '')} · Region ${esc(o.routing.region)}</div></td>
                    <td>${statusBadge(o.orderStatus)}</td>
                    <td><span class="badge ${o.routing.mode === 'MANUAL OVERRIDE' ? 'badge-amber' : 'badge-sky'}">${esc(o.routing.mode)}</span></td>
                    <td>
                      <select data-route-order="${esc(o._id)}" style="min-width:210px;padding:6px 8px;font-size:12px">
                        ${hubs.map((w) => `<option value="${esc(w.id)}" ${o.routing.warehouseId === w.id ? 'selected' : ''}>${esc(w.id)} — ${esc(w.city)}</option>`).join('')}
                      </select>
                    </td>
                    <td class="muted" style="font-size:11.5px">${esc(o.routing.courier)} <span class="mono">(${o.routing.slaHours}h)</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      document.getElementById('omsAutoRouteBtn').onclick = async () => {
        const res = await api('/api/admin/enterprise/oms/auto-route', { method: 'POST' });
        toast(`Smart Auto-Route completed for ${res.routedCount} order(s)`);
        renderOms(root);
      };
      root.querySelectorAll('[data-route-order]').forEach((sel) => (sel.onchange = async () => {
        try {
          await api(`/api/admin/enterprise/oms/route/${encodeURIComponent(sel.dataset.routeOrder)}`, {
            method: 'PUT',
            body: JSON.stringify({ warehouseId: sel.value }),
          });
          toast(`Manually routed to ${sel.value}`);
          renderOms(root);
        } catch (err) { toast(err.message, 'err'); }
      }));
    }

    /* ==================== 4. ENTERPRISE PIM BULK STUDIO ==================== */
    async function renderPim(root) {
      const regions = state.cache.regions || (await api('/api/admin/enterprise/regions'));
      state.cache.regions = regions;
      const activeReg = regions.find((r) => r.code === state.region) || regions[0];
      const products = state.cache.products || [];

      root.innerHTML = `
        <div class="bulk-bar">
          <div>
            <strong id="pimSelCount">${pimSelected.size} SKU(s) selected</strong>
            <span class="muted" style="margin-left:8px;font-size:12px">Localized view: <strong>${esc(activeReg.code)} (${esc(activeReg.taxType)} ${activeReg.taxRate}%)</strong> · Auto-snapshots before every bulk edit.</span>
          </div>
          <div class="toolbar-group">
            <button class="btn-outline btn-sm" id="pimBulkPrice">+5% Price</button>
            <button class="btn-outline btn-sm" id="pimBulkDisc">−5% Price</button>
            <button class="btn-outline btn-sm" id="pimBulkStock">+10 Stock</button>
            <button class="btn-outline btn-sm" id="pimBulkBadge">Set Badge</button>
            <button class="btn-primary btn-sm" id="pimBulkFeat">Feature Selected</button>
          </div>
        </div>

        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th><input type="checkbox" id="pimSelectAll" ${pimSelected.size === products.length && products.length ? 'checked' : ''} /></th>
                  <th>Product / SKU</th>
                  <th>Department</th>
                  <th>Base USD</th>
                  <th>${esc(activeReg.code)} Net (${esc(activeReg.currency)})</th>
                  <th>${esc(activeReg.code)} Incl. ${esc(activeReg.taxType)}</th>
                  <th>Stock</th>
                  <th>Badge</th>
                </tr>
              </thead>
              <tbody>
                ${products.map((p) => {
                  const netLocal = Number(p.price || 0) * activeReg.fxRate;
                  const grossLocal = netLocal * (1 + activeReg.taxRate / 100);
                  const sym = ({ INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED ' })[activeReg.currency] || '';
                  return `
                    <tr>
                      <td><input type="checkbox" class="pim-chk" value="${esc(p.slug)}" ${pimSelected.has(p.slug) ? 'checked' : ''} /></td>
                      <td>
                        <div class="cell-flex">
                          <img class="prod-thumb" src="${esc(p.images?.[0]?.url || '/images/brands/rolex-daytona.jpg')}" alt=""/>
                          <div><strong>${esc(p.title)}</strong><div class="mono muted" style="font-size:10.5px">${esc(p.brand)} · ${esc(p.sku || '')}</div></div>
                        </div>
                      </td>
                      <td><span class="badge badge-neutral">${esc(p.gender)} · ${esc(p.section)}</span></td>
                      <td class="mono">$${Number(p.price).toLocaleString('en-US')}</td>
                      <td class="mono muted">${sym}${Math.round(netLocal).toLocaleString('en-IN')}</td>
                      <td class="mono" style="color:var(--accent-bright);font-weight:600">${sym}${Math.round(grossLocal).toLocaleString('en-IN')}</td>
                      <td class="mono">${p.quantity}</td>
                      <td>${p.badge ? `<span class="badge badge-gold">${esc(p.badge)}</span>` : '<span class="muted">—</span>'}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      const updateCount = () => { document.getElementById('pimSelCount').textContent = `${pimSelected.size} SKU(s) selected`; };
      document.getElementById('pimSelectAll').onchange = (e) => {
        pimSelected = e.target.checked ? new Set(products.map((p) => p.slug)) : new Set();
        root.querySelectorAll('.pim-chk').forEach((c) => (c.checked = e.target.checked));
        updateCount();
      };
      root.querySelectorAll('.pim-chk').forEach((c) => (c.onchange = () => {
        if (c.checked) pimSelected.add(c.value); else pimSelected.delete(c.value);
        updateCount();
      }));

      const runBulk = async (operation, value) => {
        if (!pimSelected.size) { toast('Select at least 1 SKU first.', 'err'); return; }
        try {
          const res = await api('/api/admin/enterprise/pim/bulk', {
            method: 'POST',
            body: JSON.stringify({ slugs: Array.from(pimSelected), operation, value }),
          });
          toast(`Updated ${res.updated} SKU(s). Rollback snapshot ${res.snapshotId} created.`);
          await reloadAll();
          renderPim(root);
        } catch (err) { toast(err.message, 'err'); }
      };

      document.getElementById('pimBulkPrice').onclick = () => runBulk('price_pct', 5);
      document.getElementById('pimBulkDisc').onclick = () => runBulk('price_pct', -5);
      document.getElementById('pimBulkStock').onclick = () => runBulk('stock_delta', 10);
      document.getElementById('pimBulkFeat').onclick = () => runBulk('set_featured', true);
      document.getElementById('pimBulkBadge').onclick = () => {
        const val = prompt('Enter badge label (e.g. Global Flagship, Limited Edition):', 'Global Flagship');
        if (val !== null) runBulk('set_badge', val.trim());
      };
    }

    /* ==================== 5. FINANCIAL RECONCILIATION ==================== */
    async function renderReconciliation(root) {
      const rec = await api('/api/admin/enterprise/reconciliation');
      const s = rec.summary || {};
      root.innerHTML = `
        <div class="toolbar">
          <div class="muted">Automated ledger reconciliation across UPI Instant, Card Vault, Wallet, and COD Armored Settlement.</div>
          <button class="btn-primary btn-sm" id="runReconBtn">&#10003; Run Automated Reconciliation</button>
        </div>
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">Expected Gross</div><div class="kpi-value">${esc(formatMoney(s.totalGrossUsd))}</div><div class="kpi-bottom"><span>${s.ordersCount} active orders</span></div></div>
          <div class="kpi-card"><div class="kpi-label">Gateway Fees</div><div class="kpi-value" style="color:var(--amber)">${esc(formatMoney(s.totalFeesUsd))}</div><div class="kpi-bottom"><span>Blended across rails</span></div></div>
          <div class="kpi-card"><div class="kpi-label">Net Settled</div><div class="kpi-value" style="color:var(--emerald)">${esc(formatMoney(s.totalSettledUsd))}</div><div class="kpi-bottom"><span>Verified in treasury</span></div></div>
          <div class="kpi-card"><div class="kpi-label">Open Variance</div><div class="kpi-value" style="color:${s.varianceUsd > 0 ? 'var(--amber)' : 'var(--emerald)'}">${esc(formatMoney(s.varianceUsd))}</div><div class="kpi-bottom"><span>${s.varianceUsd > 0 ? 'Pending COD delivery' : 'Fully balanced'}</span></div></div>
        </div>

        <div class="card">
          <div class="card-head"><h3 class="card-title">Payment Gateway Ledger Breakdown</h3></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Gateway Rail</th><th>Orders</th><th>Gross</th><th>Fee %</th><th>Fees</th><th>Net Expected</th><th>Settled</th><th>Status</th></tr></thead>
              <tbody>
                ${(rec.gateways || []).map((g) => `
                  <tr>
                    <td><strong>${esc(g.gateway)}</strong></td>
                    <td class="mono">${g.orders}</td>
                    <td class="mono">${esc(formatMoney(g.grossUsd))}</td>
                    <td class="mono muted">${g.feeRatePct.toFixed(1)}%</td>
                    <td class="mono muted">${esc(formatMoney(g.feesUsd))}</td>
                    <td class="mono" style="font-weight:600">${esc(formatMoney(g.netUsd))}</td>
                    <td class="mono" style="color:var(--emerald)">${esc(formatMoney(g.settledUsd))}</td>
                    <td><span class="badge ${g.status === 'MATCHED' ? 'badge-emerald' : 'badge-amber'}">${esc(g.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3 class="card-title">Reconciliation Run History</h3></div>
          <div class="feed-list">
            ${(rec.runs || []).map((r) => `
              <div class="feed-row">
                <div><strong class="mono">${esc(r.id)}</strong> · ${esc(r.note)}<div class="muted" style="font-size:11px">${esc(r.actor)} · ${esc(fmtDate(r.runAt))}</div></div>
                <span class="badge ${r.status === 'BALANCED' ? 'badge-emerald' : 'badge-amber'}">${esc(r.status)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      document.getElementById('runReconBtn').onclick = async () => {
        const res = await api('/api/admin/enterprise/reconciliation/run', { method: 'POST' });
        toast(`Reconciliation complete: ${res.run.status}`);
        renderReconciliation(root);
      };
    }

    /* ==================== 6. AI CO-PILOT & FORECASTING ==================== */
    async function renderCopilot(root) {
      const brief = await api('/api/admin/enterprise/copilot');
      const badgeEl = document.getElementById('navBadgeAnomalies');
      if (badgeEl) badgeEl.textContent = (brief.anomalies || []).length;

      root.innerHTML = `
        <div class="grid-2">
          <div class="card">
            <div class="card-head">
              <div><h3 class="card-title">Vespera Autonomous AI Co-Pilot</h3><div class="card-sub">Live predictive intelligence powered by your catalog, orders, tax &amp; audit stream</div></div>
              <span class="badge badge-emerald">ONLINE</span>
            </div>
            <div class="chip-row" style="margin-bottom:12px">
              <button class="chip" data-cp-q="Which products will stock out first?">Stockout risks?</button>
              <button class="chip" data-cp-q="Forecast revenue for next 30 days">30-day revenue forecast</button>
              <button class="chip" data-cp-q="Show security anomalies">Security anomalies</button>
              <button class="chip" data-cp-q="Summarize GST and VAT regions">GST / VAT status</button>
            </div>
            <div id="cpChatLog" class="chat-log">
              ${copilotHistory.map((m) => `<div class="chat-bubble ${m.role}">${esc(m.text)}</div>`).join('')}
            </div>
            <form id="cpForm" style="display:flex;gap:8px">
              <input type="text" id="cpInput" placeholder="Ask Co-Pilot anything about your global operation..." style="flex:1" />
              <button type="submit" class="btn-primary">Ask &rarr;</button>
            </form>
          </div>
          <div class="card">
            <div class="card-head"><h3 class="card-title">Real-Time Anomaly Alerts (${(brief.anomalies || []).length})</h3></div>
            <div class="feed-list">
              ${(brief.anomalies || []).map((a) => `
                <div class="anomaly-card ${esc(a.severity)}">
                  <div>
                    ${statusBadge(a.severity)}
                    <div style="font-weight:600;margin-top:4px">${esc(a.title)}</div>
                    <div class="muted" style="font-size:11.5px">${esc(a.detail)}</div>
                  </div>
                  <button class="btn-outline btn-sm" data-cp-nav="${esc(a.targetView)}">Open &rarr;</button>
                </div>
              `).join('') || '<div class="muted">All operational signals nominal.</div>'}
            </div>
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">30-Day Predictive Demand &amp; Stockout Forecast</h3><div class="card-sub">Projected 30-day revenue: <strong class="mono">${esc(formatMoney(brief.projected30dRevenueUsd))}</strong> · Lead maison: <strong>${esc(brief.topBrand)}</strong></div></div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>SKU / Product</th><th>Stock</th><th>Sold (90d)</th><th>Daily Velocity</th><th>Days to Stockout</th><th>30d Proj. Rev</th><th>Reorder Rec.</th><th>Risk</th></tr></thead>
              <tbody>
                ${(brief.forecasts || []).map((f) => `
                  <tr>
                    <td><div class="cell-flex"><img class="prod-thumb" src="${esc(f.image || '/images/brands/rolex-daytona.jpg')}" alt=""/><div><strong>${esc(f.title)}</strong><div class="muted mono" style="font-size:10.5px">${esc(f.brand)} · ${esc(f.sku || '')}</div></div></div></td>
                    <td class="mono">${f.qty}</td>
                    <td class="mono">${f.sold}</td>
                    <td class="mono muted">${f.dailyVelocity}/day</td>
                    <td class="mono" style="font-weight:700;color:${f.daysToStockout <= 14 ? 'var(--ruby)' : f.daysToStockout <= 30 ? 'var(--amber)' : 'var(--emerald)'}">${f.daysToStockout}d</td>
                    <td class="mono">${esc(formatMoney(f.projected30dRevenueUsd))}</td>
                    <td class="mono">${f.recommendedReorder ? `+${f.recommendedReorder} units` : '—'}</td>
                    <td><span class="badge ${f.risk === 'STOCKOUT' || f.risk === 'CRITICAL' ? 'badge-ruby' : f.risk === 'WATCH' ? 'badge-amber' : 'badge-emerald'}">${esc(f.risk)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      const askPrompt = async (prompt) => {
        if (!prompt.trim()) return;
        copilotHistory.push({ role: 'user', text: prompt.trim() });
        const log = document.getElementById('cpChatLog');
        if (log) log.innerHTML = copilotHistory.map((m) => `<div class="chat-bubble ${m.role}">${esc(m.text)}</div>`).join('');
        try {
          const res = await api('/api/admin/enterprise/copilot/ask', { method: 'POST', body: JSON.stringify({ prompt }) });
          copilotHistory.push({ role: 'ai', text: res.answer });
          if (log) { log.innerHTML = copilotHistory.map((m) => `<div class="chat-bubble ${m.role}">${esc(m.text)}</div>`).join(''); log.scrollTop = log.scrollHeight; }
        } catch (err) { toast(err.message, 'err'); }
      };

      document.getElementById('cpForm').onsubmit = (e) => {
        e.preventDefault();
        const inp = document.getElementById('cpInput');
        const val = inp.value;
        inp.value = '';
        askPrompt(val);
      };
      root.querySelectorAll('[data-cp-q]').forEach((b) => (b.onclick = () => askPrompt(b.dataset.cpQ)));
      root.querySelectorAll('[data-cp-nav]').forEach((b) => (b.onclick = () => navigate(b.dataset.cpNav)));
    }

    function openCopilotDrawer() {
      openDrawer('Vespera AI Co-Pilot', `
        <div class="chip-row" style="margin-bottom:12px">
          <button class="chip" data-dr-q="Which products will stock out first?">Stockouts</button>
          <button class="chip" data-dr-q="Forecast revenue next 30 days">Forecast</button>
          <button class="chip" data-dr-q="Show security anomalies">Security</button>
          <button class="chip" data-dr-q="Summarize GST and VAT regions">GST/VAT</button>
        </div>
        <div id="drChatLog" class="chat-log" style="max-height:58vh">
          ${copilotHistory.map((m) => `<div class="chat-bubble ${m.role}">${esc(m.text)}</div>`).join('')}
        </div>
        <form id="drCpForm" style="display:flex;gap:8px">
          <input type="text" id="drCpInput" placeholder="Ask Co-Pilot..." style="flex:1" />
          <button type="submit" class="btn-primary">Send</button>
        </form>
      `);
      const ask = async (q) => {
        if (!q.trim()) return;
        copilotHistory.push({ role: 'user', text: q.trim() });
        const box = document.getElementById('drChatLog');
        box.innerHTML = copilotHistory.map((m) => `<div class="chat-bubble ${m.role}">${esc(m.text)}</div>`).join('');
        const res = await api('/api/admin/enterprise/copilot/ask', { method: 'POST', body: JSON.stringify({ prompt: q }) });
        copilotHistory.push({ role: 'ai', text: res.answer });
        box.innerHTML = copilotHistory.map((m) => `<div class="chat-bubble ${m.role}">${esc(m.text)}</div>`).join('');
        box.scrollTop = box.scrollHeight;
      };
      document.getElementById('drCpForm').onsubmit = (e) => { e.preventDefault(); const i = document.getElementById('drCpInput'); const v = i.value; i.value = ''; ask(v); };
      document.querySelectorAll('[data-dr-q]').forEach((b) => (b.onclick = () => ask(b.dataset.drQ)));
    }

    /* ==================== 7. NO-CODE WORKFLOW AUTOMATION ==================== */
    async function renderWorkflows(root) {
      const wfs = await api('/api/admin/enterprise/workflows');
      root.innerHTML = `
        <div class="toolbar">
          <div class="muted">No-code IF → THEN autonomous triggers evaluated against live inventory, orders &amp; SOC telemetry.</div>
          <div class="toolbar-group">
            <button class="btn-outline btn-sm" id="wfAddBtn">+ New Trigger Rule</button>
            <button class="btn-primary btn-sm" id="wfRunBtn">&#9889; Execute Rule Engine</button>
          </div>
        </div>
        <div class="grid-equal-2">
          ${wfs.map((w) => `
            <div class="card">
              <div class="card-head">
                <div><strong>${esc(w.name)}</strong><div class="mono muted" style="font-size:10.5px">IF ${esc(w.triggerType)} (&ge; / &le; ${w.threshold})</div></div>
                <button class="switch-btn ${w.enabled ? 'on' : ''}" data-wf-toggle="${esc(w.id)}"></button>
              </div>
              <div style="font-size:12.5px;margin-bottom:12px">THEN: <strong style="color:var(--accent-bright)">${esc(w.actionLabel)}</strong></div>
              <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border);padding-top:10px">
                <span class="mono muted" style="font-size:11px">Runs: ${w.executions || 0} ${w.lastTriggeredAt ? `· Last ${esc(fmtDate(w.lastTriggeredAt))}` : ''}</span>
                <button class="btn-danger btn-sm" data-wf-del="${esc(w.id)}">Delete</button>
              </div>
            </div>
          `).join('')}
        </div>
        <div id="wfRunResults"></div>
      `;

      document.getElementById('wfRunBtn').onclick = async () => {
        const res = await api('/api/admin/enterprise/workflows/run', { method: 'POST' });
        toast(`Evaluated ${res.results.length} rules`);
        await renderWorkflows(root);
        document.getElementById('wfRunResults').innerHTML = `
          <div class="card"><h3 class="card-title" style="margin-bottom:10px">Latest Evaluation Report</h3>
            <div class="feed-list">${res.results.map((r) => `<div class="feed-row"><strong>${esc(r.name)}</strong><span class="badge ${r.status === 'TRIGGERED' ? 'badge-amber' : 'badge-emerald'}">${esc(r.status)} (${r.matchedRecords} matches)</span></div>`).join('')}</div>
          </div>`;
      };
      document.getElementById('wfAddBtn').onclick = () => {
        openModal('Create No-Code Workflow Rule', `
          <form id="wfCreateForm">
            <label class="field"><span>Rule Name *</span><input type="text" id="wfName" placeholder="VIP Order Concierge Alert" required /></label>
            <div class="form-grid-2">
              <label class="field"><span>Trigger Condition</span>
                <select id="wfTrig">
                  <option value="LOW_STOCK">LOW_STOCK (qty &le; threshold)</option>
                  <option value="HIGH_VALUE_ORDER">HIGH_VALUE_ORDER ($ &ge; threshold)</option>
                  <option value="AUTH_ANOMALY">AUTH_ANOMALY (fails &ge; threshold)</option>
                  <option value="STALE_ORDER">STALE_ORDER (hours &ge; threshold)</option>
                </select>
              </label>
              <label class="field"><span>Threshold</span><input type="number" id="wfThresh" value="5" required /></label>
            </div>
            <label class="field"><span>Automated Action Description</span><input type="text" id="wfAct" placeholder="Notify Director & escalate in War Room" required /></label>
            <button type="submit" class="btn-primary w-full">Save Trigger Rule</button>
          </form>
        `);
        document.getElementById('wfCreateForm').onsubmit = async (e) => {
          e.preventDefault();
          await api('/api/admin/enterprise/workflows', {
            method: 'POST',
            body: JSON.stringify({
              name: document.getElementById('wfName').value,
              triggerType: document.getElementById('wfTrig').value,
              threshold: Number(document.getElementById('wfThresh').value),
              actionLabel: document.getElementById('wfAct').value,
            }),
          });
          closeModal(); toast('Workflow rule created'); renderWorkflows(root);
        };
      };
      root.querySelectorAll('[data-wf-toggle]').forEach((b) => (b.onclick = async () => {
        const w = wfs.find((x) => x.id === b.dataset.wfToggle);
        await api(`/api/admin/enterprise/workflows/${w.id}`, { method: 'PUT', body: JSON.stringify({ enabled: !w.enabled }) });
        toast(`${w.name} ${!w.enabled ? 'ENABLED' : 'PAUSED'}`);
        renderWorkflows(root);
      }));
      root.querySelectorAll('[data-wf-del]').forEach((b) => (b.onclick = async () => {
        await api(`/api/admin/enterprise/workflows/${b.dataset.wfDel}`, { method: 'DELETE' });
        toast('Rule removed'); renderWorkflows(root);
      }));
    }

    /* ==================== 8. ONE-CLICK ROLLBACK SANDBOX ==================== */
    async function renderSnapshots(root) {
      const snaps = await api('/api/admin/enterprise/snapshots');
      root.innerHTML = `
        <div class="toolbar">
          <div class="muted">Point-in-time catalog, GST/VAT region, and workflow snapshots for safe dry-run diffing and atomic rollback.</div>
          <button class="btn-primary btn-sm" id="createSnapBtn">+ Capture Live Snapshot</button>
        </div>
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Snapshot ID</th><th>Label</th><th>Scope</th><th>Created By</th><th>Timestamp</th><th>Actions</th></tr></thead>
              <tbody>
                ${snaps.map((s) => `
                  <tr>
                    <td class="mono" style="color:var(--accent-bright)">${esc(s.id)}</td>
                    <td><strong>${esc(s.label)}</strong></td>
                    <td class="muted mono" style="font-size:11px">${s.productCount} SKUs · ${s.regionCount} regions · ${s.workflowCount} rules</td>
                    <td class="mono muted" style="font-size:11px">${esc(s.actorEmail)}</td>
                    <td class="mono muted" style="font-size:11px">${esc(fmtDate(s.createdAt))}</td>
                    <td>
                      <div class="cell-flex">
                        <button class="btn-outline btn-sm" data-snap-prev="${esc(s.id)}">Dry-Run Diff</button>
                        <button class="btn-danger btn-sm" data-snap-rb="${esc(s.id)}">Rollback</button>
                      </div>
                    </td>
                  </tr>
                `).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:28px">No snapshots yet. Click “Capture Live Snapshot” or run a Bulk PIM / Tax edit to auto-snapshot.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;
      document.getElementById('createSnapBtn').onclick = async () => {
        const label = prompt('Snapshot label:', `Executive Checkpoint ${new Date().toLocaleTimeString('en-IN')}`);
        if (label === null) return;
        await api('/api/admin/enterprise/snapshots', { method: 'POST', body: JSON.stringify({ label }) });
        toast('Snapshot captured'); renderSnapshots(root);
      };
      root.querySelectorAll('[data-snap-prev]').forEach((b) => (b.onclick = async () => {
        const diff = await api(`/api/admin/enterprise/snapshots/${encodeURIComponent(b.dataset.snapPrev)}/preview`);
        openModal(`Sandbox Dry-Run Diff — ${diff.id}`, `
          <p class="muted">${esc(diff.label)} · Captured ${esc(fmtDate(diff.createdAt))}</p>
          <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr)">
            <div class="kpi-card"><div class="kpi-label">Product Diffs</div><div class="kpi-value">${diff.productDiffs}</div></div>
            <div class="kpi-card"><div class="kpi-label">Region/Tax Diffs</div><div class="kpi-value">${diff.regionDiffs}</div></div>
            <div class="kpi-card"><div class="kpi-label">Workflow Diffs</div><div class="kpi-value">${diff.workflowDiffs}</div></div>
          </div>
          <div style="margin-top:16px;text-align:right">
            <button class="btn-danger" id="confirmRbFromModal">Execute Atomic Rollback (${diff.totalDiffs} change(s))</button>
          </div>
        `);
        document.getElementById('confirmRbFromModal').onclick = async () => {
          const r = await api(`/api/admin/enterprise/snapshots/${encodeURIComponent(diff.id)}/rollback`, { method: 'POST' });
          closeModal(); toast(`Restored ${r.restoredProducts} SKUs & configs`); await reloadAll(); renderSnapshots(root);
        };
      }));
      root.querySelectorAll('[data-snap-rb]').forEach((b) => (b.onclick = async () => {
        if (!confirm(`Execute atomic rollback to ${b.dataset.snapRb}?`)) return;
        const r = await api(`/api/admin/enterprise/snapshots/${encodeURIComponent(b.dataset.snapRb)}/rollback`, { method: 'POST' });
        toast(`Rollback complete (${r.restoredProducts} SKUs restored)`); await reloadAll(); renderSnapshots(root);
      }));
    }

    /* ==================== 9. GRANULAR RBAC MATRIX RENDERER ==================== */
    async function renderRbacMatrixCard(container) {
      if (!container) return;
      const roles = await api('/api/admin/enterprise/rbac');
      const perms = ['overview', 'warroom', 'oms', 'pim', 'tax', 'reconciliation', 'copilot', 'workflows', 'snapshots', 'rbac', 'audit'];
      container.innerHTML = `
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Granular Enterprise RBAC Policy Matrix</h3><div class="card-sub">Click any capability cell to toggle live role permission (Super Admin stays sovereign)</div></div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Enterprise Role</th>${perms.map((p) => `<th style="text-transform:uppercase">${esc(p)}</th>`).join('')}</tr></thead>
              <tbody>
                ${roles.map((r) => `
                  <tr>
                    <td><strong>${esc(r.role)}</strong><div class="muted" style="font-size:10.5px;max-width:210px">${esc(r.description)}</div></td>
                    ${perms.map((p) => `
                      <td>
                        <button class="perm-toggle ${r.permissions[p] ? 'allow' : 'deny'}" data-rbac-role="${esc(r.code)}" data-rbac-perm="${p}" ${r.code === 'super_admin' ? 'disabled' : ''}>
                          ${r.permissions[p] ? 'ALLOW' : 'DENY'}
                        </button>
                      </td>
                    `).join('')}
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
      container.querySelectorAll('[data-rbac-role]').forEach((b) => (b.onclick = async () => {
        const role = roles.find((x) => x.code === b.dataset.rbacRole);
        const perm = b.dataset.rbacPerm;
        if (!role || role.code === 'super_admin') return;
        const nextVal = !role.permissions[perm];
        await api(`/api/admin/enterprise/rbac/${role.code}`, { method: 'PUT', body: JSON.stringify({ permissions: { [perm]: nextVal } }) });
        toast(`${role.role} → ${perm}: ${nextVal ? 'ALLOW' : 'DENY'}`);
        renderRbacMatrixCard(container);
      }));
    }

    /* ==================== 10. ADMIN PROFILE & PASSWORD ==================== */
    async function renderProfile(root) {
      const data = await api('/api/admin/profile');
      const u = data.user || {};
      const addr = u.address || {};
      const sess = data.session || {};
      const initials = (u.name || 'Sahil Gondaliya').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
      const logs = data.recentLogs || [];

      root.innerHTML = `
        <div class="card" style="margin-bottom:16px">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:18px">
            <div style="display:flex;align-items:center;gap:18px">
              <div class="brand-crest" style="width:68px;height:68px;font-size:28px;border-radius:18px">${esc(initials)}</div>
              <div>
                <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
                  <h2 style="margin:0;font-family:var(--font-display);font-size:32px;line-height:1">${esc(u.name || 'Sahil Gondaliya')}</h2>
                  <span class="badge badge-gold">SUPER ADMIN</span>
                  <span class="badge badge-emerald">2FA ENFORCED</span>
                </div>
                <div class="mono muted" style="margin-top:6px;font-size:12px">${esc(u.email)} · ${esc(u.tier || 'Atelier Director')} · ${esc(u.phone || '+91 98252 65692')}</div>
              </div>
            </div>
            <div style="text-align:right">
              <div class="muted" style="font-size:10.5px;letter-spacing:0.12em;text-transform:uppercase">Session Scope</div>
              <div class="mono" style="color:var(--accent-bright);font-weight:700">${esc(sess.scope || 'admin-portal')}</div>
              <div class="muted mono" style="font-size:11px">Expires ${esc(fmtDate(sess.exp ? sess.exp * 1000 : null))}</div>
            </div>
          </div>
        </div>

        <div class="grid-equal-2">
          <div class="card">
            <div class="card-head">
              <div><h3 class="card-title">Executive Identity &amp; Flagship Office</h3><div class="card-sub">Saved directly to your encrypted account record</div></div>
            </div>
            <form id="profIdentityForm">
              <div class="form-grid-2">
                <label class="field"><span>Full Name *</span><input type="text" id="prName" value="${esc(u.name || '')}" required /></label>
                <label class="field"><span>Executive Title / Tier</span><input type="text" id="prTier" value="${esc(u.tier || 'Atelier Director')}" /></label>
              </div>
              <div class="form-grid-2">
                <label class="field"><span>Primary Email (Read-only)</span><input type="email" value="${esc(u.email || '')}" disabled style="opacity:0.7" /></label>
                <label class="field"><span>Direct Phone</span><input type="text" id="prPhone" value="${esc(u.phone || '')}" /></label>
              </div>
              <label class="field"><span>Office / Flagship Street Address</span><input type="text" id="prAddr1" value="${esc(addr.address1 || '')}" /></label>
              <div class="form-grid-3">
                <label class="field"><span>City</span><input type="text" id="prCity" value="${esc(addr.city || 'Ahmedabad')}" /></label>
                <label class="field"><span>State</span><input type="text" id="prState" value="${esc(addr.state || 'Gujarat')}" /></label>
                <label class="field"><span>PIN / Zip</span><input type="text" id="prZip" value="${esc(addr.zipcode || '380054')}" /></label>
              </div>
              <label class="field"><span>Country</span><input type="text" id="prCountry" value="${esc(addr.country || 'India')}" /></label>
              <button type="submit" class="btn-primary w-full">Save Executive Profile</button>
            </form>
          </div>

          <div class="card">
            <div class="card-head">
              <div><h3 class="card-title">Security &amp; Master Password</h3><div class="card-sub">scrypt salted hashing · 2-step MFA active on all logins</div></div>
            </div>
            <form id="profPwForm">
              <label class="field"><span>Current Master Password *</span><input type="password" id="pwCur" placeholder="Enter current password" required /></label>
              <label class="field"><span>New Master Password (min 8 chars) *</span><input type="password" id="pwNew" placeholder="Enter new strong password" minlength="8" required /></label>
              <label class="field"><span>Confirm New Password *</span><input type="password" id="pwConf" placeholder="Re-enter new password" minlength="8" required /></label>
              <button type="submit" class="btn-primary w-full">Rotate Master Password</button>
            </form>

            <div style="margin-top:20px;padding-top:16px;border-top:1px solid var(--border-subtle)">
              <div class="muted" style="font-size:10.5px;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:10px">Recent Executive Activity</div>
              <div class="feed-list" style="max-height:220px;overflow-y:auto">
                ${logs.slice(0, 8).map((l) => `
                  <div class="feed-row">
                    <div>
                      <div class="mono" style="font-size:11px;font-weight:600">${esc(l.action)}</div>
                      <div class="muted" style="font-size:10.5px">${esc(l.details || l.target)}</div>
                    </div>
                    ${statusBadge(l.severity)}
                  </div>
                `).join('') || '<div class="muted">No personal activity logs yet.</div>'}
              </div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('profIdentityForm').onsubmit = async (e) => {
        e.preventDefault();
        try {
          const res = await api('/api/admin/profile', {
            method: 'PUT',
            body: JSON.stringify({
              name: document.getElementById('prName').value.trim(),
              tier: document.getElementById('prTier').value.trim(),
              phone: document.getElementById('prPhone').value.trim(),
              address: {
                address1: document.getElementById('prAddr1').value.trim(),
                city: document.getElementById('prCity').value.trim(),
                state: document.getElementById('prState').value.trim(),
                zipcode: document.getElementById('prZip').value.trim(),
                country: document.getElementById('prCountry').value.trim(),
              },
            }),
          });
          state.user = res.user;
          document.getElementById('operatorName').textContent = res.user.name;
          document.getElementById('operatorRole').textContent = res.user.tier || 'Atelier Director';
          document.getElementById('operatorAvatar').textContent = res.user.name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
          toast('Executive profile updated successfully');
          renderProfile(root);
        } catch (err) { toast(err.message, 'err'); }
      };

      document.getElementById('profPwForm').onsubmit = async (e) => {
        e.preventDefault();
        const cur = document.getElementById('pwCur').value;
        const nw = document.getElementById('pwNew').value;
        const cf = document.getElementById('pwConf').value;
        if (nw !== cf) { toast('New passwords do not match.', 'err'); return; }
        try {
          await api('/api/admin/profile/password', {
            method: 'PUT',
            body: JSON.stringify({ currentPassword: cur, newPassword: nw }),
          });
          toast('Master password rotated securely!');
          document.getElementById('profPwForm').reset();
          renderProfile(root);
        } catch (err) { toast(err.message, 'err'); }
      };
    }

    return {
      renderWarRoom,
      renderRegions,
      renderOms,
      renderPim,
      renderReconciliation,
      renderCopilot,
      renderWorkflows,
      renderSnapshots,
      renderRbacMatrixCard,
      renderProfile,
      openCopilotDrawer,
      stopWarRoomPoll,
    };
  }

  return { createViews, stopWarRoomPoll };
})();
