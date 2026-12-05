import React from 'react';
import { Download, Printer, X } from 'lucide-react';
import { formatINR, formatInvoiceText } from '../core/billing';
import type { Order } from '../core/types';

interface InvoiceModalProps {
  order: Order | null;
  onClose: () => void;
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, onClose }) => {
  if (!order) return null;

  const handleDownloadTxt = () => {
    const content = formatInvoiceText(order);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${order.invoiceNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="overlay-backdrop is-centered"
      role="dialog"
      aria-modal="true"
      aria-label="Tax Invoice"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="invoice-paper">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <div>
            <div
              className="display-font"
              style={{ fontSize: '1.8rem', fontWeight: 700, letterSpacing: '0.12em', color: '#18120e' }}
            >
              EMBER
            </div>
            <p style={{ fontSize: '0.76rem', color: 'var(--paper-muted)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Tax Invoice · Original Copy
            </p>
          </div>
          <button
            type="button"
            className="no-print"
            onClick={onClose}
            aria-label="Close invoice"
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'rgba(24,18,14,0.08)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#18120e',
            }}
          >
            <X size={16} />
          </button>
        </div>

        <hr className="invoice-rule" />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 14,
            fontSize: '0.82rem',
          }}
        >
          <div>
            <div style={{ color: 'var(--paper-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Billed To
            </div>
            <div style={{ fontWeight: 600, marginTop: 2 }}>{order.customerName}</div>
            <div style={{ color: 'var(--paper-muted)', marginTop: 2 }}>{order.deliveryAddress}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: 'var(--paper-muted)', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Invoice Details
            </div>
            <div className="mono" style={{ fontWeight: 600, marginTop: 2 }}>
              {order.invoiceNumber}
            </div>
            <div style={{ color: 'var(--paper-muted)', marginTop: 2 }}>
              {new Date(order.createdAt).toLocaleString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
          </div>
        </div>

        <div
          style={{
            marginTop: 14,
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(24, 18, 14, 0.045)',
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '0.82rem',
          }}
        >
          <span>
            Kitchen: <strong>{order.restaurantName}</strong>
          </span>
          <span className="mono" style={{ color: 'var(--paper-muted)' }}>
            {order.paymentMethod} · {order.transactionId}
          </span>
        </div>

        <hr className="invoice-rule" />

        <table className="invoice-table">
          <thead>
            <tr>
              <th>Dish</th>
              <th style={{ textAlign: 'center' }}>Qty</th>
              <th style={{ textAlign: 'right' }}>Rate</th>
              <th style={{ textAlign: 'right' }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((item) => (
              <tr key={item.menuItemId + item.name}>
                <td style={{ fontWeight: 500 }}>{item.name}</td>
                <td className="mono" style={{ textAlign: 'center' }}>
                  {item.quantity}
                </td>
                <td className="mono" style={{ textAlign: 'right', color: 'var(--paper-muted)' }}>
                  {formatINR(item.unitPrice)}
                </td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 600 }}>
                  {formatINR(item.unitPrice * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div
          style={{
            marginTop: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 7,
            fontSize: '0.85rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--paper-muted)' }}>Item Subtotal</span>
            <span className="mono">{formatINR(order.bill.subtotal)}</span>
          </div>
          {order.bill.discount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#b4480c' }}>
              <span>Promo Discount ({order.bill.couponCode})</span>
              <span className="mono">-{formatINR(order.bill.discount)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--paper-muted)' }}>GST (5%)</span>
            <span className="mono">{formatINR(order.bill.gstAmount)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--paper-muted)' }}>Delivery Fee</span>
            <span className="mono">
              {order.bill.deliveryFee === 0 ? 'Free' : formatINR(order.bill.deliveryFee)}
            </span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'var(--paper-muted)' }}>Platform Fee</span>
            <span className="mono">{formatINR(order.bill.platformFee)}</span>
          </div>
          <hr className="invoice-rule" style={{ margin: '10px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.08rem', fontWeight: 700 }}>
            <span>Grand Total</span>
            <span className="mono">{formatINR(order.bill.grandTotal)}</span>
          </div>
        </div>

        <div
          className="no-print"
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 10,
            marginTop: 24,
          }}
        >
          <button
            id="download-invoice-btn"
            type="button"
            onClick={handleDownloadTxt}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '10px 18px',
              borderRadius: 999,
              border: '1px solid rgba(24,18,14,0.18)',
              background: '#ffffff',
              color: '#18120e',
              fontSize: '0.84rem',
              fontWeight: 600,
            }}
          >
            <Download size={15} />
            Download TXT
          </button>
          <button
            id="print-invoice-btn"
            type="button"
            onClick={() => window.print()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '10px 18px',
              borderRadius: 999,
              background: '#18120e',
              color: '#faf7f2',
              fontSize: '0.84rem',
              fontWeight: 600,
            }}
          >
            <Printer size={15} />
            Print Invoice
          </button>
        </div>
      </div>
    </div>
  );
};
