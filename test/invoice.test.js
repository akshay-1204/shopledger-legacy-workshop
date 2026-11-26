'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function assertInvoiceMatchesBilling(items, coupon) {
  const billed = pricing.computeTotals(items, coupon);
  const invoiced = invoice.computeInvoiceFigures({ items: items, coupon: coupon });

  assert.equal(invoiced.subtotal, billed.subtotal);
  assert.equal(invoiced.discount, billed.discount);
  assert.equal(invoiced.tax, billed.tax);
  assert.equal(invoiced.cgst, billed.cgst);
  assert.equal(invoiced.sgst, billed.sgst);
  assert.equal(invoiced.total, billed.total);
  return { billed: billed, invoiced: invoiced };
}

test('invoice matches HSN-based GST and totals for order line items', function () {
  // This is the line-item shape created by routes/orders.js; gstRate is not stored.
  const items = [{
    id: 1,
    sku: 'GRN-001',
    name: 'Rice',
    hsn: '1006',
    price: 100,
    qty: 1
  }];

  const figures = assertInvoiceMatchesBilling(items, '');
  assert.equal(figures.invoiced.rows[0].gstPercent, 5);
  assert.equal(figures.invoiced.rows[0].lineTax, 5);
  assert.equal(figures.billed.tax, 5);
  assert.equal(figures.billed.cgst, 2.5);
  assert.equal(figures.billed.sgst, 2.5);
  assert.equal(figures.billed.total, 105);
});

test('invoice matches post-discount GST and totals for FLAT50', function () {
  const items = [{
    id: 1,
    sku: 'GRN-001',
    name: 'Rice',
    hsn: '1006',
    price: 500,
    qty: 1
  }];

  const figures = assertInvoiceMatchesBilling(items, 'FLAT50');
  assert.equal(figures.invoiced.discount, 50);
  assert.equal(figures.invoiced.rows[0].lineTax, 22.5);
  assert.equal(figures.invoiced.cgst, 11.25);
  assert.equal(figures.invoiced.sgst, 11.25);
  assert.equal(figures.invoiced.total, 472.5);
});

test('invoice matches the SAVE10 maxDiscount cap and totals', function () {
  const items = [{
    id: 1,
    sku: 'GRN-001',
    name: 'Rice',
    hsn: '1006',
    price: 2000,
    qty: 1
  }];

  const figures = assertInvoiceMatchesBilling(items, 'SAVE10');
  assert.equal(figures.invoiced.discount, 150);
  assert.equal(figures.invoiced.tax, 92.5);
  assert.equal(figures.invoiced.total, 1942.5);
});
