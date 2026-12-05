import type { BillBreakdown, CartItem, Coupon, Order } from './types';

export const GST_RATE = 0.05;
export const PLATFORM_FEE = 10;
export const FREE_DELIVERY_THRESHOLD = 1200;

export const COUPONS: Coupon[] = [
  {
    code: 'EMBER20',
    type: 'percentage',
    value: 20,
    minOrder: 500,
    maxDiscount: 300,
    label: '20% off up to ₹300 (min ₹500)',
  },
  {
    code: 'GOLD150',
    type: 'flat',
    value: 150,
    minOrder: 700,
    label: 'Flat ₹150 off (min ₹700)',
  },
  {
    code: 'FIRST25',
    type: 'percentage',
    value: 25,
    minOrder: 400,
    maxDiscount: 250,
    label: '25% off up to ₹250 (min ₹400)',
  },
  {
    code: 'FREEDEL',
    type: 'free_delivery',
    value: 0,
    minOrder: 350,
    label: 'Zero delivery fee (min ₹350)',
  },
];

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatINR(value: number): string {
  const formatted = Number.isInteger(value)
    ? value.toLocaleString('en-IN')
    : value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `₹${formatted}`;
}

export function calculateBill(
  items: CartItem[],
  baseDeliveryFee: number,
  rawCouponCode?: string | null,
): BillBreakdown {
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
  );

  if (subtotal === 0) {
    return {
      subtotal: 0,
      discount: 0,
      gstRate: GST_RATE,
      gstAmount: 0,
      deliveryFee: 0,
      platformFee: 0,
      grandTotal: 0,
      couponCode: null,
      couponError: null,
    };
  }

  let deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : baseDeliveryFee;
  let discount = 0;
  let couponCode: string | null = null;
  let couponError: string | null = null;

  const trimmed = rawCouponCode?.trim().toUpperCase() ?? '';
  if (trimmed.length > 0) {
    const coupon = COUPONS.find((c) => c.code === trimmed);
    if (!coupon) {
      couponError = `Code "${trimmed}" is not valid.`;
    } else if (subtotal < coupon.minOrder) {
      couponError = `Add ${formatINR(roundMoney(coupon.minOrder - subtotal))} more for ${coupon.code}.`;
    } else {
      couponCode = coupon.code;
      if (coupon.type === 'percentage') {
        const raw = subtotal * (coupon.value / 100);
        discount = roundMoney(coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw);
      } else if (coupon.type === 'flat') {
        discount = roundMoney(Math.min(coupon.value, subtotal));
      } else if (coupon.type === 'free_delivery') {
        deliveryFee = 0;
      }
    }
  }

  const taxable = Math.max(0, roundMoney(subtotal - discount));
  const gstAmount = roundMoney(taxable * GST_RATE);
  const grandTotal = roundMoney(taxable + gstAmount + deliveryFee + PLATFORM_FEE);

  return {
    subtotal,
    discount,
    gstRate: GST_RATE,
    gstAmount,
    deliveryFee: roundMoney(deliveryFee),
    platformFee: PLATFORM_FEE,
    grandTotal,
    couponCode,
    couponError,
  };
}

export function formatInvoiceText(order: Order): string {
  const lines = [
    '==================================================',
    '                 EMBER TAX INVOICE                ',
    '==================================================',
    `Invoice No   : ${order.invoiceNumber}`,
    `Order ID     : ${order.id}`,
    `Date & Time  : ${new Date(order.createdAt).toLocaleString('en-IN')}`,
    `Customer     : ${order.customerName}`,
    `Address      : ${order.deliveryAddress}`,
    `Kitchen      : ${order.restaurantName}`,
    `Status       : ${order.status}`,
    `Payment      : ${order.paymentMethod} (${order.transactionId})`,
    '--------------------------------------------------',
    'Items:',
    ...order.items.map(
      (i) => `  ${i.quantity}x ${i.name.padEnd(28, ' ')} Rs ${(i.unitPrice * i.quantity).toFixed(2)}`,
    ),
    '--------------------------------------------------',
    `Subtotal     : Rs ${order.bill.subtotal.toFixed(2)}`,
    ...(order.bill.discount > 0
      ? [`Discount (${order.bill.couponCode ?? 'PROMO'}) : -Rs ${order.bill.discount.toFixed(2)}`]
      : []),
    `GST (5%)     : Rs ${order.bill.gstAmount.toFixed(2)}`,
    `Delivery Fee : Rs ${order.bill.deliveryFee.toFixed(2)}`,
    `Platform Fee : Rs ${order.bill.platformFee.toFixed(2)}`,
    '==================================================',
    `GRAND TOTAL  : Rs ${order.bill.grandTotal.toFixed(2)}`,
    '==================================================',
  ];
  return lines.join('\n');
}
