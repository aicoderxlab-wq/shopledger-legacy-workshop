var test = require('node:test');
var assert = require('node:assert/strict');
var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');
var reports = require('../lib/reports');

test('invoice totals match order pricing for HSN GST and coupons', function () {
  var items = [{ id: 1, name: 'Rice', hsn: '1006', price: 100, qty: 1 }];
  var ledger = pricing.computeTotals(items, 'WELCOME');
  var order = Object.assign({ id: 1, coupon: 'WELCOME', items: items }, ledger);
  var figures = invoice.computeInvoiceFigures(order);
  assert.equal(ledger.discount, 5);
  assert.equal(ledger.tax, 4.75);
  assert.equal(ledger.total, 99.75);
  assert.equal(figures.discount, 5);
  assert.equal(figures.tax, 4.75);
  assert.equal(figures.total, 99.75);
});

test('invoice resolves HSN GST slabs and displays their percentages', function () {
  var order = { items: [{ name: 'Item', price: 100, qty: 1, gstRate: 0.05 }] };
  var figures = invoice.computeInvoiceFigures(order);
  assert.equal(figures.rows[0].gstPercent, 5);
  assert.equal(figures.tax, 5);
});

test('invoice HSN tax and total match order pricing reconciliation', function () {
  var items = [{ id: 1, name: 'Rice', hsn: '1006', price: 100, qty: 1 }];
  var order = Object.assign({ id: 2, items: items }, pricing.computeTotals(items, ''));
  var result = reports.getGstReconciliation({ orders: [order] });
  assert.equal(order.tax, 5);
  assert.equal(result.rows[0].invoiceTax, 5);
  assert.equal(result.rows[0].invoiceTotal, 105);
  assert.equal(result.rows[0].delta, 0);
  assert.equal(result.rows[0].matched, true);
});

test('invoice line values include apportioned discount and post-discount GST', function () {
  var items = [{ id: 1, name: 'Rice', hsn: '1006', price: 100, qty: 1 }];
  var order = Object.assign({ id: 3, coupon: 'WELCOME', items: items }, pricing.computeTotals(items, 'WELCOME'));
  var figures = invoice.computeInvoiceFigures(order);
  assert.equal(figures.rows[0].line, 95);
  assert.equal(figures.rows[0].lineTax, 4.75);
  assert.equal(figures.discount, 5);
  assert.equal(figures.total, 99.75);
});

test('CURRENT BEHAVIOUR: reconciliation skips cancelled orders', function () {
  var result = reports.getGstReconciliation({ orders: [
    { id: 4, status: 'cancelled', items: [{ price: 100, qty: 1 }], total: 999, tax: 99 }
  ] });
  assert.deepEqual(result, { totalChecked: 0, mismatchCount: 0, totalDelta: 0, rows: [] });
});
