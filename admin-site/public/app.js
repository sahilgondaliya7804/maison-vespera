/* Vespera Command Center — Standalone Executive Admin SPA */
(function () {
  const CURRENCY_CONFIG = {
    INR: { rate: 84, symbol: '₹', locale: 'en-IN' },
    USD: { rate: 1, symbol: '$', locale: 'en-US' },
    EUR: { rate: 0.92, symbol: '€', locale: 'de-DE' },
    GBP: { rate: 0.79, symbol: '£', locale: 'en-GB' },
    AED: { rate: 3.67, symbol: 'AED ', locale: 'en-AE' },
  };

  const BRAND_IMAGE_PRESETS = [
    '/images/brands/rolex-daytona.jpg',
    '/images/brands/patek-nautilus.jpg',
    '/images/brands/omega-speedmaster.jpg',
    '/images/brands/ralph-lauren-polo.jpg',
    '/images/brands/prada-overshirt.jpg',
    '/images/brands/zegna-blazer-trousers.jpg',
    '/images/brands/tom-ford-trousers.jpg',
    '/images/brands/burberry-trench.jpg',
    '/images/brands/tom-ford-overcoat.jpg',
    '/images/brands/tom-ford-tuxedo.jpg',
    '/images/brands/zegna-suit.jpg',
    '/images/brands/berluti-oxford.jpg',
    '/images/brands/gucci-loafer.jpg',
    '/images/brands/lv-keepall.jpg',
    '/images/brands/cartier-sunglasses.jpg',
    '/images/brands/valentino-gown.jpg',
    '/images/brands/dior-dress.jpg',
    '/images/brands/chanel-cardigan.jpg',
    '/images/brands/dior-blouse.jpg',
    '/images/brands/ysl-trousers.jpg',
    '/images/brands/gucci-palazzo.jpg',
    '/images/brands/burberry-waterloo.jpg',
    '/images/brands/prada-coat.jpg',
    '/images/brands/louboutin-pumps.jpg',
    '/images/brands/jimmy-choo-saeda.jpg',
    '/images/brands/hermes-birkin.jpg',
    '/images/brands/cartier-panthere.jpg',
    '/images/brands/bottega-jodie.jpg',
    '/images/brands/tom-ford-oud.jpg',
  ];

  const VIEW_META = {
    overview: { crumb: 'GLOBAL COMMAND / EXECUTIVE OVERVIEW', title: 'Executive Overview' },
    warroom: { crumb: 'GLOBAL COMMAND / LIVE PULSE', title: 'Live Operational War Room' },
    copilot: { crumb: 'GLOBAL COMMAND / PREDICTIVE AI', title: 'AI Co-Pilot & Demand Forecast' },
    analytics: { crumb: 'GLOBAL COMMAND / FINANCIAL ANALYTICS', title: 'Financial Analytics' },
    regions: { crumb: 'MULTI-REGION / STOREFRONTS & TAX', title: 'Regions & GST / VAT Engine' },
    oms: { crumb: 'MULTI-REGION / FULFILLMENT HUBS', title: 'Smart OMS & Warehouse Routing' },
    orders: { crumb: 'MULTI-REGION / ORDERS', title: 'Orders & Fulfillment' },
    pim: { crumb: 'MULTI-REGION / BULK CATALOG', title: 'Enterprise PIM Bulk Studio' },
    products: { crumb: 'MULTI-REGION / INVENTORY MASTER', title: 'Products & Inventory' },
    taxonomy: { crumb: 'MULTI-REGION / TAXONOMY', title: 'Taxonomy & Salons' },
    reconciliation: { crumb: 'FINANCE / GATEWAY LEDGER', title: 'Automated Reconciliation' },
    customers: { crumb: 'FINANCE & GROWTH / CRM & RBAC', title: 'Client CRM & Granular RBAC' },
    marketing: { crumb: 'FINANCE & GROWTH / PROMOTIONS', title: 'Coupons & Waitlist' },
    emails: { crumb: 'FINANCE & GROWTH / DISPATCH LOG', title: 'Mail Dispatch Center' },
    workflows: { crumb: 'AUTONOMOUS / TRIGGERS', title: 'No-Code Workflow Triggers' },
    profile: { crumb: 'GOVERNANCE / EXECUTIVE IDENTITY', title: 'Admin Profile & Security' },
    snapshots: { crumb: 'AUTONOMOUS / RECOVERY', title: 'One-Click Rollback Sandbox' },
    security: { crumb: 'GOVERNANCE / ZERO-TRUST', title: 'Security & Audit Logs' },
    settings: { crumb: 'GOVERNANCE / PREFERENCES', title: 'Console Settings' },
  };

  const state = {
    token: sessionStorage.getItem('vsp_admin_token') || '',
    sessionExp: Number(sessionStorage.getItem('vsp_admin_exp') || 0),
    user: null,
    challengeToken: '',
    activeView: 'overview',
    region: localStorage.getItem('vsp_admin_region') || 'ALL',
    currency: localStorage.getItem('vsp_admin_currency') || 'INR',
    theme: localStorage.getItem('vsp_admin_theme') || 'gold',
    glass: localStorage.getItem('vsp_admin_glass') || 'frosted',
    idleTimeoutMin: Number(localStorage.getItem('vsp_admin_idle_min') || 15),
    lastActivity: Date.now(),
    cache: {
      overview: null,
      orders: [],
      products: [],
      categories: [],
      subs: [],
      customers: [],
      coupons: [],
      subscribers: [],
      emails: [],
      auditLogs: [],
      security: null,
      regions: [],
    },
    filters: {
      orderStatus: 'ALL',
      orderSearch: '',
      productSearch: '',
      productGender: 'ALL',
      productStock: 'ALL',
      customerSearch: '',
      auditSeverity: 'ALL',
      auditSearch: '',
    },
  };

  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('data-glass', state.glass);

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function formatMoney(usd, compact = false) {
    const cfg = CURRENCY_CONFIG[state.currency] || CURRENCY_CONFIG.INR;
    const val = Number(usd || 0) * cfg.rate;
    if (compact) {
      if (Math.abs(val) >= 1e7) return `${cfg.symbol}${(val / 1e7).toFixed(2)}Cr`;
      if (Math.abs(val) >= 1e5 && state.currency === 'INR') return `${cfg.symbol}${(val / 1e5).toFixed(2)}L`;
      if (Math.abs(val) >= 1e6) return `${cfg.symbol}${(val / 1e6).toFixed(2)}M`;
      if (Math.abs(val) >= 1e3) return `${cfg.symbol}${(val / 1e3).toFixed(1)}K`;
    }
    return `${cfg.symbol}${Math.round(val).toLocaleString(cfg.locale)}`;
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }

  function toast(msg, type = 'ok') {
    const stack = document.getElementById('toastStack');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    stack.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  async function api(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };
    if (state.token) {
      headers.authtoken = state.token;
    }
    const res = await fetch(path, { ...options, headers });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok) {
      let errMsg = `HTTP ${res.status}`;
      try {
        const body = await res.json();
        errMsg = body.err || body.error || body.message || errMsg;
      } catch (_) {}
      if (res.status === 401 && !path.startsWith('/api/admin/auth/')) {
        lockSession('Session expired or revoked. Please sign in again.');
      }
      throw new Error(errMsg);
    }
    if (contentType.includes('text/csv')) return res.text();
    return res.json();
  }

  async function downloadCsv(entity) {
    try {
      const csv = await api(`/api/admin/export/${entity}`);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `vespera-${entity}-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast(`Exported ${entity}.csv`);
    } catch (err) {
      toast(err.message, 'err');
    }
  }

  function statusBadge(status) {
    const map = {
      Completed: 'emerald',
      Dispatched: 'sky',
      Processing: 'gold',
      'Not Processed': 'amber',
      Cancelled: 'ruby',
      ENFORCED: 'emerald',
      ACTIVE: 'emerald',
      INFO: 'sky',
      WARN: 'amber',
      CRITICAL: 'ruby',
    };
    return `<span class="badge badge-${map[status] || 'neutral'}">${esc(status)}</span>`;
  }

  /* ==================== DRAWER & MODAL ==================== */
  function openDrawer(title, html) {
    document.getElementById('drawerTitle').textContent = title;
    document.getElementById('drawerBody').innerHTML = html;
    document.getElementById('drawerBackdrop').classList.remove('hidden');
    document.getElementById('drawerPanel').classList.remove('hidden');
  }
  function closeDrawer() {
    document.getElementById('drawerBackdrop').classList.add('hidden');
    document.getElementById('drawerPanel').classList.add('hidden');
  }
  function openModal(title, html) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = html;
    document.getElementById('modalBackdrop').classList.remove('hidden');
    document.getElementById('modalPanel').classList.remove('hidden');
  }
  function closeModal() {
    document.getElementById('modalBackdrop').classList.add('hidden');
    document.getElementById('modalPanel').classList.add('hidden');
  }

  /* ==================== AUTH FLOW ==================== */
  function showAuthGate(message = '') {
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('authGate').classList.remove('hidden');
    document.getElementById('loginStep1').classList.remove('hidden');
    document.getElementById('loginStep2').classList.add('hidden');
    const errEl = document.getElementById('loginError');
    if (message) {
      errEl.textContent = message;
      errEl.classList.remove('hidden');
    } else {
      errEl.classList.add('hidden');
    }
  }

  function lockSession(message = '') {
    state.token = '';
    state.sessionExp = 0;
    state.user = null;
    state.challengeToken = '';
    sessionStorage.removeItem('vsp_admin_token');
    sessionStorage.removeItem('vsp_admin_exp');
    closeDrawer();
    closeModal();
    showAuthGate(message);
  }

  async function initSession() {
    if (!state.token) {
      showAuthGate();
      return;
    }
    try {
      const s = await api('/api/admin/auth/session');
      state.user = s.user;
      state.sessionExp = s.exp;
      sessionStorage.setItem('vsp_admin_exp', String(s.exp));
      enterPortal();
    } catch (_) {
      lockSession();
    }
  }

  function enterPortal() {
    document.getElementById('authGate').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');
    const name = state.user?.name || 'Atelier Director';
    document.getElementById('operatorName').textContent = name;
    document.getElementById('operatorRole').textContent = state.user?.tier || 'Atelier Director';
    document.getElementById('operatorAvatar').textContent = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
    document.getElementById('currencySelect').value = state.currency;
    loadAllData().then(() => navigate(state.activeView));
  }

  async function loadAllData() {
    try {
      const [overview, orders, products, categories, subs, customers, coupons, subscribers, emails, auditLogs, security, regions, copilot] =
        await Promise.all([
          api('/api/admin/overview'),
          api('/api/admin/orders'),
          api('/api/products/500'),
          api('/api/categories'),
          api('/api/subs'),
          api('/api/admin/customers'),
          api('/api/coupons'),
          api('/api/admin/subscribers'),
          api('/api/admin/emails'),
          api('/api/admin/audit-logs?limit=200'),
          api('/api/admin/security-status'),
          api('/api/admin/enterprise/regions'),
          api('/api/admin/enterprise/copilot'),
        ]);
      state.cache = { overview, orders, products, categories, subs, customers, coupons, subscribers, emails, auditLogs, security, regions };
      document.getElementById('navBadgeOrders').textContent = orders.filter((o) => o.orderStatus !== 'Completed' && o.orderStatus !== 'Cancelled').length;
      document.getElementById('navBadgeLowStock').textContent = products.filter((p) => Number(p.quantity) <= 5).length;
      const anomBadge = document.getElementById('navBadgeAnomalies');
      if (anomBadge) anomBadge.textContent = (copilot?.anomalies || []).length;
    } catch (err) {
      toast(`Sync error: ${err.message}`, 'err');
    }
  }

  let enterprise = null;
  function getEnterprise() {
    if (!enterprise && window.VesperaEnterprise) {
      enterprise = window.VesperaEnterprise.createViews({
        state, api, esc, formatMoney, fmtDate, toast, statusBadge,
        openModal, closeModal, openDrawer, navigate, reloadAll: loadAllData,
      });
    }
    return enterprise;
  }

  function navigate(view) {
    if (!VIEW_META[view]) view = 'overview';
    if (view !== 'warroom' && window.VesperaEnterprise) {
      window.VesperaEnterprise.stopWarRoomPoll();
    }
    state.activeView = view;
    document.querySelectorAll('#sidebarNav .nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
    document.getElementById('topbarCrumb').textContent = VIEW_META[view].crumb;
    document.getElementById('topbarTitle').textContent = VIEW_META[view].title;
    document.getElementById('sidebar').classList.remove('open');

    const root = document.getElementById('viewContainer');
    const ent = getEnterprise();
    const renderers = {
      overview: renderOverview,
      warroom: ent.renderWarRoom,
      copilot: ent.renderCopilot,
      analytics: renderAnalytics,
      regions: ent.renderRegions,
      oms: ent.renderOms,
      orders: renderOrders,
      pim: ent.renderPim,
      products: renderProducts,
      taxonomy: renderTaxonomy,
      reconciliation: ent.renderReconciliation,
      customers: renderCustomers,
      marketing: renderMarketing,
      emails: renderEmails,
      workflows: ent.renderWorkflows,
      profile: ent.renderProfile,
      snapshots: ent.renderSnapshots,
      security: renderSecurity,
      settings: renderSettings,
    };
    renderers[view](root);
  }

  /* ==================== VIEW 1: EXECUTIVE OVERVIEW ==================== */
  function renderOverview(root) {
    const ov = state.cache.overview;
    if (!ov) { root.innerHTML = '<div class="loading-state">Loading overview...</div>'; return; }
    const series = ov.monthlySeries || [];
    const C = window.VesperaCharts;

    root.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group">
          <span class="badge badge-emerald"><span class="sec-dot"></span> ALL SYSTEMS OPERATIONAL</span>
          <span class="badge badge-gold">ENGINE: ${esc((state.cache.security?.engine || 'local').toUpperCase())}</span>
        </div>
        <div class="toolbar-group">
          <button class="btn-outline btn-sm" id="ovExportOrders">Export Orders CSV</button>
          <button class="btn-outline btn-sm" id="ovExportProducts">Export Inventory CSV</button>
          <button class="btn-primary btn-sm" id="ovAddProduct">+ Add Product</button>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Gross Revenue</span>${C.renderSparkline(series.map((s) => s.revenue || 2), '#d9bc8c')}</div>
          <div class="kpi-value">${esc(formatMoney(ov.totalRevenue))}</div>
          <div class="kpi-bottom"><span>${ov.totalOrders} total order(s)</span><span class="badge badge-emerald">LIVE</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Avg Order Value</span>${C.renderSparkline([22, 26, 28, 31, 30, 34], '#38bdf8')}</div>
          <div class="kpi-value">${esc(formatMoney(ov.avgOrderValue))}</div>
          <div class="kpi-bottom"><span>Fulfillment Rate</span><strong class="mono">${ov.fulfillmentRate}%</strong></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Inventory Valuation</span>${C.renderSparkline([60, 62, 65, 64, 68, 72], '#34d399')}</div>
          <div class="kpi-value">${esc(formatMoney(ov.inventoryValuation, true))}</div>
          <div class="kpi-bottom"><span>${ov.totalProducts} SKUs · ${ov.totalUnitsSold} sold</span><span class="badge badge-amber">${(ov.lowStockProducts || []).length} LOW</span></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Registered Clients</span>${C.renderSparkline([10, 12, 13, 15, 16, ov.totalCustomers || 17], '#a78bfa')}</div>
          <div class="kpi-value">${ov.totalCustomers}</div>
          <div class="kpi-bottom"><span>${ov.totalSubscribers} waitlist · ${ov.totalEmailsSent} emails</span><span class="badge badge-sky">${ov.activeCoupons} PROMOS</span></div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Revenue Trajectory (6 Months)</h3><div class="card-sub">Live order ledger excluding cancelled transactions</div></div>
          </div>
          <div id="ovAreaChart"></div>
        </div>
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Payment Method Mix</h3><div class="card-sub">UPI Instant, Card Vault, Wallet &amp; COD</div></div>
          </div>
          <div id="ovDonutChart"></div>
        </div>
      </div>

      <div class="grid-equal-2">
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Top Luxury Maisons (Catalog GMV)</h3><div class="card-sub">Ranked by cumulative sold value</div></div>
            <button class="btn-outline btn-sm" data-goto="analytics">Full Analytics &rarr;</button>
          </div>
          <div id="ovBrandBars"></div>
        </div>
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Department Split</h3><div class="card-sub">Men, Women &amp; Unisex collection performance</div></div>
          </div>
          <div id="ovGenderBars"></div>
          <div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--border)">
            <div class="card-sub" style="margin-bottom:8px">ORDER STATUS DISTRIBUTION</div>
            <div class="chip-row">
              ${Object.entries(ov.statusCounts || {}).map(([k, v]) => `<span class="badge badge-neutral">${esc(k)}: ${v}</span>`).join('') || '<span class="muted">No orders yet</span>'}
            </div>
          </div>
        </div>
      </div>

      <div class="grid-equal-2">
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Recent Orders</h3><div class="card-sub">Click any row to inspect &amp; update fulfillment</div></div>
            <button class="btn-outline btn-sm" data-goto="orders">All Orders &rarr;</button>
          </div>
          <div class="feed-list">
            ${(ov.recentOrders || []).map((o) => `
              <div class="feed-row" style="cursor:pointer" data-open-order="${esc(o._id)}">
                <div>
                  <div class="mono" style="font-weight:600">${esc(o.orderNumber || o._id)}</div>
                  <div class="muted" style="font-size:11.5px">${esc(o.shippingAddress?.name || 'Client')} · ${esc(o.shippingAddress?.city || '')}</div>
                </div>
                <div style="text-align:right">
                  <div class="mono" style="color:var(--accent-bright);font-weight:600">${esc(formatMoney((o.paymentIntent?.amount || 0) / 100))}</div>
                  ${statusBadge(o.orderStatus)}
                </div>
              </div>
            `).join('') || '<div class="muted">No orders placed yet.</div>'}
          </div>
        </div>
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Security &amp; Audit Stream</h3><div class="card-sub">Immutable executive activity feed</div></div>
            <button class="btn-outline btn-sm" data-goto="security">Security Center &rarr;</button>
          </div>
          <div class="feed-list">
            ${(ov.recentAuditLogs || []).map((l) => `
              <div class="feed-row">
                <div style="min-width:0">
                  <div class="mono" style="font-size:11.5px;font-weight:600">${esc(l.action)}</div>
                  <div class="muted" style="font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(l.actorEmail)} · ${esc(l.details || l.target)}</div>
                </div>
                ${statusBadge(l.severity)}
              </div>
            `).join('') || '<div class="muted">Audit events appear here in real time.</div>'}
          </div>
        </div>
      </div>
    `;

    C.renderAreaChart(document.getElementById('ovAreaChart'), series, formatMoney);
    C.renderDonutChart(
      document.getElementById('ovDonutChart'),
      (ov.paymentMix || []).map((m) => ({ label: m.method, value: m.amount })),
      formatMoney,
      'VOLUME'
    );
    C.renderHorizontalBars(
      document.getElementById('ovBrandBars'),
      (ov.brandLeaderboard || []).slice(0, 6).map((b) => ({ label: b.brand, value: b.revenue, meta: `${b.unitsSold} sold` })),
      formatMoney
    );
    C.renderHorizontalBars(
      document.getElementById('ovGenderBars'),
      (ov.genderBreakdown || []).map((g) => ({ label: g.gender, value: g.revenue, meta: `${g.products} SKUs` })),
      formatMoney
    );

    document.getElementById('ovExportOrders').onclick = () => downloadCsv('orders');
    document.getElementById('ovExportProducts').onclick = () => downloadCsv('products');
    document.getElementById('ovAddProduct').onclick = () => openProductModal(null);
    root.querySelectorAll('[data-goto]').forEach((b) => (b.onclick = () => navigate(b.dataset.goto)));
    root.querySelectorAll('[data-open-order]').forEach((el) => (el.onclick = () => openOrderDrawer(el.dataset.openOrder)));
  }

  /* ==================== VIEW 2: ANALYTICS ==================== */
  function renderAnalytics(root) {
    const ov = state.cache.overview;
    if (!ov) return;
    const C = window.VesperaCharts;
    root.innerHTML = `
      <div class="toolbar">
        <div class="muted">Deep financial breakdown across brands, departments, categories, and payment rails.</div>
        <div class="toolbar-group">
          <button class="btn-outline btn-sm" id="anExportOrders">Export Orders CSV</button>
          <button class="btn-outline btn-sm" id="anExportProducts">Export Catalog CSV</button>
        </div>
      </div>
      <div class="grid-equal-2">
        <div class="card"><div class="card-head"><h3 class="card-title">Brand Revenue Leaderboard (Top 10)</h3></div><div id="anBrands"></div></div>
        <div class="card"><div class="card-head"><h3 class="card-title">Section Performance</h3></div><div id="anSections"></div></div>
      </div>
      <div class="grid-equal-2">
        <div class="card"><div class="card-head"><h3 class="card-title">Category Breakdown</h3></div><div id="anCats"></div></div>
        <div class="card"><div class="card-head"><h3 class="card-title">Top 5 Bestselling Products</h3></div>
          <div class="feed-list">
            ${(ov.topProducts || []).map((p, i) => `
              <div class="feed-row">
                <div class="cell-flex">
                  <span class="badge badge-gold">#${i + 1}</span>
                  ${p.image ? `<img class="prod-thumb" src="${esc(p.image)}" alt="${esc(p.title)}"/>` : ''}
                  <div><strong>${esc(p.title)}</strong><div class="muted" style="font-size:11px">${p.sold} sold · ${p.quantity} left</div></div>
                </div>
                <span class="mono" style="color:var(--accent-bright);font-weight:600">${esc(formatMoney(p.revenue))}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
    C.renderHorizontalBars(document.getElementById('anBrands'), (ov.brandLeaderboard || []).map((b) => ({ label: b.brand, value: b.revenue, meta: `${b.products} SKUs` })), formatMoney);
    C.renderHorizontalBars(document.getElementById('anSections'), (ov.sectionBreakdown || []).map((s) => ({ label: s.section, value: s.revenue, meta: `${s.products} SKUs` })), formatMoney);
    C.renderHorizontalBars(document.getElementById('anCats'), (ov.categoryBreakdown || []).map((c) => ({ label: c.name, value: c.revenue, meta: `${c.count} items` })), formatMoney);
    document.getElementById('anExportOrders').onclick = () => downloadCsv('orders');
    document.getElementById('anExportProducts').onclick = () => downloadCsv('products');
  }

  /* ==================== VIEW 3: ORDERS ==================== */
  function renderOrders(root) {
    const statuses = ['ALL', 'Not Processed', 'Processing', 'Dispatched', 'Completed', 'Cancelled'];
    const q = state.filters.orderSearch.toLowerCase();
    const filtered = state.cache.orders.filter((o) => {
      if (state.filters.orderStatus !== 'ALL' && o.orderStatus !== state.filters.orderStatus) return false;
      if (!q) return true;
      return (
        (o.orderNumber || '').toLowerCase().includes(q) ||
        (o.shippingAddress?.name || '').toLowerCase().includes(q) ||
        (o.shippingAddress?.email || '').toLowerCase().includes(q) ||
        (o.shippingAddress?.city || '').toLowerCase().includes(q)
      );
    });

    root.innerHTML = `
      <div class="toolbar">
        <div class="chip-row">
          ${statuses.map((s) => `<button class="chip ${state.filters.orderStatus === s ? 'active' : ''}" data-ostatus="${esc(s)}">${esc(s)}</button>`).join('')}
        </div>
        <div class="toolbar-group">
          <input type="text" id="orderSearchInput" placeholder="Search order #, client, city..." value="${esc(state.filters.orderSearch)}" style="width:230px" />
          <button class="btn-outline btn-sm" id="exportOrdersBtn">Export CSV</button>
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Order #</th><th>Customer</th><th>Items</th><th>Payment</th><th>Total</th><th>Status</th><th>Date</th><th></th></tr>
            </thead>
            <tbody>
              ${filtered.map((o) => {
                const method = (o.paymentIntent?.payment_method_types || ['card']).join(', ').toUpperCase();
                return `
                  <tr>
                    <td class="mono" style="font-weight:600;color:var(--accent-bright)">${esc(o.orderNumber || o._id)}</td>
                    <td><strong>${esc(o.shippingAddress?.name || 'Client')}</strong><div class="muted" style="font-size:11px">${esc(o.shippingAddress?.email || '')}</div></td>
                    <td>${(o.products || []).reduce((s, p) => s + Number(p.count || 1), 0)} unit(s)</td>
                    <td><span class="badge badge-neutral">${esc(method)}</span></td>
                    <td class="mono" style="font-weight:600">${esc(formatMoney((o.paymentIntent?.amount || 0) / 100))}</td>
                    <td>${statusBadge(o.orderStatus)}</td>
                    <td class="muted mono" style="font-size:11.5px">${esc(fmtDate(o.createdAt))}</td>
                    <td><button class="btn-outline btn-sm" data-open-order="${esc(o._id)}">Manage</button></td>
                  </tr>
                `;
              }).join('') || '<tr><td colspan="8" class="muted" style="text-align:center;padding:28px">No matching orders found.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-ostatus]').forEach((b) => (b.onclick = () => { state.filters.orderStatus = b.dataset.ostatus; renderOrders(root); }));
    document.getElementById('orderSearchInput').oninput = (e) => { state.filters.orderSearch = e.target.value; renderOrders(root); };
    document.getElementById('exportOrdersBtn').onclick = () => downloadCsv('orders');
    root.querySelectorAll('[data-open-order]').forEach((b) => (b.onclick = () => openOrderDrawer(b.dataset.openOrder)));
  }

  function openOrderDrawer(orderId) {
    const o = state.cache.orders.find((x) => x._id === orderId);
    if (!o) return;
    const addr = o.shippingAddress || {};
    const method = (o.paymentIntent?.payment_method_types || ['card']).join(', ').toUpperCase();
    openDrawer(
      `Order ${o.orderNumber || o._id}`,
      `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
          ${statusBadge(o.orderStatus)}
          <span class="mono" style="font-size:18px;font-weight:700;color:var(--accent-bright)">${esc(formatMoney((o.paymentIntent?.amount || 0) / 100))}</span>
        </div>

        <div class="card" style="padding:14px">
          <div class="muted" style="font-size:10.5px;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:8px">Fulfillment Transition</div>
          <div class="form-grid-2">
            <select id="drawerOrderStatus">
              ${['Not Processed', 'Processing', 'Dispatched', 'Completed', 'Cancelled'].map((s) => `<option ${o.orderStatus === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
            <input type="text" id="drawerOrderNote" placeholder="Optional tracking / courier note" />
          </div>
          <button class="btn-primary w-full" style="margin-top:10px" id="saveOrderStatusBtn">Commit Status Update</button>
        </div>

        <div class="card" style="padding:14px">
          <div class="muted" style="font-size:10.5px;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:8px">Recipient &amp; Payment</div>
          <div><strong>${esc(addr.name || '')}</strong> · ${esc(addr.number || '')}</div>
          <div class="muted">${esc(addr.email || '')}</div>
          <div style="margin-top:6px">${esc([addr.address1, addr.address2, addr.city, addr.state, addr.zipcode, addr.country].filter(Boolean).join(', '))}</div>
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);display:flex;justify-content:space-between">
            <span>Method: <strong>${esc(method)}</strong> ${o.paymentIntent?.upiId ? `(${esc(o.paymentIntent.upiId)})` : ''}</span>
            <span class="mono muted">${esc(o.paymentIntent?.id || '')}</span>
          </div>
          ${o.couponCode ? `<div style="margin-top:6px;color:var(--emerald)">Coupon Applied: <strong>${esc(o.couponCode)}</strong> (−${esc(formatMoney(o.discountAmount || 0))})</div>` : ''}
          ${o.giftWrap ? `<div style="margin-top:6px;color:var(--accent)">Gift Wrap: ${esc(o.giftMessage || 'Complimentary Coffret')}</div>` : ''}
        </div>

        <div class="card" style="padding:14px">
          <div class="muted" style="font-size:10.5px;letter-spacing:0.1em;text-transform:uppercase;margin-bottom:10px">Line Items</div>
          <div class="feed-list">
            ${(o.products || []).map((p) => `
              <div class="feed-row">
                <div class="cell-flex">
                  <img class="prod-thumb" src="${esc(p.image || p.product?.images?.[0]?.url || '/images/brands/rolex-daytona.jpg')}" alt="${esc(p.title || '')}"/>
                  <div>
                    <strong>${esc(p.title || p.product?.title || 'Luxury Item')}</strong>
                    <div class="muted" style="font-size:11px">Qty ${p.count} · ${esc(p.color || '')} ${p.size ? `· ${esc(p.size)}` : ''}</div>
                  </div>
                </div>
                <span class="mono">${esc(formatMoney((p.price || 0) * (p.count || 1)))}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card" style="padding:14px">
          <div class="muted" style="font-size:10.5px;letter-spacing:0.1em;text-transform:uppercase">Order Audit Timeline</div>
          <div class="timeline">
            ${(o.timeline || []).map((t) => `
              <div class="timeline-item">
                <div style="display:flex;justify-content:space-between"><strong>${esc(t.status)}</strong><span class="mono muted" style="font-size:10.5px">${esc(fmtDate(t.timestamp))}</span></div>
                <div class="muted" style="font-size:12px">${esc(t.note || '')}</div>
              </div>
            `).join('') || '<div class="muted">No timeline entries yet.</div>'}
          </div>
        </div>
      `
    );

    document.getElementById('saveOrderStatusBtn').onclick = async () => {
      const nextStatus = document.getElementById('drawerOrderStatus').value;
      const note = document.getElementById('drawerOrderNote').value.trim();
      try {
        await api('/api/admin/order-status', {
          method: 'PUT',
          body: JSON.stringify({ orderId: o._id, orderStatus: nextStatus, note }),
        });
        toast(`Order ${o.orderNumber} updated to ${nextStatus}`);
        await loadAllData();
        openOrderDrawer(o._id);
        renderOrders(document.getElementById('viewContainer'));
      } catch (err) {
        toast(err.message, 'err');
      }
    };
  }

  /* ==================== VIEW 4: PRODUCTS & INVENTORY ==================== */
  function renderProducts(root) {
    const q = state.filters.productSearch.toLowerCase();
    const filtered = state.cache.products.filter((p) => {
      if (state.filters.productGender !== 'ALL' && (p.gender || 'Unisex') !== state.filters.productGender) return false;
      if (state.filters.productStock === 'LOW' && Number(p.quantity) > 5) return false;
      if (state.filters.productStock === 'OUT' && Number(p.quantity) > 0) return false;
      if (!q) return true;
      return (
        (p.title || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.section || '').toLowerCase().includes(q)
      );
    });

    root.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group">
          <input type="text" id="prodSearchInput" placeholder="Search title, brand, SKU..." value="${esc(state.filters.productSearch)}" style="width:230px" />
          <select id="prodGenderFilter">
            <option value="ALL" ${state.filters.productGender === 'ALL' ? 'selected' : ''}>All Departments</option>
            <option value="Men" ${state.filters.productGender === 'Men' ? 'selected' : ''}>Men</option>
            <option value="Women" ${state.filters.productGender === 'Women' ? 'selected' : ''}>Women</option>
            <option value="Unisex" ${state.filters.productGender === 'Unisex' ? 'selected' : ''}>Unisex</option>
          </select>
          <select id="prodStockFilter">
            <option value="ALL" ${state.filters.productStock === 'ALL' ? 'selected' : ''}>All Stock Levels</option>
            <option value="LOW" ${state.filters.productStock === 'LOW' ? 'selected' : ''}>Low Stock (&le;5)</option>
            <option value="OUT" ${state.filters.productStock === 'OUT' ? 'selected' : ''}>Out of Stock</option>
          </select>
        </div>
        <div class="toolbar-group">
          <button class="btn-outline btn-sm" id="exportProdsBtn">Export CSV</button>
          <button class="btn-primary btn-sm" id="newProdBtn">+ New Product</button>
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Product</th><th>SKU</th><th>Dept / Section</th><th>Price</th><th>Stock Control</th><th>Sold</th><th>Actions</th></tr>
            </thead>
            <tbody>
              ${filtered.map((p) => {
                const img = p.images?.[0]?.url || '/images/brands/rolex-daytona.jpg';
                const qty = Number(p.quantity || 0);
                return `
                  <tr>
                    <td>
                      <div class="cell-flex">
                        <img class="prod-thumb" src="${esc(img)}" alt="${esc(p.title)}" />
                        <div>
                          <strong>${esc(p.title)}</strong>
                          <div class="muted" style="font-size:11px">${esc(p.brand || '')} ${p.featured ? '· ★ Featured' : ''}</div>
                        </div>
                      </div>
                    </td>
                    <td class="mono muted" style="font-size:11.5px">${esc(p.sku || '—')}</td>
                    <td><span class="badge badge-neutral">${esc(p.gender || 'Unisex')} · ${esc(p.section || 'General')}</span></td>
                    <td class="mono" style="color:var(--accent-bright);font-weight:600">${esc(formatMoney(p.price))}</td>
                    <td>
                      <div class="cell-flex">
                        <div class="stock-stepper">
                          <button data-stock-dec="${esc(p.slug)}">−</button>
                          <span>${qty}</span>
                          <button data-stock-inc="${esc(p.slug)}">+</button>
                        </div>
                        ${qty === 0 ? '<span class="badge badge-ruby">OUT</span>' : qty <= 5 ? '<span class="badge badge-amber">LOW</span>' : ''}
                      </div>
                    </td>
                    <td class="mono">${p.sold || 0}</td>
                    <td>
                      <div class="cell-flex">
                        <button class="btn-outline btn-sm" data-edit-prod="${esc(p.slug)}">Edit</button>
                        <button class="btn-danger btn-sm" data-del-prod="${esc(p.slug)}">Delete</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:28px">No matching products found.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById('prodSearchInput').oninput = (e) => { state.filters.productSearch = e.target.value; renderProducts(root); };
    document.getElementById('prodGenderFilter').onchange = (e) => { state.filters.productGender = e.target.value; renderProducts(root); };
    document.getElementById('prodStockFilter').onchange = (e) => { state.filters.productStock = e.target.value; renderProducts(root); };
    document.getElementById('exportProdsBtn').onclick = () => downloadCsv('products');
    document.getElementById('newProdBtn').onclick = () => openProductModal(null);

    root.querySelectorAll('[data-edit-prod]').forEach((b) => {
      b.onclick = () => openProductModal(state.cache.products.find((p) => p.slug === b.dataset.editProd));
    });
    root.querySelectorAll('[data-del-prod]').forEach((b) => {
      b.onclick = async () => {
        if (!confirm(`Permanently delete ${b.dataset.delProd}?`)) return;
        try {
          await api(`/api/product/${encodeURIComponent(b.dataset.delProd)}`, { method: 'DELETE' });
          await api('/api/admin/audit-logs', { method: 'POST', body: JSON.stringify({ action: 'PRODUCT_DELETED', target: b.dataset.delProd, severity: 'WARN', details: 'Removed product from catalog' }) });
          toast('Product removed');
          await loadAllData();
          renderProducts(root);
        } catch (err) { toast(err.message, 'err'); }
      };
    });

    const adjustStock = async (slug, delta) => {
      const p = state.cache.products.find((x) => x.slug === slug);
      if (!p) return;
      const nextQty = Math.max(0, Number(p.quantity || 0) + delta);
      try {
        await api(`/api/product/${encodeURIComponent(slug)}`, { method: 'PUT', body: JSON.stringify({ quantity: nextQty }) });
        p.quantity = nextQty;
        await api('/api/admin/audit-logs', { method: 'POST', body: JSON.stringify({ action: 'STOCK_ADJUSTED', target: p.sku || slug, severity: 'INFO', details: `Stock updated to ${nextQty}` }) });
        toast(`${p.title} stock → ${nextQty}`);
        document.getElementById('navBadgeLowStock').textContent = state.cache.products.filter((x) => Number(x.quantity) <= 5).length;
        renderProducts(root);
      } catch (err) { toast(err.message, 'err'); }
    };
    root.querySelectorAll('[data-stock-inc]').forEach((b) => (b.onclick = () => adjustStock(b.dataset.stockInc, 1)));
    root.querySelectorAll('[data-stock-dec]').forEach((b) => (b.onclick = () => adjustStock(b.dataset.stockDec, -1)));
  }

  function openProductModal(product) {
    const isEdit = Boolean(product);
    const p = product || {
      title: '', brand: '', sku: '', subtitle: '', description: '',
      gender: 'Men', section: 'Watches', price: 1200, quantity: 5,
      color: 'Black', sizes: ['Standard'], badge: '', featured: false,
      category: state.cache.categories[0]?._id || '',
      images: [{ url: BRAND_IMAGE_PRESETS[0] }],
    };
    const currentImg = p.images?.[0]?.url || BRAND_IMAGE_PRESETS[0];

    openModal(
      isEdit ? `Edit Product — ${p.title}` : 'Create New Luxury Product',
      `
        <form id="prodForm">
          <div class="form-grid-2">
            <label class="field"><span>Title *</span><input type="text" id="pfTitle" value="${esc(p.title)}" required /></label>
            <label class="field"><span>Brand / Maison *</span><input type="text" id="pfBrand" value="${esc(p.brand)}" required /></label>
          </div>
          <div class="form-grid-3">
            <label class="field"><span>SKU</span><input type="text" id="pfSku" value="${esc(p.sku)}" /></label>
            <label class="field"><span>Price (USD Base) *</span><input type="number" id="pfPrice" value="${esc(p.price)}" min="1" required /></label>
            <label class="field"><span>Stock Quantity *</span><input type="number" id="pfQty" value="${esc(p.quantity)}" min="0" required /></label>
          </div>
          <div class="form-grid-3">
            <label class="field"><span>Gender</span>
              <select id="pfGender">
                ${['Men', 'Women', 'Unisex'].map((g) => `<option ${p.gender === g ? 'selected' : ''}>${g}</option>`).join('')}
              </select>
            </label>
            <label class="field"><span>Section</span>
              <select id="pfSection">
                ${['Tops', 'Bottoms', 'Dresses', 'Outerwear', 'Formalwear', 'Footwear', 'Accessories', 'Watches'].map((s) => `<option ${p.section === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </label>
            <label class="field"><span>Category</span>
              <select id="pfCategory">
                ${state.cache.categories.map((c) => `<option value="${esc(c._id)}" ${(p.category?._id || p.category) === c._id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="form-grid-2">
            <label class="field"><span>Primary Image URL</span><input type="text" id="pfImg" value="${esc(currentImg)}" required /></label>
            <label class="field"><span>Or Pick Verified Brand Asset</span>
              <select id="pfImgPreset">
                <option value="">— Choose studio photo —</option>
                ${BRAND_IMAGE_PRESETS.map((u) => `<option value="${esc(u)}" ${u === currentImg ? 'selected' : ''}>${esc(u.split('/').pop())}</option>`).join('')}
              </select>
            </label>
          </div>
          <div style="display:flex;align-items:center;gap:16px;margin-bottom:14px">
            <img id="pfImgPreview" src="${esc(currentImg)}" class="prod-thumb" style="width:68px;height:68px" alt="Preview"/>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="checkbox" id="pfFeatured" ${p.featured ? 'checked' : ''} />
              <span>Feature on Home Flagship</span>
            </label>
          </div>
          <label class="field"><span>Subtitle</span><input type="text" id="pfSubtitle" value="${esc(p.subtitle || '')}" /></label>
          <label class="field"><span>Description</span><textarea id="pfDesc" rows="3">${esc(p.description || '')}</textarea></label>
          <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px">
            <button type="button" class="btn-outline" id="pfCancel">Cancel</button>
            <button type="submit" class="btn-primary">${isEdit ? 'Save Changes' : 'Publish Product'}</button>
          </div>
        </form>
      `
    );

    const imgInput = document.getElementById('pfImg');
    const preview = document.getElementById('pfImgPreview');
    imgInput.oninput = () => (preview.src = imgInput.value || '/images/brands/rolex-daytona.jpg');
    document.getElementById('pfImgPreset').onchange = (e) => { if (e.target.value) { imgInput.value = e.target.value; preview.src = e.target.value; } };
    document.getElementById('pfCancel').onclick = closeModal;

    document.getElementById('prodForm').onsubmit = async (e) => {
      e.preventDefault();
      const payload = {
        title: document.getElementById('pfTitle').value.trim(),
        brand: document.getElementById('pfBrand').value.trim(),
        sku: document.getElementById('pfSku').value.trim(),
        price: Number(document.getElementById('pfPrice').value),
        quantity: Number(document.getElementById('pfQty').value),
        gender: document.getElementById('pfGender').value,
        section: document.getElementById('pfSection').value,
        category: document.getElementById('pfCategory').value,
        subtitle: document.getElementById('pfSubtitle').value.trim(),
        description: document.getElementById('pfDesc').value.trim(),
        featured: document.getElementById('pfFeatured').checked,
        images: [{ public_id: `adm_${Date.now()}`, url: imgInput.value.trim() }],
      };
      try {
        if (isEdit) {
          await api(`/api/product/${encodeURIComponent(p.slug)}`, { method: 'PUT', body: JSON.stringify(payload) });
          await api('/api/admin/audit-logs', { method: 'POST', body: JSON.stringify({ action: 'PRODUCT_UPDATED', target: p.slug, severity: 'INFO', details: payload.title }) });
          toast('Product updated');
        } else {
          await api('/api/product', { method: 'POST', body: JSON.stringify(payload) });
          await api('/api/admin/audit-logs', { method: 'POST', body: JSON.stringify({ action: 'PRODUCT_CREATED', target: payload.sku || payload.title, severity: 'INFO', details: payload.title }) });
          toast('New product published');
        }
        closeModal();
        await loadAllData();
        navigate('products');
      } catch (err) { toast(err.message, 'err'); }
    };
  }

  /* ==================== VIEW 5: TAXONOMY ==================== */
  function renderTaxonomy(root) {
    root.innerHTML = `
      <div class="grid-equal-2">
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Departments / Categories (${state.cache.categories.length})</h3></div>
            <button class="btn-primary btn-sm" id="addCatBtn">+ Add Category</button>
          </div>
          <div class="feed-list">
            ${state.cache.categories.map((c) => `
              <div class="feed-row">
                <div class="cell-flex">
                  <img class="prod-thumb" src="${esc(c.images?.[0]?.url || '/images/brands/rolex-daytona.jpg')}" alt="${esc(c.name)}"/>
                  <div><strong>${esc(c.name)}</strong><div class="mono muted" style="font-size:11px">/${esc(c.slug)}</div></div>
                </div>
                <button class="btn-danger btn-sm" data-del-cat="${esc(c.slug)}">Delete</button>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-head">
            <div><h3 class="card-title">Subcategories / Sections (${state.cache.subs.length})</h3></div>
            <button class="btn-primary btn-sm" id="addSubBtn">+ Add Subcategory</button>
          </div>
          <div class="feed-list">
            ${state.cache.subs.map((s) => `
              <div class="feed-row">
                <div class="cell-flex">
                  <img class="prod-thumb" src="${esc(s.images?.[0]?.url || '/images/brands/rolex-daytona.jpg')}" alt="${esc(s.name)}"/>
                  <div><strong>${esc(s.name)}</strong><div class="mono muted" style="font-size:11px">${esc(s.gender || '')} · ${esc(s.section || s.slug)}</div></div>
                </div>
                <button class="btn-danger btn-sm" data-del-sub="${esc(s.slug)}">Delete</button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('addCatBtn').onclick = () => {
      openModal('New Category', `
        <form id="catForm">
          <label class="field"><span>Category Name *</span><input type="text" id="cfName" required /></label>
          <label class="field"><span>Image URL</span><input type="text" id="cfImg" value="/images/brands/rolex-daytona.jpg" /></label>
          <button type="submit" class="btn-primary w-full">Create Category</button>
        </form>
      `);
      document.getElementById('catForm').onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api('/api/category', { method: 'POST', body: JSON.stringify({ name: document.getElementById('cfName').value.trim(), images: [{ url: document.getElementById('cfImg').value.trim() }] }) });
          closeModal(); toast('Category created'); await loadAllData(); renderTaxonomy(root);
        } catch (err) { toast(err.message, 'err'); }
      };
    };

    document.getElementById('addSubBtn').onclick = () => {
      openModal('New Subcategory', `
        <form id="subForm">
          <label class="field"><span>Subcategory Name *</span><input type="text" id="sfName" required /></label>
          <label class="field"><span>Parent Department *</span>
            <select id="sfParent">${state.cache.categories.map((c) => `<option value="${esc(c._id)}">${esc(c.name)}</option>`).join('')}</select>
          </label>
          <button type="submit" class="btn-primary w-full">Create Subcategory</button>
        </form>
      `);
      document.getElementById('subForm').onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api('/api/sub', { method: 'POST', body: JSON.stringify({ name: document.getElementById('sfName').value.trim(), parent: document.getElementById('sfParent').value }) });
          closeModal(); toast('Subcategory created'); await loadAllData(); renderTaxonomy(root);
        } catch (err) { toast(err.message, 'err'); }
      };
    };

    root.querySelectorAll('[data-del-cat]').forEach((b) => (b.onclick = async () => {
      if (!confirm(`Delete category ${b.dataset.delCat}?`)) return;
      try { await api(`/api/category/${encodeURIComponent(b.dataset.delCat)}`, { method: 'DELETE' }); toast('Category deleted'); await loadAllData(); renderTaxonomy(root); } catch (err) { toast(err.message, 'err'); }
    }));
    root.querySelectorAll('[data-del-sub]').forEach((b) => (b.onclick = async () => {
      if (!confirm(`Delete subcategory ${b.dataset.delSub}?`)) return;
      try { await api(`/api/sub/${encodeURIComponent(b.dataset.delSub)}`, { method: 'DELETE' }); toast('Subcategory deleted'); await loadAllData(); renderTaxonomy(root); } catch (err) { toast(err.message, 'err'); }
    }));
  }

  /* ==================== VIEW 6: CLIENT CRM & RBAC ==================== */
  function renderCustomers(root) {
    const q = state.filters.customerSearch.toLowerCase();
    const list = state.cache.customers.filter((u) => !q || (u.name || '').toLowerCase().includes(q) || (u.email || '').toLowerCase().includes(q));
    root.innerHTML = `
      <div class="toolbar">
        <input type="text" id="custSearch" placeholder="Search name or email..." value="${esc(state.filters.customerSearch)}" style="width:260px" />
        <button class="btn-outline btn-sm" id="exportCustBtn">Export Customers CSV</button>
      </div>
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>Client</th><th>Role</th><th>VIP Tier</th><th>Orders</th><th>Lifetime Spend</th><th>Vault</th><th>Status</th><th>Manage</th></tr>
            </thead>
            <tbody>
              ${list.map((u) => `
                <tr>
                  <td><strong>${esc(u.name)}</strong><div class="muted" style="font-size:11px">${esc(u.email)}</div></td>
                  <td><span class="badge ${u.role === 'admin' ? 'badge-gold' : 'badge-neutral'}">${esc(u.role)}</span></td>
                  <td>${esc(u.tier || 'Private Client')}</td>
                  <td class="mono">${u.orderCount || 0}</td>
                  <td class="mono" style="color:var(--accent-bright);font-weight:600">${esc(formatMoney(u.totalSpend || 0))}</td>
                  <td class="muted" style="font-size:11.5px">${u.savedAddressesCount || 0} addr · ${u.savedPaymentMethodsCount || 0} pay</td>
                  <td><span class="badge ${u.suspended ? 'badge-ruby' : 'badge-emerald'}">${u.suspended ? 'SUSPENDED' : 'ACTIVE'}</span></td>
                  <td><button class="btn-outline btn-sm" data-edit-cust="${esc(u._id)}">Access</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div id="rbacMatrixMount"></div>
    `;
    document.getElementById('custSearch').oninput = (e) => { state.filters.customerSearch = e.target.value; renderCustomers(root); };
    document.getElementById('exportCustBtn').onclick = () => downloadCsv('customers');
    root.querySelectorAll('[data-edit-cust]').forEach((b) => (b.onclick = () => openCustomerModal(state.cache.customers.find((u) => u._id === b.dataset.editCust))));
    const ent = getEnterprise();
    if (ent) ent.renderRbacMatrixCard(document.getElementById('rbacMatrixMount'));
  }

  function openCustomerModal(u) {
    if (!u) return;
    openModal(`Manage Access — ${u.name}`, `
      <form id="custAccessForm">
        <p class="muted">${esc(u.email)} · ${u.orderCount || 0} order(s) · ${esc(formatMoney(u.totalSpend || 0))} lifetime spend</p>
        <div class="form-grid-2">
          <label class="field"><span>RBAC Role</span>
            <select id="caRole">
              <option value="subscriber" ${u.role === 'subscriber' ? 'selected' : ''}>Subscriber (Storefront)</option>
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin (Atelier Director)</option>
            </select>
          </label>
          <label class="field"><span>VIP Tier</span>
            <select id="caTier">
              ${['Private Client', 'Noir Privé Member', 'Black Card Collector', 'Atelier Director'].map((t) => `<option ${u.tier === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </label>
        </div>
        <label style="display:flex;align-items:center;gap:8px;margin-bottom:18px;cursor:pointer">
          <input type="checkbox" id="caSuspended" ${u.suspended ? 'checked' : ''} />
          <span style="color:var(--ruby)">Suspend account access immediately</span>
        </label>
        <button type="submit" class="btn-primary w-full">Save Access Controls</button>
      </form>
    `);
    document.getElementById('custAccessForm').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api(`/api/admin/customers/${encodeURIComponent(u._id)}`, {
          method: 'PUT',
          body: JSON.stringify({
            role: document.getElementById('caRole').value,
            tier: document.getElementById('caTier').value,
            suspended: document.getElementById('caSuspended').checked,
          }),
        });
        closeModal(); toast('Access controls updated'); await loadAllData(); renderCustomers(document.getElementById('viewContainer'));
      } catch (err) { toast(err.message, 'err'); }
    };
  }

  /* ==================== VIEW 7: COUPONS & WAITLIST ==================== */
  function renderMarketing(root) {
    root.innerHTML = `
      <div class="grid-equal-2">
        <div class="card">
          <div class="card-head">
            <h3 class="card-title">Privilege Coupon Vault (${state.cache.coupons.length})</h3>
            <button class="btn-primary btn-sm" id="addCouponBtn">+ Create Coupon</button>
          </div>
          <div class="feed-list">
            ${state.cache.coupons.map((c) => {
              const expired = new Date(c.expiry) < new Date();
              return `
                <div class="feed-row">
                  <div>
                    <span class="mono" style="font-weight:700;color:var(--accent-bright)">${esc(c.name)}</span>
                    <span class="badge ${expired ? 'badge-ruby' : 'badge-emerald'}" style="margin-left:8px">${c.discount}% OFF</span>
                    <div class="muted" style="font-size:11px">Expires ${esc(fmtDate(c.expiry))}</div>
                  </div>
                  <button class="btn-danger btn-sm" data-del-cpn="${esc(c._id)}">Delete</button>
                </div>
              `;
            }).join('') || '<div class="muted">No active coupons.</div>'}
          </div>
        </div>
        <div class="card">
          <div class="card-head">
            <h3 class="card-title">Private Client Waitlist (${state.cache.subscribers.length})</h3>
            <button class="btn-outline btn-sm" id="exportSubsBtn">Export CSV</button>
          </div>
          <div class="feed-list">
            ${state.cache.subscribers.map((s) => `
              <div class="feed-row">
                <span class="mono">${esc(s.email)}</span>
                <span class="muted" style="font-size:11px">${esc(fmtDate(s.joinedAt))}</span>
              </div>
            `).join('') || '<div class="muted">No waitlist subscribers recorded yet.</div>'}
          </div>
        </div>
      </div>
    `;
    document.getElementById('exportSubsBtn').onclick = () => downloadCsv('subscribers');
    document.getElementById('addCouponBtn').onclick = () => {
      openModal('Create Privilege Coupon', `
        <form id="cpnForm">
          <label class="field"><span>Code (uppercase) *</span><input type="text" id="cpName" placeholder="DIWALI15" required /></label>
          <div class="form-grid-2">
            <label class="field"><span>Discount % *</span><input type="number" id="cpDisc" min="1" max="80" value="15" required /></label>
            <label class="field"><span>Expiry Date *</span><input type="date" id="cpExp" value="${new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10)}" required /></label>
          </div>
          <button type="submit" class="btn-primary w-full">Activate Coupon</button>
        </form>
      `);
      document.getElementById('cpnForm').onsubmit = async (e) => {
        e.preventDefault();
        try {
          await api('/api/coupon', { method: 'POST', body: JSON.stringify({ name: document.getElementById('cpName').value.trim().toUpperCase(), discount: Number(document.getElementById('cpDisc').value), expiry: new Date(document.getElementById('cpExp').value).toISOString() }) });
          closeModal(); toast('Coupon activated'); await loadAllData(); renderMarketing(root);
        } catch (err) { toast(err.message, 'err'); }
      };
    };
    root.querySelectorAll('[data-del-cpn]').forEach((b) => (b.onclick = async () => {
      try { await api(`/api/coupon/${encodeURIComponent(b.dataset.delCpn)}`, { method: 'DELETE' }); toast('Coupon deleted'); await loadAllData(); renderMarketing(root); } catch (err) { toast(err.message, 'err'); }
    }));
  }

  /* ==================== VIEW 8: MAIL DISPATCH LOG ==================== */
  function renderEmails(root) {
    root.innerHTML = `
      <div class="card">
        <div class="card-head">
          <div><h3 class="card-title">Automated Order Mail Dispatch (${state.cache.emails.length})</h3><div class="card-sub">Preview exact HTML receipts dispatched to customers (sandboxed viewer)</div></div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Recipient</th><th>Subject</th><th>Order #</th><th>Status</th><th>Sent At</th><th></th></tr></thead>
            <tbody>
              ${state.cache.emails.map((em, idx) => `
                <tr>
                  <td class="mono">${esc(em.to)}</td>
                  <td>${esc(em.subject)}</td>
                  <td class="mono muted">${esc(em.orderNumber || '—')}</td>
                  <td><span class="badge badge-emerald">${esc(em.status || 'DELIVERED')}</span></td>
                  <td class="mono muted" style="font-size:11.5px">${esc(fmtDate(em.sentAt))}</td>
                  <td><button class="btn-outline btn-sm" data-view-email="${idx}">Preview HTML</button></td>
                </tr>
              `).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:28px">No confirmation emails dispatched yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    root.querySelectorAll('[data-view-email]').forEach((b) => {
      b.onclick = () => {
        const em = state.cache.emails[Number(b.dataset.viewEmail)];
        if (!em) return;
        openModal(`Email Receipt — ${em.orderNumber || em.to}`, `
          <div class="muted" style="margin-bottom:10px">To: <span class="mono">${esc(em.to)}</span> · ${esc(em.subject)}</div>
          <iframe class="email-iframe" sandbox="" srcdoc="${esc(em.html || '<p>No HTML content stored.</p>')}"></iframe>
        `);
      };
    });
  }

  /* ==================== VIEW 9: SECURITY & AUDIT LOGS ==================== */
  function renderSecurity(root) {
    const sec = state.cache.security || {};
    const q = state.filters.auditSearch.toLowerCase();
    const logs = state.cache.auditLogs.filter((l) => {
      if (state.filters.auditSeverity !== 'ALL' && l.severity !== state.filters.auditSeverity) return false;
      if (!q) return true;
      return (l.action || '').toLowerCase().includes(q) || (l.actorEmail || '').toLowerCase().includes(q) || (l.details || '').toLowerCase().includes(q) || (l.target || '').toLowerCase().includes(q);
    });

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Node Runtime</div><div class="kpi-value" style="font-size:22px">${esc(sec.nodeVersion || '—')}</div><div class="kpi-bottom"><span>Memory RSS</span><strong class="mono">${sec.memoryMb || 0} MB</strong></div></div>
        <div class="kpi-card"><div class="kpi-label">API Uptime</div><div class="kpi-value" style="font-size:22px">${Math.floor((sec.uptimeSec || 0) / 60)}m ${(sec.uptimeSec || 0) % 60}s</div><div class="kpi-bottom"><span>Engine</span><strong class="mono">${esc((sec.engine || 'local').toUpperCase())}</strong></div></div>
        <div class="kpi-card"><div class="kpi-label">Active Lockouts</div><div class="kpi-value" style="font-size:22px">${(sec.activeLockouts || []).length}</div><div class="kpi-bottom"><span>Brute-Force Shield</span><span class="badge badge-emerald">ARMED</span></div></div>
        <div class="kpi-card"><div class="kpi-label">Audit Events</div><div class="kpi-value" style="font-size:22px">${state.cache.auditLogs.length}</div><div class="kpi-bottom"><span>Tamper-evident</span><span class="badge badge-sky">LOGGED</span></div></div>
      </div>

      <div class="grid-equal-2">
        <div class="card">
          <div class="card-head"><h3 class="card-title">Zero-Trust Security Controls</h3></div>
          <div class="feed-list">
            ${(sec.controls || []).map((c) => `
              <div class="feed-row">
                <div><strong>${esc(c.label)}</strong><div class="muted" style="font-size:11.5px">${esc(c.detail)}</div></div>
                ${statusBadge(c.status)}
              </div>
            `).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h3 class="card-title">RBAC Permission Matrix</h3></div>
          <table class="data-table">
            <thead><tr><th>Capability</th><th>Admin</th><th>Subscriber</th></tr></thead>
            <tbody>
              ${(sec.rbacMatrix || []).map((r) => `
                <tr>
                  <td>${esc(r.capability)}</td>
                  <td><span class="badge badge-emerald">${r.admin ? 'ALLOW' : 'DENY'}</span></td>
                  <td><span class="badge ${r.subscriber ? 'badge-sky' : 'badge-ruby'}">${r.subscriber ? 'ALLOW' : 'DENY'}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <div><h3 class="card-title">Immutable Operations &amp; Security Audit Stream</h3></div>
          <div class="toolbar-group">
            <div class="chip-row">
              ${['ALL', 'INFO', 'WARN', 'CRITICAL'].map((s) => `<button class="chip ${state.filters.auditSeverity === s ? 'active' : ''}" data-asev="${s}">${s}</button>`).join('')}
            </div>
            <input type="text" id="auditSearch" placeholder="Filter action, IP, actor..." value="${esc(state.filters.auditSearch)}" style="width:190px" />
            <button class="btn-outline btn-sm" id="exportAuditBtn">Export CSV</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Timestamp</th><th>Severity</th><th>Action</th><th>Actor</th><th>IP</th><th>Target</th><th>Details</th></tr></thead>
            <tbody>
              ${logs.map((l) => `
                <tr>
                  <td class="mono muted" style="font-size:11px">${esc(fmtDate(l.timestamp))}</td>
                  <td>${statusBadge(l.severity)}</td>
                  <td class="mono" style="font-size:11.5px;font-weight:600">${esc(l.action)}</td>
                  <td class="mono" style="font-size:11.5px">${esc(l.actorEmail)}</td>
                  <td class="mono muted" style="font-size:11px">${esc(l.ip)}</td>
                  <td class="mono muted" style="font-size:11px">${esc(l.target)}</td>
                  <td class="muted" style="font-size:11.5px">${esc(l.details)}</td>
                </tr>
              `).join('') || '<tr><td colspan="7" class="muted" style="text-align:center;padding:24px">No audit logs match filter.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;
    root.querySelectorAll('[data-asev]').forEach((b) => (b.onclick = () => { state.filters.auditSeverity = b.dataset.asev; renderSecurity(root); }));
    document.getElementById('auditSearch').oninput = (e) => { state.filters.auditSearch = e.target.value; renderSecurity(root); };
    document.getElementById('exportAuditBtn').onclick = () => downloadCsv('audit-logs');
  }

  /* ==================== VIEW 10: SETTINGS ==================== */
  function renderSettings(root) {
    root.innerHTML = `
      <div class="grid-equal-2">
        <div class="card">
          <div class="card-head"><h3 class="card-title">Console Accent Theme</h3></div>
          <div class="theme-swatches">
            <button class="theme-card ${state.theme === 'gold' ? 'active' : ''}" data-set-theme="gold"><span class="theme-dot" style="background:#d9bc8c"></span><div><strong>Obsidian Gold</strong></div><div class="muted" style="font-size:11px">Maison Default</div></button>
            <button class="theme-card ${state.theme === 'sapphire' ? 'active' : ''}" data-set-theme="sapphire"><span class="theme-dot" style="background:#60a5fa"></span><div><strong>Slate Sapphire</strong></div><div class="muted" style="font-size:11px">Bloomberg Dark</div></button>
            <button class="theme-card ${state.theme === 'emerald' ? 'active' : ''}" data-set-theme="emerald"><span class="theme-dot" style="background:#34d399"></span><div><strong>Emerald Command</strong></div><div class="muted" style="font-size:11px">Cyber SOC</div></button>
          </div>

          <div class="form-grid-3" style="margin-top:20px">
            <label class="field"><span>Glass Blur Intensity</span>
              <select id="stGlass">
                <option value="subtle" ${state.glass === 'subtle' ? 'selected' : ''}>Subtle Glass (14px)</option>
                <option value="frosted" ${state.glass === 'frosted' ? 'selected' : ''}>Frosted Glass (28px)</option>
                <option value="ultra" ${state.glass === 'ultra' ? 'selected' : ''}>Ultra Liquid (44px)</option>
              </select>
            </label>
            <label class="field"><span>Reporting Currency</span>
              <select id="stCurrency">
                ${Object.keys(CURRENCY_CONFIG).map((c) => `<option value="${c}" ${state.currency === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </label>
            <label class="field"><span>Auto-Lock Idle Timeout</span>
              <select id="stIdle">
                <option value="5" ${state.idleTimeoutMin === 5 ? 'selected' : ''}>5 minutes</option>
                <option value="15" ${state.idleTimeoutMin === 15 ? 'selected' : ''}>15 minutes</option>
                <option value="30" ${state.idleTimeoutMin === 30 ? 'selected' : ''}>30 minutes</option>
                <option value="0" ${state.idleTimeoutMin === 0 ? 'selected' : ''}>Never</option>
              </select>
            </label>
          </div>
        </div>

        <div class="card">
          <div class="card-head"><h3 class="card-title">Diagnostics &amp; Executive Exports</h3></div>
          <div class="feed-list">
            <div class="feed-row"><div><strong>Storefront Origin</strong><div class="mono muted">http://localhost:8000</div></div><a href="http://localhost:8000" target="_blank" rel="noopener" class="btn-outline btn-sm">Open &#8599;</a></div>
            <div class="feed-row"><div><strong>Admin Command Origin</strong><div class="mono muted">${esc(window.location.origin)}</div></div><span class="badge badge-emerald">ISOLATED</span></div>
            <div class="feed-row"><div><strong>Core API Health Probe</strong><div class="muted" id="healthResult">Not run yet</div></div><button class="btn-outline btn-sm" id="runHealthBtn">Ping /api/health</button></div>
          </div>
          <div class="chip-row" style="margin-top:16px">
            <button class="btn-outline btn-sm" data-exp="orders">Orders CSV</button>
            <button class="btn-outline btn-sm" data-exp="products">Products CSV</button>
            <button class="btn-outline btn-sm" data-exp="customers">Customers CSV</button>
            <button class="btn-outline btn-sm" data-exp="audit-logs">Audit Logs CSV</button>
            <button class="btn-outline btn-sm" data-exp="subscribers">Waitlist CSV</button>
          </div>
        </div>
      </div>
    `;
    root.querySelectorAll('[data-set-theme]').forEach((b) => (b.onclick = () => {
      state.theme = b.dataset.setTheme;
      localStorage.setItem('vsp_admin_theme', state.theme);
      document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('data-glass', state.glass);
      renderSettings(root);
      toast(`Theme switched to ${state.theme}`);
    }));
    document.getElementById('stGlass').onchange = (e) => {
      state.glass = e.target.value;
      localStorage.setItem('vsp_admin_glass', state.glass);
      document.documentElement.setAttribute('data-glass', state.glass);
      toast(`Glass mode → ${state.glass}`);
    };
    document.getElementById('stCurrency').onchange = (e) => {
      state.currency = e.target.value;
      localStorage.setItem('vsp_admin_currency', state.currency);
      document.getElementById('currencySelect').value = state.currency;
      toast(`Currency set to ${state.currency}`);
    };
    document.getElementById('stIdle').onchange = (e) => {
      state.idleTimeoutMin = Number(e.target.value);
      localStorage.setItem('vsp_admin_idle_min', String(state.idleTimeoutMin));
      toast(state.idleTimeoutMin ? `Idle lock set to ${state.idleTimeoutMin} min` : 'Idle lock disabled');
    };
    document.getElementById('runHealthBtn').onclick = async () => {
      const t0 = performance.now();
      try {
        const res = await fetch('/api/health');
        const json = await res.json();
        document.getElementById('healthResult').textContent = `OK (${Math.round(performance.now() - t0)}ms) · engine=${json.engine}`;
      } catch (err) {
        document.getElementById('healthResult').textContent = `FAIL: ${err.message}`;
      }
    };
    root.querySelectorAll('[data-exp]').forEach((b) => (b.onclick = () => downloadCsv(b.dataset.exp)));
  }

  /* ==================== CTRL+K COMMAND PALETTE ==================== */
  function openCmdPalette() {
    document.getElementById('cmdBackdrop').classList.remove('hidden');
    document.getElementById('cmdPalette').classList.remove('hidden');
    const input = document.getElementById('cmdInput');
    input.value = '';
    renderCmdResults('');
    input.focus();
  }
  function closeCmdPalette() {
    document.getElementById('cmdBackdrop').classList.add('hidden');
    document.getElementById('cmdPalette').classList.add('hidden');
  }
  function renderCmdResults(query) {
    const q = query.toLowerCase();
    const items = Object.entries(VIEW_META).map(([k, v]) => ({ label: `Go to ${v.title}`, tag: 'MODULE', run: () => navigate(k) }));
    items.push({ label: 'Open AI Co-Pilot Drawer (Ctrl+J)', tag: 'AI', run: () => getEnterprise().openCopilotDrawer() });
    items.push({ label: 'Run Smart OMS Auto-Route Engine', tag: 'OMS', run: async () => { const r = await api('/api/admin/enterprise/oms/auto-route', { method: 'POST' }); toast(`Auto-routed ${r.routedCount} orders`); navigate('oms'); } });
    items.push({ label: 'Execute Workflow Automation Engine', tag: 'AUTO', run: async () => { await api('/api/admin/enterprise/workflows/run', { method: 'POST' }); toast('Workflow rules evaluated'); navigate('workflows'); } });
    items.push({ label: 'Run Automated Gateway Reconciliation', tag: 'FINANCE', run: async () => { await api('/api/admin/enterprise/reconciliation/run', { method: 'POST' }); toast('Reconciliation finished'); navigate('reconciliation'); } });
    items.push({ label: 'Capture Rollback Safety Snapshot', tag: 'SANDBOX', run: async () => { const s = await api('/api/admin/enterprise/snapshots', { method: 'POST', body: JSON.stringify({ label: 'Cmd+K Quick Snapshot' }) }); toast(`Snapshot ${s.id} saved`); navigate('snapshots'); } });
    items.push({ label: 'Create New Luxury Product', tag: 'ACTION', run: () => openProductModal(null) });
    items.push({ label: 'Export Orders CSV', tag: 'EXPORT', run: () => downloadCsv('orders') });
    items.push({ label: 'Lock & Sign Out', tag: 'SECURITY', run: () => doLogout() });
    state.cache.orders.slice(0, 6).forEach((o) => items.push({ label: `Order ${o.orderNumber} — ${o.shippingAddress?.name || ''}`, tag: o.orderStatus, run: () => openOrderDrawer(o._id) }));
    state.cache.products.slice(0, 10).forEach((p) => items.push({ label: `Edit ${p.title}`, tag: p.brand || 'PRODUCT', run: () => openProductModal(p) }));
    const filtered = items.filter((i) => !q || i.label.toLowerCase().includes(q) || i.tag.toLowerCase().includes(q)).slice(0, 12);
    const box = document.getElementById('cmdResults');
    box.innerHTML = filtered.map((it, idx) => `<div class="cmd-item" data-cmd-idx="${idx}"><span>${esc(it.label)}</span><span class="badge badge-neutral">${esc(it.tag)}</span></div>`).join('');
    box.querySelectorAll('[data-cmd-idx]').forEach((el) => (el.onclick = () => { closeCmdPalette(); filtered[Number(el.dataset.cmdIdx)].run(); }));
  }

  async function doLogout() {
    try { await api('/api/admin/auth/logout', { method: 'POST' }); } catch (_) {}
    lockSession('You have been securely signed out.');
  }

  /* ==================== BOOTSTRAP EVENTS ==================== */
  document.getElementById('togglePwBtn').onclick = () => {
    const inp = document.getElementById('loginPassword');
    const isPw = inp.type === 'password';
    inp.type = isPw ? 'text' : 'password';
    document.getElementById('togglePwBtn').textContent = isPw ? 'Hide' : 'Show';
  };

  document.getElementById('loginStep1').onsubmit = async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('loginError');
    const btn = document.getElementById('loginSubmitBtn');
    errEl.classList.add('hidden');
    btn.disabled = true;
    try {
      const res = await api('/api/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: document.getElementById('loginEmail').value.trim(),
          password: document.getElementById('loginPassword').value,
        }),
      });
      state.challengeToken = res.challengeToken;
      document.getElementById('mfaPromptText').textContent = `Identity verified for ${res.name} (${res.email}). Enter your 6-digit Executive Security PIN.`;
      document.getElementById('loginStep1').classList.add('hidden');
      document.getElementById('loginStep2').classList.remove('hidden');
      document.querySelectorAll('.pin-box').forEach((b) => (b.value = ''));
      document.querySelector('.pin-box').focus();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
    }
  };

  // PIN auto-advance & backspace handling
  const pinBoxes = Array.from(document.querySelectorAll('.pin-box'));
  pinBoxes.forEach((box, i) => {
    box.addEventListener('input', (e) => {
      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 1);
      if (e.target.value && i < pinBoxes.length - 1) pinBoxes[i + 1].focus();
    });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !box.value && i > 0) pinBoxes[i - 1].focus();
    });
    box.addEventListener('paste', (e) => {
      const digits = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6);
      if (!digits) return;
      e.preventDefault();
      digits.split('').forEach((d, idx) => { if (pinBoxes[idx]) pinBoxes[idx].value = d; });
      pinBoxes[Math.min(digits.length, 5)].focus();
    });
  });

  document.getElementById('mfaBackBtn').onclick = () => showAuthGate();

  document.getElementById('loginStep2').onsubmit = async (e) => {
    e.preventDefault();
    const pin = pinBoxes.map((b) => b.value).join('');
    const errEl = document.getElementById('mfaError');
    errEl.classList.add('hidden');
    if (pin.length !== 6) {
      errEl.textContent = 'Enter all 6 digits of your Executive Security PIN.';
      errEl.classList.remove('hidden');
      return;
    }
    try {
      const res = await api('/api/admin/auth/mfa', {
        method: 'POST',
        body: JSON.stringify({ challengeToken: state.challengeToken, pin }),
      });
      state.token = res.token;
      state.user = res.user;
      state.sessionExp = Math.floor(Date.now() / 1000) + (res.expiresInSec || 28800);
      sessionStorage.setItem('vsp_admin_token', res.token);
      sessionStorage.setItem('vsp_admin_exp', String(state.sessionExp));
      toast(`Welcome back, ${res.user.name}`);
      enterPortal();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove('hidden');
    }
  };

  document.querySelectorAll('#sidebarNav .nav-item').forEach((btn) => (btn.onclick = () => navigate(btn.dataset.view)));
  document.getElementById('logoutBtn').onclick = (e) => { e.stopPropagation(); doLogout(); };
  const opCard = document.getElementById('operatorCardBtn');
  if (opCard) opCard.onclick = () => navigate('profile');
  document.getElementById('refreshBtn').onclick = async () => { await loadAllData(); navigate(state.activeView); toast('Live telemetry refreshed'); };
  document.getElementById('currencySelect').onchange = (e) => { state.currency = e.target.value; localStorage.setItem('vsp_admin_currency', state.currency); navigate(state.activeView); };
  const regionSel = document.getElementById('regionSelect');
  regionSel.value = state.region;
  regionSel.onchange = (e) => {
    state.region = e.target.value;
    localStorage.setItem('vsp_admin_region', state.region);
    const mapCur = { IN: 'INR', EU: 'EUR', UK: 'GBP', AE: 'AED', US: 'USD' };
    if (mapCur[state.region]) {
      state.currency = mapCur[state.region];
      localStorage.setItem('vsp_admin_currency', state.currency);
      document.getElementById('currencySelect').value = state.currency;
    }
    toast(`Region context → ${state.region}`);
    navigate(state.activeView);
  };
  document.getElementById('copilotFabBtn').onclick = () => getEnterprise().openCopilotDrawer();
  document.getElementById('drawerCloseBtn').onclick = closeDrawer;
  document.getElementById('drawerBackdrop').onclick = closeDrawer;
  document.getElementById('modalCloseBtn').onclick = closeModal;
  document.getElementById('modalBackdrop').onclick = closeModal;
  document.getElementById('openCmdBtn').onclick = openCmdPalette;
  document.getElementById('cmdBackdrop').onclick = closeCmdPalette;
  document.getElementById('cmdInput').oninput = (e) => renderCmdResults(e.target.value);
  document.getElementById('mobileMenuBtn').onclick = () => document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarCloseBtn').onclick = () => document.getElementById('sidebar').classList.remove('open');

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && state.token) {
      e.preventDefault();
      openCmdPalette();
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'j' && state.token) {
      e.preventDefault();
      getEnterprise().openCopilotDrawer();
    }
    if (e.key === 'Escape') { closeCmdPalette(); closeModal(); closeDrawer(); }
  });

  ['mousemove', 'keydown', 'click'].forEach((evt) => document.addEventListener(evt, () => { state.lastActivity = Date.now(); }, { passive: true }));

  // Live session countdown & idle auto-lock monitor
  setInterval(() => {
    if (!state.token) return;
    const remSec = Math.max(0, state.sessionExp - Math.floor(Date.now() / 1000));
    if (remSec <= 0) { lockSession('Executive session expired. Please sign in again.'); return; }
    const hh = Math.floor(remSec / 3600);
    const mm = Math.floor((remSec % 3600) / 60);
    const ss = remSec % 60;
    document.getElementById('sessionTimer').textContent = hh > 0 ? `${hh}h ${String(mm).padStart(2, '0')}m` : `${mm}:${String(ss).padStart(2, '0')}`;
    if (state.idleTimeoutMin > 0 && Date.now() - state.lastActivity > state.idleTimeoutMin * 60 * 1000) {
      lockSession(`Auto-locked after ${state.idleTimeoutMin} minutes of inactivity.`);
    }
  }, 1000);

  initSession();
})();
