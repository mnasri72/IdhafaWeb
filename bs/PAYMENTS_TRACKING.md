# Payments Tracking System - Documentation

## Overview

A comprehensive payments and transactions tracking system has been added to the admin dashboard, allowing administrators to monitor all sales, revenue, and payment status across the platform.

## Features

### 1. **Dashboard Stats Cards**
- **Total Revenue**: Sum of all completed/paid transactions
- **Formation Revenue**: Revenue specifically from training purchases
- **Subscription Revenue**: Revenue from subscription packs
- **Pending Payments**: Count of transactions awaiting payment/confirmation
- **Completed Transactions**: Count of successfully completed payments
- **Total Transactions**: All transactions across the platform

### 2. **Filtering & Search**
- **By Type**: Filter between subscription, formation, or all transactions
- **By Status**: Filter by pending, completed, paid, failed, or refunded
- **Search**: Search by payer name, email, company name, or order reference

### 3. **Transactions Table**
Display comprehensive details for each transaction:
- Transaction ID
- Type (Subscription/Formation)
- Order Reference
- Payer Information
- Amount & Currency
- Payment Status
- Transaction Date

### 4. **Data Export**
- Export all filtered transactions to CSV format
- Useful for accounting, reports, and record-keeping

### 5. **Pagination**
- 20 transactions per page (configurable)
- Previous/Next navigation buttons
- Page information display

## Database Schema

### `payments_transactions` Table

```sql
CREATE TABLE payments_transactions (
  id SERIAL PRIMARY KEY,
  transaction_type VARCHAR(50) -- 'subscription' or 'training'
  order_reference VARCHAR(100),
  payer_name VARCHAR(255),
  payer_email VARCHAR(255),
  company_name VARCHAR(255),
  user_email VARCHAR(255),
  pack_name VARCHAR(255),
  item_name VARCHAR(255),
  quantity INTEGER DEFAULT 1,
  unit_price NUMERIC(10,2),
  amount NUMERIC(10,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'DT',
  status VARCHAR(50) -- 'pending', 'completed', 'paid', 'failed', 'refunded'
  payment_method VARCHAR(100),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)
```

## API Endpoints

### GET `/api/admin/payments`

Fetch paginated transactions with filtering and statistics.

**Query Parameters:**
```
page=1              // Page number (default: 1)
limit=20            // Items per page (default: 20, max: 100)
type=''             // 'subscription', 'training', or empty for all
status=''           // 'pending', 'completed', 'paid', 'failed', 'refunded', or empty
search=''           // Search term (name, email, reference)
```

**Response:**
```json
{
  "transactions": [
    {
      "id": 1,
      "transaction_type": "subscription",
      "order_reference": "CMD-ABC123",
      "payer_name": "Company Name",
      "payer_email": "email@example.com",
      "amount": 100.00,
      "currency": "DT",
      "status": "paid",
      "created_at": "2024-11-25T10:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "totalCount": 150,
    "totalPages": 8
  },
  "stats": {
    "totalTransactions": 150,
    "totalRevenue": 15000.00,
    "completedTransactions": 120,
    "pendingTransactions": 30,
    "subscriptionRevenue": 10000.00,
    "trainingRevenue": 5000.00
  }
}
```

## Integration Points

### Backend
- **File**: `server/src/routes/admin.js`
- **Function**: `GET /api/admin/payments`
- **Helper**: `ensurePaymentsTransactionsTable()`

### Frontend
- **Component**: `client/src/components/PaymentsTab.jsx`
- **API Service**: `client/src/services/api.js` → `adminAPI.listPayments()`
- **Integration**: `client/src/pages/AdminDashboard.jsx`

## Setup & Migration

### Initial Setup

1. The `payments_transactions` table is automatically created on first API call to `/api/admin/payments`

2. To manually create the table, run:
```bash
node server/migrate-payments.js
```

### Populating Existing Data

To migrate existing company orders into the new payments system:

```bash
cd server
node migrate-payments.js
```

This script will:
- Create the `payments_transactions` table if it doesn't exist
- Copy all existing orders from `company_orders` to `payments_transactions`
- Map statuses appropriately ('paid' → 'completed')
- Mark payment method as 'virement_bancaire' for bank transfers

## Usage

### For Admins

1. Navigate to **Admin Dashboard** → **Paiements** (💳 tab)
2. View summary statistics at the top
3. Use filters to narrow down transactions by type or status
4. Search for specific transactions by name, email, or reference
5. Click "Exporter CSV" to export filtered data
6. Use pagination to browse through large datasets

### Tracking Sales

The system tracks:
- **Subscription Packs**: When users/companies subscribe to premium packs
- **Formation Purchases**: When students or companies purchase individual trainings

### Key Metrics to Monitor

- **Total Revenue**: Overall platform income
- **Pending Transactions**: Revenue waiting for payment confirmation
- **Type-Specific Revenue**: Understand which revenue stream (subscriptions vs. trainings) is more significant
- **Payment Success Rate**: Monitor completed vs. total transactions

## Technical Details

### Status Values
- `pending`: Payment awaiting confirmation/processing
- `completed`: Successfully processed
- `paid`: Paid and activated
- `failed`: Transaction failed
- `refunded`: Transaction refunded

### Currency
Currently supports: **DT** (Tunisian Dinar)
Can be easily extended for other currencies.

### Stats Calculation
Stats are calculated server-side using SQL aggregation:
- Revenue is summed where status is 'paid' or 'completed'
- Counts are aggregated based on filters applied
- Ensures accurate real-time statistics

## Future Enhancements

Potential improvements:
1. **Payment Gateway Integration**: Connect to Stripe, PayPal, or local payment providers
2. **Automatic Transaction Recording**: Auto-populate from payment gateways
3. **Revenue Charts**: Visual graphs showing revenue trends over time
4. **Email Receipts**: Automatic receipt generation and sending
5. **Refund Management**: Admin interface for processing refunds
6. **Tax Reports**: Automated tax reporting and compliance
7. **Recurring Subscriptions**: Automatic renewal tracking
8. **Payment Reminders**: Automated email reminders for pending payments

## Support & Troubleshooting

### No transactions appearing?
- Check that the `payments_transactions` table exists
- Run the migration script: `node server/migrate-payments.js`
- Ensure proper authentication (admin role required)

### Stats not matching?
- Verify the SQL query filters in `server/src/routes/admin.js`
- Check transaction status values (should be one of: pending, completed, paid, failed, refunded)

### Export not working?
- Ensure browser allows CSV downloads
- Check browser console for errors
- Verify you have transactions to export

## Contact & Questions

For issues or feature requests, contact the development team.
