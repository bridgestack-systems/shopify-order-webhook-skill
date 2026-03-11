# Shopify Order Webhook Integration System

A production-ready Node.js/Express server that simulates a Shopify webhook integration for real-time order processing. Features a live admin dashboard with analytics, an order processing pipeline, and a mock email notification system.

## Screenshot Description

The dashboard features a dark-themed professional UI:
- **Header**: ShopSync logo with live status indicator (green pulsing dot when connected)
- **Stats Row**: 4 metric cards showing Total Orders, Total Revenue, Processing count, Completed count
- **Chart**: Line chart showing daily order volume over the last 30 days (Chart.js)
- **Webhook Test Panel**: Three buttons to send single orders, a batch of 10, or invalid payloads — with a real-time log console showing request/response details
- **Orders Table**: Paginated table with Order ID, Customer, Items, Total, Date, and animated status badges (Processing blinks yellow, Completed is solid green)
- **Toast notifications**: Slide-in notifications for webhook results

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite (via `better-sqlite3` — synchronous, no setup required)
- **Frontend**: Vanilla JS + Chart.js (CDN)
- **Logging**: Morgan

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start
# or: node server.js

# 3. Open the dashboard
open http://localhost:3000

# 4. Run the test suite (in a separate terminal)
npm test
# or: node test-webhook.js
```

The SQLite database (`orders.db`) is created automatically on first start.

## API Reference

### POST `/webhook/orders`
Accepts a Shopify-style order webhook payload.

**Request Headers:**
- `Content-Type: application/json`
- `X-Shopify-Shop-Domain: your-shop.myshopify.com` (optional)
- `X-Shopify-Hmac-Sha256: <signature>` (optional, for future HMAC validation)

**Request Body:**
```json
{
  "order_id": "ORD-2024-001",
  "customer_name": "Emma Chen",
  "customer_email": "emma.chen@example.com",
  "items": [
    {
      "product_id": 11001,
      "title": "Wireless Headphones",
      "quantity": 1,
      "price": 89.99,
      "sku": "SKU-7421"
    }
  ],
  "total_price": 97.19,
  "created_at": "2024-01-15T10:30:00.000Z",
  "billing_address": {
    "first_name": "Emma",
    "last_name": "Chen",
    "address1": "123 Oak St",
    "city": "New York",
    "province": "NY",
    "zip": "10001",
    "country": "US"
  }
}
```

**Responses:**
- `200` — Order accepted and queued for processing
- `400` — Validation error (missing fields, invalid email, etc.)
- `409` — Duplicate order (order_id already exists)
- `500` — Internal server error

### GET `/api/orders`
Returns paginated list of orders.

Query params: `limit` (default 50, max 200), `offset`, `status` (processing|completed|failed)

### GET `/api/orders/:orderId`
Returns a single order by ID.

### GET `/api/stats`
Returns aggregate stats: total orders, total revenue, by-status counts, daily stats (last 30 days).

## Test Suite

```bash
node test-webhook.js              # run all tests
node test-webhook.js --single     # single order only
node test-webhook.js --batch      # 10 orders only
node test-webhook.js --errors     # validation errors only
```

The test suite includes:
- 10 realistic sample orders (home office products, multiple items, real addresses)
- Duplicate order rejection test
- 7 invalid payload cases (missing fields, bad email, negative price, etc.)
- Stats and Orders API verification
- 404 handling test

## Project Structure

```
shopify-order-webhook-skill/
├── server.js          # Express server, routes, webhook handler
├── db.js              # SQLite schema + query helpers
├── test-webhook.js    # CLI test suite
├── public/
│   ├── index.html     # Admin dashboard
│   ├── styles.css     # Dark theme CSS
│   └── app.js         # Dashboard JS (charts, API calls, test buttons)
├── package.json
├── .gitignore
└── README.md
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | Server port |
| `HOST` | `localhost` | For test script |
| `ALLOWED_ORIGINS` | `*` | CORS origins (comma-separated) |

## Order Processing Pipeline

1. **Receive** — Express receives POST to `/webhook/orders`
2. **Validate** — Required fields, email format, items array, price range
3. **Deduplicate** — Reject if `order_id` already exists in DB
4. **Store** — Insert into SQLite with status `processing`
5. **Notify** — Mock email confirmation logged to console
6. **Complete** — Status updated to `completed` after 2 seconds (simulates async processing)

## Extending for Real Shopify Integration

To connect a real Shopify store:

1. Register the webhook in Shopify Admin → Settings → Notifications → Webhooks
2. Set the endpoint URL to your public server address (e.g., via ngrok for development)
3. Add HMAC signature verification using `X-Shopify-Hmac-Sha256` header and your webhook secret
4. Replace the mock email function with a real email provider (Nodemailer, SendGrid, etc.)
