/* ── ShopSync Dashboard Application ───────────────────────────────────── */

const API = '';  // same origin
let ordersChart = null;
let currentFilter = '';
let currentOffset = 0;
const PAGE_SIZE = 20;
let totalOrders = 0;

/* ── Sample Data ──────────────────────────────────────────────────────── */
const PRODUCTS = [
  { title: 'Wireless Noise-Cancelling Headphones', price: 89.99 },
  { title: 'Mechanical Keyboard — TKL RGB', price: 129.00 },
  { title: 'USB-C Docking Station 12-in-1', price: 74.95 },
  { title: 'Ergonomic Mesh Office Chair', price: 249.00 },
  { title: '27" 4K IPS Monitor', price: 399.00 },
  { title: 'Portable SSD 1TB', price: 109.99 },
  { title: 'Smart LED Desk Lamp', price: 45.99 },
  { title: 'Webcam HD 1080p', price: 59.99 },
  { title: 'Electric Standing Desk Converter', price: 189.00 },
  { title: 'Wireless Charging Pad (3-in-1)', price: 39.99 },
  { title: 'Bluetooth Speaker Pro', price: 79.00 },
  { title: 'Cable Management Kit', price: 24.99 },
];

const FIRST_NAMES = ['Emma','Liam','Olivia','Noah','Ava','Ethan','Sophia','Mason','Isabella','William'];
const LAST_NAMES  = ['Chen','Patel','Smith','Garcia','Kim','Johnson','Williams','Brown','Davis','Miller'];
const CITIES      = ['New York','Los Angeles','Chicago','Houston','Phoenix','Austin','Seattle','Denver'];
const STATES      = ['NY','CA','IL','TX','AZ','TX','WA','CO'];

function randInt(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }
function randItem(arr)  { return arr[randInt(0, arr.length - 1)]; }
function randFloat(a, b, dec = 2) { return parseFloat((Math.random() * (b - a) + a).toFixed(dec)); }

function generateOrder(overrides = {}) {
  const fn = randItem(FIRST_NAMES);
  const ln = randItem(LAST_NAMES);
  const email = `${fn.toLowerCase()}.${ln.toLowerCase()}${randInt(1, 99)}@example.com`;
  const cityIdx = randInt(0, CITIES.length - 1);

  const numItems = randInt(1, 3);
  const products = [...PRODUCTS].sort(() => Math.random() - 0.5).slice(0, numItems);
  const items = products.map(p => ({
    product_id: randInt(10000, 99999),
    title: p.title,
    quantity: randInt(1, 3),
    price: p.price,
    sku: `SKU-${randInt(1000, 9999)}`
  }));

  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const total = parseFloat((subtotal * 1.08).toFixed(2)); // add 8% tax

  return {
    order_id: `ORD-${Date.now()}-${randInt(1000, 9999)}`,
    customer_name: `${fn} ${ln}`,
    customer_email: email,
    items,
    total_price: total,
    created_at: new Date().toISOString(),
    billing_address: {
      first_name: fn,
      last_name: ln,
      address1: `${randInt(100, 9999)} ${randItem(['Oak','Maple','Cedar','Elm','Pine'])} ${randItem(['St','Ave','Blvd','Dr'])}`,
      city: CITIES[cityIdx],
      province: STATES[cityIdx],
      zip: String(randInt(10000, 99999)),
      country: 'US'
    },
    ...overrides
  };
}

/* ── Fetch helpers ─────────────────────────────────────────────────────── */
async function fetchStats() {
  const r = await fetch(`${API}/api/stats`);
  return r.json();
}
async function fetchOrders(status = '', offset = 0) {
  const params = new URLSearchParams({ limit: PAGE_SIZE, offset });
  if (status) params.set('status', status);
  const r = await fetch(`${API}/api/orders?${params}`);
  return r.json();
}
async function postWebhook(payload) {
  const r = await fetch(`${API}/webhook/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Shop-Domain': 'demo-shop.myshopify.com' },
    body: JSON.stringify(payload)
  });
  const data = await r.json();
  return { status: r.status, data };
}

/* ── Render helpers ────────────────────────────────────────────────────── */
function fmt(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}
function fmtFull(n) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n);
}
function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}
function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}
function statusBadge(status) {
  return `<span class="status-badge ${status}">${status}</span>`;
}

function renderStats(stats) {
  const s = stats.stats;
  setVal('stat-total-orders', s.total_orders.toLocaleString());
  setVal('stat-revenue', fmt(s.total_revenue));
  setVal('stat-processing', (s.by_status.processing || 0).toLocaleString());
  setVal('stat-completed', (s.by_status.completed || 0).toLocaleString());
}

function setVal(id, v) {
  const el = document.getElementById(id);
  if (el) el.textContent = v;
}

function renderChart(stats) {
  const daily = stats.stats.daily_stats;
  const labels = daily.map(d => d.day);
  const counts = daily.map(d => d.count);

  if (ordersChart) {
    ordersChart.data.labels = labels;
    ordersChart.data.datasets[0].data = counts;
    ordersChart.update('active');
    return;
  }

  const ctx = document.getElementById('orders-chart').getContext('2d');
  ordersChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Orders',
        data: counts,
        borderColor: '#4f8ef7',
        backgroundColor: 'rgba(79,142,247,0.08)',
        borderWidth: 2,
        pointBackgroundColor: '#4f8ef7',
        pointRadius: 4,
        pointHoverRadius: 6,
        tension: 0.4,
        fill: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1a1d27',
          borderColor: '#2a2d3e',
          borderWidth: 1,
          titleColor: '#e2e8f0',
          bodyColor: '#7c85a2',
          padding: 12,
          callbacks: {
            title: items => items[0].label,
            label: item => ` ${item.raw} order${item.raw !== 1 ? 's' : ''}`
          }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(42,45,62,0.6)' },
          ticks: { color: '#7c85a2', font: { size: 11 } }
        },
        y: {
          grid: { color: 'rgba(42,45,62,0.6)' },
          ticks: { color: '#7c85a2', font: { size: 11 }, stepSize: 1 },
          beginAtZero: true
        }
      }
    }
  });
}

function renderOrders(data, isNew = false) {
  const tbody = document.getElementById('orders-tbody');
  if (!data.orders || data.orders.length === 0) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6"><span class="empty-icon">📭</span>No orders found</td></tr>`;
    return;
  }

  tbody.innerHTML = data.orders.map((o, idx) => {
    const isNewRow = isNew && idx === 0;
    const itemSummary = o.items.length === 1
      ? o.items[0].title
      : `${o.items[0].title} +${o.items.length - 1} more`;
    return `
      <tr class="${isNewRow ? 'row-new' : ''}">
        <td><span class="order-id">${o.order_id}</span></td>
        <td>
          <div class="customer-email">${o.customer_email}</div>
          ${o.customer_name ? `<div class="customer-name">${o.customer_name}</div>` : ''}
        </td>
        <td><span class="items-count" title="${o.items.map(i => i.title + ' x' + i.quantity).join('\n')}">${itemSummary}</span></td>
        <td><span class="price">${fmtFull(o.total_price)}</span></td>
        <td>${fmtDate(o.created_at)} <span style="color:var(--text-muted);font-size:0.75rem">${fmtTime(o.created_at)}</span></td>
        <td>${statusBadge(o.status)}</td>
      </tr>
    `;
  }).join('');
}

function renderPagination(total) {
  const pages = Math.ceil(total / PAGE_SIZE);
  const current = Math.floor(currentOffset / PAGE_SIZE);
  const pg = document.getElementById('pagination');
  if (pages <= 1) { pg.innerHTML = ''; return; }

  let html = '';
  for (let i = 0; i < pages; i++) {
    html += `<button class="btn btn-secondary${i === current ? ' active' : ''}" data-page="${i}">${i + 1}</button>`;
  }
  pg.innerHTML = html;
  pg.querySelectorAll('[data-page]').forEach(btn => {
    btn.addEventListener('click', () => {
      currentOffset = parseInt(btn.dataset.page) * PAGE_SIZE;
      loadOrders();
    });
  });
}

/* ── Webhook Log ───────────────────────────────────────────────────────── */
function logEntry(type, msg) {
  const log = document.getElementById('webhook-log');
  const placeholder = log.querySelector('.log-placeholder');
  if (placeholder) placeholder.remove();

  const now = new Date();
  const time = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;

  const entry = document.createElement('div');
  entry.className = 'log-entry';
  entry.innerHTML = `
    <span class="log-time">${time}</span>
    <span class="log-tag ${type}">${type.toUpperCase()}</span>
    <span class="log-msg">${msg}</span>
  `;
  log.prepend(entry);
  while (log.children.length > 50) log.removeChild(log.lastChild);
}

/* ── Toast ─────────────────────────────────────────────────────────────── */
function toast(type, title, body = '') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `
    <span class="toast-icon">${icons[type] || '•'}</span>
    <div class="toast-msg">
      <div class="toast-title">${title}</div>
      ${body ? `<div class="toast-body">${body}</div>` : ''}
    </div>`;
  container.appendChild(el);
  setTimeout(() => {
    el.classList.add('hiding');
    el.addEventListener('animationend', () => el.remove());
  }, 3500);
}

/* ── Loaders ───────────────────────────────────────────────────────────── */
async function loadStats() {
  try {
    const data = await fetchStats();
    renderStats(data);
    renderChart(data);
    document.getElementById('status-dot').className = 'status-dot online';
    document.getElementById('status-text').textContent = 'Live';
    document.getElementById('last-updated').textContent = `Updated ${fmtTime(new Date().toISOString())}`;
  } catch (e) {
    document.getElementById('status-dot').className = 'status-dot error';
    document.getElementById('status-text').textContent = 'Offline';
  }
}

async function loadOrders(isNew = false) {
  try {
    const data = await fetchOrders(currentFilter, currentOffset);
    totalOrders = data.count;
    renderOrders(data, isNew);
    renderPagination(data.count);
  } catch (e) {
    console.error('Failed to load orders', e);
  }
}

async function refresh(isNew = false) {
  await Promise.all([loadStats(), loadOrders(isNew)]);
}

/* ── Webhook Senders ───────────────────────────────────────────────────── */
async function sendSingle() {
  const order = generateOrder();
  logEntry('info', `Sending order ${order.order_id} to /webhook/orders`);
  try {
    const { status, data } = await postWebhook(order);
    if (status === 200) {
      logEntry('success', `Order ${data.order_id} accepted — status: ${data.status}`);
      toast('success', 'Order Accepted', `${order.order_id} is processing`);
      setTimeout(() => refresh(true), 500);
    } else {
      logEntry('error', `HTTP ${status}: ${data.error} — ${(data.details || []).join(', ')}`);
      toast('error', `HTTP ${status}`, data.error);
    }
  } catch (e) {
    logEntry('error', `Network error: ${e.message}`);
    toast('error', 'Network Error', e.message);
  }
}

async function sendBatch() {
  const btns = document.querySelectorAll('.webhook-controls .btn');
  btns.forEach(b => b.disabled = true);

  const orders = Array.from({ length: 10 }, () => generateOrder());
  logEntry('info', `Sending batch of 10 orders…`);

  let ok = 0, fail = 0;
  for (const order of orders) {
    try {
      const { status, data } = await postWebhook(order);
      if (status === 200) {
        ok++;
        logEntry('success', `✓ ${order.order_id} (${fmtFull(order.total_price)})`);
      } else {
        fail++;
        logEntry('error', `✗ ${order.order_id}: ${data.error}`);
      }
    } catch (e) {
      fail++;
      logEntry('error', `✗ ${order.order_id}: ${e.message}`);
    }
    await new Promise(r => setTimeout(r, 80)); // small delay between requests
  }

  logEntry('info', `Batch complete — ${ok} accepted, ${fail} failed`);
  toast('info', 'Batch Complete', `${ok} orders accepted, ${fail} failed`);
  btns.forEach(b => b.disabled = false);
  setTimeout(() => refresh(true), 600);
}

async function sendInvalid() {
  const cases = [
    { label: 'Missing order_id', payload: { customer_email: 'test@test.com', items: [], total_price: 0, created_at: new Date().toISOString() } },
    { label: 'Invalid email', payload: { order_id: 'BAD-1', customer_email: 'not-an-email', items: [{ title: 'X', quantity: 1, price: 1 }], total_price: 1, created_at: new Date().toISOString() } },
    { label: 'Empty items array', payload: { order_id: 'BAD-2', customer_email: 'test@test.com', items: [], total_price: 0, created_at: new Date().toISOString() } },
    { label: 'Negative price', payload: { order_id: 'BAD-3', customer_email: 'test@test.com', items: [{ title: 'X', quantity: 1, price: 1 }], total_price: -5, created_at: new Date().toISOString() } },
  ];

  for (const c of cases) {
    logEntry('warn', `Testing invalid case: "${c.label}"`);
    try {
      const { status, data } = await postWebhook(c.payload);
      if (status === 400) {
        logEntry('success', `Correctly rejected (400): ${(data.details || [data.error]).join(', ')}`);
      } else {
        logEntry('error', `Unexpected ${status} — should have been 400`);
      }
    } catch (e) {
      logEntry('error', `Network error: ${e.message}`);
    }
    await new Promise(r => setTimeout(r, 120));
  }
  toast('info', 'Validation Tests Done', '4 invalid payloads tested');
}

/* ── Event Listeners ───────────────────────────────────────────────────── */
document.getElementById('btn-send-single').addEventListener('click', sendSingle);
document.getElementById('btn-send-batch').addEventListener('click', sendBatch);
document.getElementById('btn-send-invalid').addEventListener('click', sendInvalid);
document.getElementById('btn-refresh').addEventListener('click', () => refresh());

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.status;
    currentOffset = 0;
    loadOrders();
  });
});

/* ── Init & Auto-refresh ───────────────────────────────────────────────── */
refresh();
setInterval(() => refresh(), 30000);
