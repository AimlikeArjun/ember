import React, { useState } from 'react';
import { Banknote, CheckCircle2, CreditCard, QrCode, ShieldCheck, Wallet, X } from 'lucide-react';
import { formatINR } from '../core/billing';
import type { Order, PaymentMethodType } from '../core/types';
import { useEmber } from '../state/EmberContext';

interface PaymentModalProps {
  open: boolean;
  notes: string;
  onClose: () => void;
  onOrderComplete: (order: Order) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  open,
  notes,
  onClose,
  onOrderComplete,
}) => {
  const { bill, walletBalance, topUpWallet, placeOrder } = useEmber();

  const [method, setMethod] = useState<PaymentMethodType>('UPI');
  const [upiId, setUpiId] = useState('arjun@okaxis');
  const [cardNumber, setCardNumber] = useState('4532 8910 2241 7804');
  const [cardHolder, setCardHolder] = useState('ARJUN VERMA');
  const [cardExpiry, setCardExpiry] = useState('09/29');
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });
  const [phase, setPhase] = useState<'form' | 'processing' | 'done'>('form');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const methods: { id: PaymentMethodType; label: string; icon: React.ReactNode }[] = [
    { id: 'UPI', label: 'UPI', icon: <QrCode size={16} /> },
    { id: 'Card', label: 'Card', icon: <CreditCard size={16} /> },
    { id: 'Ember Wallet', label: 'Wallet', icon: <Wallet size={16} /> },
    { id: 'Cash on Delivery', label: 'Cash', icon: <Banknote size={16} /> },
  ];

  const handleConfirm = () => {
    setError(null);
    if (method === 'UPI' && !upiId.includes('@')) {
      setError('Enter a valid UPI handle (e.g., name@bank).');
      return;
    }
    if (method === 'Card' && cardNumber.replace(/\D/g, '').length < 12) {
      setError('Enter a valid card number.');
      return;
    }
    if (method === 'Ember Wallet' && walletBalance < bill.grandTotal) {
      setError('Insufficient Ember Wallet balance. Quick-add funds below.');
      return;
    }

    setPhase('processing');
    window.setTimeout(() => {
      const order = placeOrder(method, notes);
      if (order) {
        setPhase('done');
        window.setTimeout(() => {
          setPhase('form');
          onOrderComplete(order);
        }, 720);
      } else {
        setPhase('form');
      }
    }, 950);
  };

  const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setCardTilt({ rx: -py * 10, ry: px * 12 });
  };

  return (
    <div
      className="overlay-backdrop is-centered"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout Payment"
      onClick={(e) => {
        if (e.target === e.currentTarget && phase === 'form') onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <div>
            <h2 className="display-font" style={{ fontSize: '1.6rem', fontWeight: 600 }}>
              Settle Order
            </h2>
            <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--gold-bright)' }}>
              {formatINR(bill.grandTotal)} · incl. 5% GST
            </span>
          </div>
          {phase === 'form' && (
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <X size={16} />
            </button>
          )}
        </div>

        {phase === 'processing' && (
          <div className="processing-state">
            <div className="ember-spinner" />
            <p style={{ fontWeight: 600 }}>Authorizing {method}</p>
            <p style={{ fontSize: '0.82rem', color: 'var(--ivory-muted)' }}>
              Confirming kitchen dispatch and generating tax invoice...
            </p>
          </div>
        )}

        {phase === 'done' && (
          <div className="processing-state">
            <CheckCircle2 size={50} color="var(--gold-bright)" strokeWidth={1.6} />
            <p className="display-font" style={{ fontSize: '1.7rem', fontWeight: 600 }}>
              Payment Confirmed
            </p>
            <p style={{ fontSize: '0.84rem', color: 'var(--ivory-muted)' }}>
              Opening live delivery tracking...
            </p>
          </div>
        )}

        {phase === 'form' && (
          <div className="modal-body">
            <div className="pay-tabs">
              {methods.map((m) => (
                <button
                  key={m.id}
                  id={`pay-method-${m.label.toLowerCase()}`}
                  type="button"
                  className={`pay-tab ${method === m.id ? 'is-active' : ''}`}
                  onClick={() => {
                    setMethod(m.id);
                    setError(null);
                  }}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            {method === 'UPI' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="upi-qr-box">
                  <svg
                    width="74"
                    height="74"
                    viewBox="0 0 72 72"
                    fill="none"
                    aria-hidden="true"
                    style={{
                      background: '#faf6f0',
                      padding: 6,
                      borderRadius: 10,
                      flexShrink: 0,
                    }}
                  >
                    <rect x="4" y="4" width="20" height="20" rx="2" stroke="#18120e" strokeWidth="4" />
                    <rect x="10" y="10" width="8" height="8" fill="#18120e" />
                    <rect x="48" y="4" width="20" height="20" rx="2" stroke="#18120e" strokeWidth="4" />
                    <rect x="54" y="10" width="8" height="8" fill="#18120e" />
                    <rect x="4" y="48" width="20" height="20" rx="2" stroke="#18120e" strokeWidth="4" />
                    <rect x="10" y="54" width="8" height="8" fill="#18120e" />
                    <rect x="30" y="6" width="6" height="6" fill="#18120e" />
                    <rect x="30" y="18" width="12" height="6" fill="#f26419" />
                    <rect x="28" y="30" width="16" height="16" rx="2" fill="#18120e" />
                    <rect x="33" y="35" width="6" height="6" fill="#f2b84b" />
                    <rect x="50" y="34" width="14" height="6" fill="#18120e" />
                    <rect x="34" y="52" width="10" height="12" fill="#18120e" />
                    <rect x="52" y="50" width="14" height="14" fill="#18120e" />
                  </svg>
                  <div>
                    <p style={{ fontSize: '0.88rem', fontWeight: 600 }}>Instant UPI Collect</p>
                    <p style={{ fontSize: '0.78rem', color: 'var(--ivory-muted)', marginTop: 3 }}>
                      Scan or verify your handle for zero-fee instant settlement.
                    </p>
                  </div>
                </div>
                <div>
                  <label className="field-label" htmlFor="upi-handle-input">
                    UPI Handle
                  </label>
                  <input
                    id="upi-handle-input"
                    className="field-input mono"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                  />
                </div>
              </div>
            )}

            {method === 'Card' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div
                  className="metal-card"
                  onMouseMove={handleCardMouseMove}
                  onMouseLeave={() => setCardTilt({ rx: 0, ry: 0 })}
                  style={{
                    transform: `perspective(800px) rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="metal-card-chip" />
                    <span className="display-font" style={{ letterSpacing: '0.16em', color: 'var(--gold-bright)' }}>
                      EMBER BLACK
                    </span>
                  </div>
                  <div className="mono" style={{ fontSize: '1.12rem', letterSpacing: '0.12em' }}>
                    {cardNumber || '•••• •••• •••• ••••'}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--ivory-muted)' }}>
                    <span>{cardHolder || 'CARDHOLDER'}</span>
                    <span className="mono">{cardExpiry}</span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 96px', gap: 10 }}>
                  <div>
                    <label className="field-label" htmlFor="card-num-input">
                      Card Number
                    </label>
                    <input
                      id="card-num-input"
                      className="field-input mono"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="card-exp-input">
                      Expiry
                    </label>
                    <input
                      id="card-exp-input"
                      className="field-input mono"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="field-label" htmlFor="card-name-input">
                    Cardholder
                  </label>
                  <input
                    id="card-name-input"
                    className="field-input"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                  />
                </div>
              </div>
            )}

            {method === 'Ember Wallet' && (
              <div
                style={{
                  padding: 18,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-warm)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <p style={{ fontSize: '0.76rem', color: 'var(--ivory-muted)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                    Available Balance
                  </p>
                  <p className="mono" style={{ fontSize: '1.45rem', fontWeight: 600, color: 'var(--gold-bright)' }}>
                    {formatINR(walletBalance)}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => topUpWallet(1000)}
                >
                  + Add ₹1,000
                </button>
              </div>
            )}

            {method === 'Cash on Delivery' && (
              <div
                style={{
                  padding: 18,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: '0.86rem',
                  color: 'var(--ivory-soft)',
                }}
              >
                Settle <strong className="mono">{formatINR(bill.grandTotal)}</strong> directly with
                your courier upon doorstep delivery.
              </div>
            )}

            {error && <p style={{ fontSize: '0.82rem', color: '#ff9a82' }}>{error}</p>}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                paddingTop: 6,
              }}
            >
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.76rem',
                  color: 'var(--ivory-muted)',
                }}
              >
                <ShieldCheck size={14} color="var(--gold)" />
                Simulated checkout · No real charge
              </span>
              <button
                id="confirm-payment-btn"
                type="button"
                className="btn btn-primary"
                onClick={handleConfirm}
              >
                Complete Order · {formatINR(bill.grandTotal)}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
