#!/usr/bin/env node
/**
 * test-webhook.js — Shopify Order Webhook Test Script
 *
 * Sends sample orders to the webhook endpoint and demonstrates
 * both happy-path and error scenarios.
 *
 * Usage:
 *   node test-webhook.js              # runs all tests
 *   node test-webhook.js --batch      # send 10 orders quickly
 *   node test-webhook.js --single     # send one order
 *   node test-webhook.js --errors     # test error handling only
 */

const http = require('http');

const HOST = process.env.HOST || 'localhost';
const PORT = process.env.PORT || 3000;
const BASE = `http://${HOST}:${PORT}`;

/* ── Helpers ──────────────────────────────────────────────────────────── */
function post(path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);
    const opts = {
      hostname: HOST,
      port: PORT,
      path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        'X-Shopify-Shop-Domain': 'demo-store.myshopify.com',
        'X-Shopify-Hmac-Sha256': 'mock-hmac-signature',
        ...headers
      }
    };

    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(data) }); }
        catch (e) { resolve({ status: res.statusCode, data }); }
      });
    });

    req.on('error', reject);
    req.write(payload);
    req.end();
  });
}

function get(path) {
  return new Promise((resolve, reject) => {
    http.get(`${BASE}${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(data) }); }
        catch (e) { resolve({ status: res.statusCode, data }); }
      });
    }).on('error', reject);
  });
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const green  = s => `\x1b[32m${s}\x1b[0m`;
const red    = s => `\x1b[31m${s}\x1b[0m`;
const yellow = s => `\x1b[33m${s}\x1b[0m`;
const cyan   = s => `\x1b[36m${s}\x1b[0m`;
const bold   = s => `\x1b[1m${s}\x1b[0m`;
const dim    = s => `\x1b[2m${s}\x1b[0m`;

function pass(label) { console.log(`  ${green('✓')} ${label}`); }
function fail(label, detail) { console.log(`  ${red('✗')} ${label}${detail ? dim(' — ' + detail) : ''}`); }
function info(label) { console.log(`  ${cyan('ℹ')} ${label}`); }
function section(title) { console.log(`\n${bold(title)}`); console.log('─'.repeat(55)); }

/* ── Sample Orders ────────────────────────────────────────────────────── */
const SAMPLE_ORDERS = [
  {
    order_id: 'ORD-2024-001',
    customer_name: 'Emma Chen',
    customer_email: 'emma.chen@example.com',
    items: [
      { product_id: 11001, title: 'Wireless Noise-Cancelling Headphones', quantity: 1, price: 89.99, sku: 'SKU-7421' },
      { product_id: 11002, title: 'USB-C Charging Cable (2-pack)', quantity: 2, price: 12.99, sku: 'SKU-2310' }
    ],
    total_price: 124.29,
    created_at: new Date().toISOString(),
    billing_address: { first_name: 'Emma', last_name: 'Chen', address1: '123 Oak St', city: 'New York', province: 'NY', zip: '10001', country: 'US' }
  },
  {
    order_id: 'ORD-2024-002',
    customer_name: 'Liam Patel',
    customer_email: 'liam.patel@example.com',
    items: [
      { product_id: 12001, title: 'Mechanical Keyboard — TKL RGB', quantity: 1, price: 129.00, sku: 'SKU-5500' }
    ],
    total_price: 139.32,
    created_at: new Date(Date.now() - 3600000).toISOString(),
    billing_address: { first_name: 'Liam', last_name: 'Patel', address1: '456 Maple Ave', city: 'Chicago', province: 'IL', zip: '60601', country: 'US' }
  },
  {
    order_id: 'ORD-2024-003',
    customer_name: 'Sophia Kim',
    customer_email: 'sophia.kim@example.com',
    items: [
      { product_id: 13001, title: '27" 4K IPS Monitor', quantity: 1, price: 399.00, sku: 'SKU-9010' },
      { product_id: 13002, title: 'Monitor Stand Adjustable', quantity: 1, price: 45.99, sku: 'SKU-9011' }
    ],
    total_price: 478.07,
    created_at: new Date(Date.now() - 7200000).toISOString(),
    billing_address: { first_name: 'Sophia', last_name: 'Kim', address1: '789 Pine Dr', city: 'Los Angeles', province: 'CA', zip: '90001', country: 'US' }
  },
  {
    order_id: 'ORD-2024-004',
    customer_name: 'Noah Garcia',
    customer_email: 'noah.garcia@example.com',
    items: [
      { product_id: 14001, title: 'Portable SSD 1TB', quantity: 2, price: 109.99, sku: 'SKU-3301' }
    ],
    total_price: 237.58,
    created_at: new Date(Date.now() - 86400000).toISOString(),
    billing_address: { first_name: 'Noah', last_name: 'Garcia', address1: '321 Elm Blvd', city: 'Houston', province: 'TX', zip: '77001', country: 'US' }
  },
  {
    order_id: 'ORD-2024-005',
    customer_name: 'Ava Johnson',
    customer_email: 'ava.johnson@example.com',
    items: [
      { product_id: 15001, title: 'Ergonomic Mesh Office Chair', quantity: 1, price: 249.00, sku: 'SKU-8801' }
    ],
    total_price: 268.92,
    created_at: new Date(Date.now() - 172800000).toISOString(),
    billing_address: { first_name: 'Ava', last_name: 'Johnson', address1: '654 Cedar Way', city: 'Phoenix', province: 'AZ', zip: '85001', country: 'US' }
  },
  {
    order_id: 'ORD-2024-006',
    customer_name: 'Ethan Williams',
    customer_email: 'ethan.williams@example.com',
    items: [
      { product_id: 16001, title: 'Smart LED Desk Lamp', quantity: 1, price: 45.99, sku: 'SKU-4401' },
      { product_id: 16002, title: 'Wireless Charging Pad (3-in-1)', quantity: 1, price: 39.99, sku: 'SKU-4402' },
      { product_id: 16003, title: 'Cable Management Kit', quantity: 2, price: 24.99, sku: 'SKU-4403' }
    ],
    total_price: 147.54,
    created_at: new Date(Date.now() - 259200000).toISOString(),
    billing_address: { first_name: 'Ethan', last_name: 'Williams', address1: '987 Birch Lane', city: 'Austin', province: 'TX', zip: '78701', country: 'US' }
  },
  {
    order_id: 'ORD-2024-007',
    customer_name: 'Isabella Brown',
    customer_email: 'isabella.brown@example.com',
    items: [
      { product_id: 17001, title: 'Webcam HD 1080p', quantity: 1, price: 59.99, sku: 'SKU-6601' }
    ],
    total_price: 64.79,
    created_at: new Date(Date.now() - 345600000).toISOString(),
    billing_address: { first_name: 'Isabella', last_name: 'Brown', address1: '111 Walnut Ct', city: 'Seattle', province: 'WA', zip: '98101', country: 'US' }
  },
  {
    order_id: 'ORD-2024-008',
    customer_name: 'Mason Davis',
    customer_email: 'mason.davis@example.com',
    items: [
      { product_id: 18001, title: 'USB-C Docking Station 12-in-1', quantity: 1, price: 74.95, sku: 'SKU-2201' },
      { product_id: 18002, title: 'HDMI Cable 4K (6ft)', quantity: 3, price: 14.99, sku: 'SKU-2202' }
    ],
    total_price: 124.86,
    created_at: new Date(Date.now() - 432000000).toISOString(),
    billing_address: { first_name: 'Mason', last_name: 'Davis', address1: '222 Spruce St', city: 'Denver', province: 'CO', zip: '80201', country: 'US' }
  },
  {
    order_id: 'ORD-2024-009',
    customer_name: 'Olivia Miller',
    customer_email: 'olivia.miller@example.com',
    items: [
      { product_id: 19001, title: 'Bluetooth Speaker Pro', quantity: 1, price: 79.00, sku: 'SKU-7701' },
      { product_id: 19002, title: 'Speaker Mount Wall Bracket', quantity: 2, price: 18.99, sku: 'SKU-7702' }
    ],
    total_price: 124.90,
    created_at: new Date(Date.now() - 518400000).toISOString(),
    billing_address: { first_name: 'Olivia', last_name: 'Miller', address1: '333 Ash Blvd', city: 'Portland', province: 'OR', zip: '97201', country: 'US' }
  },
  {
    order_id: 'ORD-2024-010',
    customer_name: 'William Wilson',
    customer_email: 'william.wilson@example.com',
    items: [
      { product_id: 20001, title: 'Electric Standing Desk Converter', quantity: 1, price: 189.00, sku: 'SKU-5500' },
      { product_id: 20002, title: 'Anti-Fatigue Standing Mat', quantity: 1, price: 49.99, sku: 'SKU-5501' }
    ],
    total_price: 258.23,
    created_at: new Date(Date.now() - 604800000).toISOString(),
    billing_address: { first_name: 'William', last_name: 'Wilson', address1: '444 Poplar Ave', city: 'Boston', province: 'MA', zip: '02101', country: 'US' }
  }
];

/* ── Error Cases ──────────────────────────────────────────────────────── */
const ERROR_CASES = [
  {
    label: 'Missing order_id',
    payload: {
      customer_email: 'test@test.com',
      items: [{ title: 'X', quantity: 1, price: 1 }],
      total_price: 1,
      created_at: new Date().toISOString()
    },
    expectedStatus: 400
  },
  {
    label: 'Missing customer_email',
    payload: {
      order_id: 'ERR-001',
      items: [{ title: 'X', quantity: 1, price: 1 }],
      total_price: 1,
      created_at: new Date().toISOString()
    },
    expectedStatus: 400
  },
  {
    label: 'Invalid email format',
    payload: {
      order_id: 'ERR-002',
      customer_email: 'not-an-email',
      items: [{ title: 'X', quantity: 1, price: 1 }],
      total_price: 1,
      created_at: new Date().toISOString()
    },
    expectedStatus: 400
  },
  {
    label: 'Empty items array',
    payload: {
      order_id: 'ERR-003',
      customer_email: 'test@test.com',
      items: [],
      total_price: 0,
      created_at: new Date().toISOString()
    },
    expectedStatus: 400
  },
  {
    label: 'Negative total_price',
    payload: {
      order_id: 'ERR-004',
      customer_email: 'test@test.com',
      items: [{ title: 'X', quantity: 1, price: 1 }],
      total_price: -99.99,
      created_at: new Date().toISOString()
    },
    expectedStatus: 400
  },
  {
    label: 'Missing item title',
    payload: {
      order_id: 'ERR-005',
      customer_email: 'test@test.com',
      items: [{ quantity: 1, price: 10 }],
      total_price: 10,
      created_at: new Date().toISOString()
    },
    expectedStatus: 400
  },
  {
    label: 'Empty body',
    payload: {},
    expectedStatus: 400
  }
];

/* ── Test Suites ──────────────────────────────────────────────────────── */
async function testSingleOrder() {
  section('Test: Single Order (Happy Path)');
  const order = SAMPLE_ORDERS[0];
  info(`Sending order ${order.order_id}`);
  const { status, data } = await post('/webhook/orders', order);
  if (status === 200 && data.success) {
    pass(`Accepted — status: ${data.status}, order_id: ${data.order_id}`);
  } else {
    fail(`Expected 200, got ${status}`, JSON.stringify(data));
  }
}

async function testDuplicate() {
  section('Test: Duplicate Order Rejection');
  const order = SAMPLE_ORDERS[0]; // already sent above
  info(`Re-sending order ${order.order_id}`);
  const { status, data } = await post('/webhook/orders', order);
  if (status === 409) {
    pass(`Duplicate correctly rejected (409): ${data.message}`);
  } else {
    fail(`Expected 409, got ${status}`, JSON.stringify(data));
  }
}

async function testBatch() {
  section('Test: Batch of 10 Realistic Orders');
  let passed = 0, failed = 0;
  for (let i = 1; i < SAMPLE_ORDERS.length; i++) {
    const o = SAMPLE_ORDERS[i];
    const { status, data } = await post('/webhook/orders', o);
    if (status === 200) {
      pass(`${o.order_id} — ${o.customer_name} — $${o.total_price}`);
      passed++;
    } else {
      fail(`${o.order_id}`, `status ${status}: ${data.error}`);
      failed++;
    }
    await sleep(50);
  }
  console.log(`\n  ${green(`${passed} passed`)}, ${failed > 0 ? red(`${failed} failed`) : dim('0 failed')}`);
}

async function testErrors() {
  section('Test: Error Handling (Validation)');
  let passed = 0, failed = 0;
  for (const c of ERROR_CASES) {
    const { status, data } = await post('/webhook/orders', c.payload);
    if (status === c.expectedStatus) {
      pass(`"${c.label}" → ${status} ${data.details ? `[${data.details.join('; ')}]` : ''}`);
      passed++;
    } else {
      fail(`"${c.label}"`, `expected ${c.expectedStatus}, got ${status}`);
      failed++;
    }
    await sleep(30);
  }
  console.log(`\n  ${green(`${passed} passed`)}, ${failed > 0 ? red(`${failed} failed`) : dim('0 failed')}`);
}

async function testStats() {
  section('Test: Stats API');
  const { status, data } = await get('/api/stats');
  if (status === 200 && data.success) {
    pass(`GET /api/stats — 200 OK`);
    info(`Total orders:  ${data.stats.total_orders}`);
    info(`Total revenue: $${data.stats.total_revenue.toFixed(2)}`);
    info(`By status:     ${JSON.stringify(data.stats.by_status)}`);
  } else {
    fail(`GET /api/stats`, `status ${status}`);
  }
}

async function testOrdersApi() {
  section('Test: Orders API');
  const { status, data } = await get('/api/orders?limit=5');
  if (status === 200 && data.success) {
    pass(`GET /api/orders — 200 OK (${data.count} orders returned)`);
    if (data.orders.length > 0) {
      pass(`First order: ${data.orders[0].order_id} — ${data.orders[0].customer_email}`);
    }
  } else {
    fail(`GET /api/orders`, `status ${status}`);
  }
}

async function testNotFound() {
  section('Test: 404 Handling');
  const { status } = await get('/api/orders/NONEXISTENT-ORDER');
  if (status === 404) {
    pass('GET /api/orders/NONEXISTENT → 404 as expected');
  } else {
    fail('Expected 404', `got ${status}`);
  }
}

/* ── Main ─────────────────────────────────────────────────────────────── */
async function main() {
  const args = process.argv.slice(2);

  console.log(bold(cyan('\n╔══════════════════════════════════════════════════════╗')));
  console.log(bold(cyan('║     Shopify Webhook Integration — Test Suite         ║')));
  console.log(bold(cyan(`╚══════════════════════════════════════════════════════╝`)));
  console.log(dim(`  Target: ${BASE}`));

  // Wait for server to be ready
  let retries = 10;
  while (retries--) {
    try {
      await get('/api/stats');
      break;
    } catch {
      if (retries === 0) {
        console.error(red('\n  Server not reachable. Start with: node server.js\n'));
        process.exit(1);
      }
      process.stdout.write('.');
      await sleep(500);
    }
  }

  try {
    if (args.includes('--single')) {
      await testSingleOrder();
    } else if (args.includes('--batch')) {
      await testBatch();
    } else if (args.includes('--errors')) {
      await testErrors();
    } else {
      // Run all tests
      await testSingleOrder();
      await testDuplicate();
      await testBatch();
      await testErrors();
      await testStats();
      await testOrdersApi();
      await testNotFound();
    }
  } catch (e) {
    console.error(red(`\nFatal error: ${e.message}`));
    process.exit(1);
  }

  console.log(`\n${bold('Done.')}\n`);
}

main();
