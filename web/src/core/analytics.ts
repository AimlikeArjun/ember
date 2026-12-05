import { roundMoney } from './billing';
import type { Order, Restaurant, RestaurantRevenueRow, SalesReport, TopDishRow } from './types';

export function computeSalesReport(orders: Order[]): SalesReport {
  let completedOrders = 0;
  let activeOrders = 0;
  let cancelledOrders = 0;
  let grossSales = 0;
  let totalDiscounts = 0;
  let totalGst = 0;
  let netRevenue = 0;

  const dayMap = new Map<string, { label: string; revenue: number; orders: number; sortKey: number }>();

  for (const order of orders) {
    if (order.status === 'Cancelled') {
      cancelledOrders++;
      continue;
    }
    if (order.status === 'Delivered') {
      completedOrders++;
    } else {
      activeOrders++;
    }
    grossSales += order.bill.subtotal;
    totalDiscounts += order.bill.discount;
    totalGst += order.bill.gstAmount;
    netRevenue += order.bill.grandTotal;

    const d = new Date(order.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const existing = dayMap.get(key) ?? { label, revenue: 0, orders: 0, sortKey: d.getTime() };
    existing.revenue = roundMoney(existing.revenue + order.bill.grandTotal);
    existing.orders += 1;
    dayMap.set(key, existing);
  }

  const validCount = completedOrders + activeOrders;
  const dailySeries = Array.from(dayMap.values())
    .sort((a, b) => a.sortKey - b.sortKey)
    .slice(-7)
    .map(({ label, revenue, orders: cnt }) => ({ label, revenue, orders: cnt }));

  return {
    totalOrders: orders.length,
    completedOrders,
    activeOrders,
    cancelledOrders,
    grossSales: roundMoney(grossSales),
    totalDiscounts: roundMoney(totalDiscounts),
    totalGst: roundMoney(totalGst),
    netRevenue: roundMoney(netRevenue),
    averageOrderValue: validCount > 0 ? roundMoney(netRevenue / validCount) : 0,
    dailySeries,
  };
}

export function computeRestaurantRevenue(
  restaurants: Restaurant[],
  orders: Order[],
): RestaurantRevenueRow[] {
  const map = new Map<string, RestaurantRevenueRow>();
  for (const r of restaurants) {
    map.set(r.id, {
      restaurantId: r.id,
      restaurantName: r.name,
      cuisine: r.cuisine,
      orderCount: 0,
      totalRevenue: 0,
      revenueSharePercent: 0,
    });
  }

  let totalNet = 0;
  for (const o of orders) {
    if (o.status === 'Cancelled') continue;
    const row = map.get(o.restaurantId) ?? {
      restaurantId: o.restaurantId,
      restaurantName: o.restaurantName,
      cuisine: 'Kitchen',
      orderCount: 0,
      totalRevenue: 0,
      revenueSharePercent: 0,
    };
    row.orderCount += 1;
    row.totalRevenue = roundMoney(row.totalRevenue + o.bill.grandTotal);
    totalNet += o.bill.grandTotal;
    map.set(o.restaurantId, row);
  }

  return Array.from(map.values())
    .map((row) => ({
      ...row,
      revenueSharePercent: totalNet > 0 ? roundMoney((row.totalRevenue / totalNet) * 100) : 0,
    }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue);
}

export function computeTopDishes(orders: Order[]): TopDishRow[] {
  const dishMap = new Map<string, TopDishRow>();
  for (const o of orders) {
    if (o.status === 'Cancelled') continue;
    for (const item of o.items) {
      const key = `${o.restaurantName}::${item.name}`;
      const existing = dishMap.get(key) ?? {
        name: item.name,
        restaurantName: o.restaurantName,
        unitsSold: 0,
        revenue: 0,
      };
      existing.unitsSold += item.quantity;
      existing.revenue = roundMoney(existing.revenue + item.unitPrice * item.quantity);
      dishMap.set(key, existing);
    }
  }
  return Array.from(dishMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);
}

export function buildSalesCsv(orders: Order[]): string {
  const header = 'OrderID,Invoice,Timestamp,Customer,Restaurant,Status,Subtotal,Discount,GST,GrandTotal,PaymentMethod';
  const rows = orders.map((o) =>
    [
      o.id,
      o.invoiceNumber,
      o.createdAt,
      `"${o.customerName.replace(/"/g, '""')}"`,
      `"${o.restaurantName.replace(/"/g, '""')}"`,
      o.status,
      o.bill.subtotal.toFixed(2),
      o.bill.discount.toFixed(2),
      o.bill.gstAmount.toFixed(2),
      o.bill.grandTotal.toFixed(2),
      o.paymentMethod,
    ].join(','),
  );
  return [header, ...rows].join('\n');
}
