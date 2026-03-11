const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'orders.db');

let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT UNIQUE NOT NULL,
      customer_email TEXT NOT NULL,
      customer_name TEXT,
      items TEXT NOT NULL,
      total_price REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'processing',
      billing_address TEXT,
      created_at TEXT NOT NULL,
      processed_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_orders_order_id ON orders(order_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
  `);
}

function insertOrder(order) {
  const stmt = getDb().prepare(`
    INSERT INTO orders (order_id, customer_email, customer_name, items, total_price, status, billing_address, created_at, processed_at)
    VALUES (@order_id, @customer_email, @customer_name, @items, @total_price, @status, @billing_address, @created_at, @processed_at)
  `);
  const result = stmt.run({
    order_id: order.order_id,
    customer_email: order.customer_email,
    customer_name: order.customer_name || null,
    items: JSON.stringify(order.items),
    total_price: order.total_price,
    status: order.status || 'processing',
    billing_address: order.billing_address ? JSON.stringify(order.billing_address) : null,
    created_at: order.created_at,
    processed_at: new Date().toISOString()
  });
  return result.lastInsertRowid;
}

function getOrderById(orderId) {
  const row = getDb().prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId);
  return row ? parseOrder(row) : null;
}

function getAllOrders({ limit = 50, offset = 0, status = null } = {}) {
  let query = 'SELECT * FROM orders';
  const params = [];
  if (status) {
    query += ' WHERE status = ?';
    params.push(status);
  }
  query += ' ORDER BY processed_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  return getDb().prepare(query).all(...params).map(parseOrder);
}

function getStats() {
  const db = getDb();
  const total = db.prepare('SELECT COUNT(*) as count, COALESCE(SUM(total_price), 0) as revenue FROM orders').get();
  const byStatus = db.prepare('SELECT status, COUNT(*) as count FROM orders GROUP BY status').all();
  const daily = db.prepare(`
    SELECT DATE(created_at) as day, COUNT(*) as count, COALESCE(SUM(total_price), 0) as revenue
    FROM orders
    WHERE created_at >= DATE('now', '-30 days')
    GROUP BY DATE(created_at)
    ORDER BY day ASC
  `).all();

  return {
    total_orders: total.count,
    total_revenue: total.revenue,
    by_status: byStatus.reduce((acc, row) => { acc[row.status] = row.count; return acc; }, {}),
    daily_stats: daily
  };
}

function updateOrderStatus(orderId, status) {
  const stmt = getDb().prepare('UPDATE orders SET status = ? WHERE order_id = ?');
  return stmt.run(status, orderId).changes;
}

function parseOrder(row) {
  return {
    ...row,
    items: JSON.parse(row.items),
    billing_address: row.billing_address ? JSON.parse(row.billing_address) : null
  };
}

module.exports = { insertOrder, getOrderById, getAllOrders, getStats, updateOrderStatus };
