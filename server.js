const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { insertOrder, getOrderById, getAllOrders, getStats, updateOrderStatus } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'X-Shopify-Hmac-Sha256', 'X-Shopify-Shop-Domain']
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ── Validation ──────────────────────────────────────────────────────────────
function validateWebhookPayload(body) {
  const errors = [];

  if (!body.order_id) errors.push('order_id is required');
  if (!body.customer_email) errors.push('customer_email is required');
  if (!body.customer_email?.includes('@')) errors.push('customer_email must be a valid email');
  if (!body.items || !Array.isArray(body.items)) errors.push('items must be an array');
  if (body.items?.length === 0) errors.push('items array cannot be empty');
  if (body.total_price === undefined || body.total_price === null) errors.push('total_price is required');
  if (typeof body.total_price !== 'number' || body.total_price < 0) errors.push('total_price must be a non-negative number');
  if (!body.created_at) errors.push('created_at is required');

  if (body.items) {
    body.items.forEach((item, i) => {
      if (!item.title) errors.push(`items[${i}].title is required`);
      if (!item.quantity || item.quantity < 1) errors.push(`items[${i}].quantity must be >= 1`);
      if (item.price === undefined) errors.push(`items[${i}].price is required`);
    });
  }

  return errors;
}

// ── Mock Email Notification ─────────────────────────────────────────────────
function sendOrderConfirmation(order) {
  const itemsList = order.items.map(i => `  - ${i.title} x${i.quantity} @ $${i.price}`).join('\n');
  console.log(`
╔══════════════════════════════════════════════════════════╗
║           MOCK EMAIL NOTIFICATION SENT                   ║
╠══════════════════════════════════════════════════════════╣
║  To:      ${order.customer_email.padEnd(46)}║
║  Subject: Order Confirmation #${order.order_id.padEnd(28)}║
╠══════════════════════════════════════════════════════════╣
  Order Items:
${itemsList}

  Total: $${order.total_price.toFixed(2)}
  Status: Processing

  Thank you for your order!
╚══════════════════════════════════════════════════════════╝
`);
}

// ── Webhook Route ───────────────────────────────────────────────────────────
app.post('/webhook/orders', (req, res) => {
  const shopDomain = req.headers['x-shopify-shop-domain'] || 'unknown-shop';
  const startTime = Date.now();

  console.log(`[WEBHOOK] Received order webhook from ${shopDomain}`);

  const errors = validateWebhookPayload(req.body);
  if (errors.length > 0) {
    console.warn(`[WEBHOOK] Validation failed: ${errors.join(', ')}`);
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors
    });
  }

  // Check for duplicate order
  const existing = getOrderById(String(req.body.order_id));
  if (existing) {
    console.warn(`[WEBHOOK] Duplicate order rejected: ${req.body.order_id}`);
    return res.status(409).json({
      success: false,
      error: 'Duplicate order',
      message: `Order ${req.body.order_id} has already been processed`
    });
  }

  let order;
  try {
    order = {
      order_id: String(req.body.order_id),
      customer_email: req.body.customer_email,
      customer_name: req.body.customer_name || null,
      items: req.body.items,
      total_price: req.body.total_price,
      billing_address: req.body.billing_address || null,
      created_at: req.body.created_at,
      status: 'processing'
    };

    const id = insertOrder(order);

    // Simulate async processing (mark as completed after 2s)
    setTimeout(() => {
      updateOrderStatus(order.order_id, 'completed');
      console.log(`[PIPELINE] Order ${order.order_id} marked as completed`);
    }, 2000);

    sendOrderConfirmation(order);

    const elapsed = Date.now() - startTime;
    console.log(`[WEBHOOK] Order ${order.order_id} processed in ${elapsed}ms (db id: ${id})`);

    return res.status(200).json({
      success: true,
      message: 'Order received and queued for processing',
      order_id: order.order_id,
      status: 'processing'
    });

  } catch (err) {
    console.error(`[WEBHOOK] Error processing order: ${err.message}`);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: 'Failed to process order'
    });
  }
});

// ── API Routes ──────────────────────────────────────────────────────────────
app.get('/api/orders', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 50, 200);
  const offset = parseInt(req.query.offset) || 0;
  const status = req.query.status || null;

  const orders = getAllOrders({ limit, offset, status });
  res.json({ success: true, orders, count: orders.length });
});

app.get('/api/orders/:orderId', (req, res) => {
  const order = getOrderById(req.params.orderId);
  if (!order) {
    return res.status(404).json({ success: false, error: 'Order not found' });
  }
  res.json({ success: true, order });
});

app.get('/api/stats', (req, res) => {
  const stats = getStats();
  res.json({ success: true, stats });
});

// ── Dashboard ───────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── 404 & Error Handlers ────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});

app.use((err, req, res, next) => {
  console.error('[ERROR]', err.stack);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

// ── Start ───────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║      Shopify Order Webhook Integration System            ║
╠══════════════════════════════════════════════════════════╣
║  Server:    http://localhost:${String(PORT).padEnd(27)}║
║  Webhook:   POST /webhook/orders                         ║
║  Dashboard: http://localhost:${String(PORT).padEnd(27)}║
║  API:       GET  /api/orders | /api/stats                ║
╚══════════════════════════════════════════════════════════╝
  `);
});

module.exports = app;
