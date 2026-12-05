import React, { useState } from 'react';
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { COUPONS, formatINR, FREE_DELIVERY_THRESHOLD } from '../core/billing';
import { useEmber } from '../state/EmberContext';

interface BagDrawerProps {
  open: boolean;
  onClose: () => void;
  onProceedToPay: (notes: string) => void;
}

export const BagDrawer: React.FC<BagDrawerProps> = ({ open, onClose, onProceedToPay }) => {
  const {
    cart,
    cartRestaurant,
    bill,
    couponCode,
    setCouponCode,
    updateCartQty,
    clearCart,
    customerName,
    setCustomerName,
    deliveryAddress,
    setDeliveryAddress,
  } = useEmber();

  const [couponInput, setCouponInput] = useState(couponCode);
  const [notes, setNotes] = useState('');

  if (!open) return null;

  const remainingForFreeDel = Math.max(0, FREE_DELIVERY_THRESHOLD - bill.subtotal);

  const handleApplyCode = (code: string) => {
    const clean = code.trim().toUpperCase();
    setCouponInput(clean);
    setCouponCode(clean);
  };

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Your Bag"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer-sheet">
        <div className="drawer-header">
          <div>
            <h2 className="display-font" style={{ fontSize: '1.65rem', fontWeight: 600 }}>
              Your Bag
            </h2>
            {cartRestaurant && (
              <p style={{ fontSize: '0.8rem', color: 'var(--gold)' }}>
                {cartRestaurant.name} · {cartRestaurant.etaMinutes} min
              </p>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {cart.length > 0 && (
              <button
                type="button"
                className="icon-btn"
                onClick={clearCart}
                title="Clear bag"
                aria-label="Clear bag"
              >
                <Trash2 size={15} />
              </button>
            )}
            <button
              id="close-bag-btn"
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="Close bag"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="drawer-body">
          {cart.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                color: 'var(--ivory-muted)',
                textAlign: 'center',
                padding: '48px 16px',
              }}
            >
              <ShoppingBag size={36} strokeWidth={1.4} color="var(--gold-muted)" />
              <p style={{ color: 'var(--ivory)', fontWeight: 500 }}>Your bag is empty</p>
              <p style={{ fontSize: '0.84rem' }}>
                Choose dishes from any kitchen to start an order.
              </p>
            </div>
          ) : (
            <>
              {remainingForFreeDel > 0 && bill.deliveryFee > 0 && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--gold-soft)',
                    border: '1px solid var(--border-warm)',
                    fontSize: '0.8rem',
                    color: 'var(--gold-bright)',
                  }}
                >
                  Add <strong className="mono">{formatINR(remainingForFreeDel)}</strong> more for
                  complimentary delivery.
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {cart.map((item) => (
                  <div key={item.menuItemId} className="bag-item-row">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span
                          className={`diet-dot ${item.vegetarian ? 'is-veg' : 'is-nonveg'}`}
                        />
                        <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>
                          {item.name}
                        </span>
                      </div>
                      <span
                        className="mono"
                        style={{ fontSize: '0.8rem', color: 'var(--gold-bright)', marginLeft: 16 }}
                      >
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>

                    <div className="qty-stepper">
                      <button
                        type="button"
                        aria-label={`Decrease ${item.name}`}
                        onClick={() => updateCartQty(item.menuItemId, -1)}
                      >
                        <Minus size={13} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${item.name}`}
                        onClick={() => updateCartQty(item.menuItemId, 1)}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupons */}
              <div>
                <label className="field-label" htmlFor="coupon-code-input">
                  <Tag size={12} style={{ display: 'inline', marginRight: 5 }} />
                  Promo Code
                </label>
                <div className="coupon-row">
                  <input
                    id="coupon-code-input"
                    className="field-input mono"
                    placeholder="EMBER20"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  />
                  <button
                    id="apply-coupon-btn"
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleApplyCode(couponInput)}
                  >
                    Apply
                  </button>
                </div>

                {bill.couponError && (
                  <p style={{ fontSize: '0.78rem', color: '#ff9a82', marginTop: 6 }}>
                    {bill.couponError}
                  </p>
                )}
                {bill.couponCode && !bill.couponError && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.78rem',
                      color: 'var(--gold-bright)',
                      marginTop: 6,
                    }}
                  >
                    <span>
                      Applied <strong>{bill.couponCode}</strong>
                    </span>
                    <button
                      type="button"
                      style={{ color: 'var(--ivory-muted)', textDecoration: 'underline' }}
                      onClick={() => {
                        setCouponInput('');
                        setCouponCode('');
                      }}
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="coupon-chips" style={{ marginTop: 10 }}>
                  {COUPONS.map((c) => (
                    <button
                      key={c.code}
                      type="button"
                      className={`coupon-chip ${bill.couponCode === c.code ? 'is-applied' : ''}`}
                      onClick={() => handleApplyCode(c.code)}
                      title={c.label}
                    >
                      {c.code}
                    </button>
                  ))}
                </div>
              </div>

              {/* Delivery Details */}
              <div style={{ display: 'grid', gap: 12 }}>
                <div>
                  <label className="field-label" htmlFor="bag-customer-name">
                    Recipient
                  </label>
                  <input
                    id="bag-customer-name"
                    className="field-input"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="bag-delivery-address">
                    Delivery Address
                  </label>
                  <input
                    id="bag-delivery-address"
                    className="field-input"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="bag-kitchen-note">
                    Kitchen Note (optional)
                  </label>
                  <input
                    id="bag-kitchen-note"
                    className="field-input"
                    placeholder="Spice preference, cutlery..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>
              </div>

              {/* Itemized Bill */}
              <div className="bill-lines">
                <div className="bill-line">
                  <span>Item Subtotal</span>
                  <span className="mono">{formatINR(bill.subtotal)}</span>
                </div>
                {bill.discount > 0 && (
                  <div className="bill-line is-discount">
                    <span>Promo ({bill.couponCode})</span>
                    <span className="mono">-{formatINR(bill.discount)}</span>
                  </div>
                )}
                <div className="bill-line">
                  <span>GST (5%)</span>
                  <span className="mono">{formatINR(bill.gstAmount)}</span>
                </div>
                <div className="bill-line">
                  <span>Delivery</span>
                  <span className="mono">
                    {bill.deliveryFee === 0 ? 'Free' : formatINR(bill.deliveryFee)}
                  </span>
                </div>
                <div className="bill-line">
                  <span>Platform Fee</span>
                  <span className="mono">{formatINR(bill.platformFee)}</span>
                </div>
                <div className="bill-line is-total">
                  <span>Grand Total</span>
                  <span className="mono" style={{ color: 'var(--gold-bright)' }}>
                    {formatINR(bill.grandTotal)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {cart.length > 0 && (
          <div className="drawer-footer">
            <button
              id="proceed-checkout-btn"
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => onProceedToPay(notes)}
            >
              Proceed to Checkout · {formatINR(bill.grandTotal)}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
