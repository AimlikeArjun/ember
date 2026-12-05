import { describe, expect, it } from 'vitest';
import { calculateBill, formatInvoiceText } from './billing';
import { buildSalesCsv, computeRestaurantRevenue, computeSalesReport } from './analytics';
import { SEED_ORDERS, SEED_RESTAURANTS } from '../data/seed';
import type { CartItem } from './types';

describe('Ember Billing & Analytics Engine', () => {
  const sampleItems: CartItem[] = [
    {
      restaurantId: 'R101',
      menuItemId: 'M101',
      name: 'Smoked Tandoor Skewers',
      unitPrice: 540,
      quantity: 2,
      vegetarian: false,
      imageKey: 'charcoal',
    },
  ];

  it('computes 5% GST, EMBER20 percentage discount, delivery and platform fees accurately', () => {
    const bill = calculateBill(sampleItems, 45, 'EMBER20');
    expect(bill.subtotal).toBe(1080);
    expect(bill.discount).toBe(216);
    expect(bill.gstAmount).toBe(43.2);
    expect(bill.deliveryFee).toBe(45);
    expect(bill.platformFee).toBe(10);
    expect(bill.grandTotal).toBe(962.2);
    expect(bill.couponError).toBeNull();
  });

  it('waives delivery fee automatically for orders >= 1200 or FREEDEL coupon', () => {
    const freeDelBill = calculateBill(sampleItems, 45, 'FREEDEL');
    expect(freeDelBill.deliveryFee).toBe(0);
    expect(freeDelBill.couponCode).toBe('FREEDEL');

    const highValue: CartItem[] = [{ ...sampleItems[0], quantity: 3 }];
    const autoFree = calculateBill(highValue, 45);
    expect(autoFree.deliveryFee).toBe(0);
  });

  it('returns clear validation message when coupon minimum order is not met', () => {
    const lowValue: CartItem[] = [{ ...sampleItems[0], unitPrice: 220, quantity: 1 }];
    const bill = calculateBill(lowValue, 45, 'EMBER20');
    expect(bill.discount).toBe(0);
    expect(bill.couponError).toContain('EMBER20');
  });

  it('computes sales report and restaurant revenue shares excluding cancelled orders', () => {
    const report = computeSalesReport(SEED_ORDERS);
    expect(report.totalOrders).toBe(SEED_ORDERS.length);
    expect(report.netRevenue).toBeGreaterThan(0);

    const revRows = computeRestaurantRevenue(SEED_RESTAURANTS, SEED_ORDERS);
    expect(revRows.length).toBe(SEED_RESTAURANTS.length);
    const totalShare = revRows.reduce((acc, r) => acc + r.revenueSharePercent, 0);
    expect(Math.round(totalShare)).toBe(100);
  });

  it('formats invoice text and sales CSV cleanly', () => {
    const inv = formatInvoiceText(SEED_ORDERS[0]);
    expect(inv).toContain('EMBER TAX INVOICE');
    expect(inv).toContain(SEED_ORDERS[0].id);

    const csv = buildSalesCsv(SEED_ORDERS);
    expect(csv.split('\n').length).toBe(SEED_ORDERS.length + 1);
  });
});
