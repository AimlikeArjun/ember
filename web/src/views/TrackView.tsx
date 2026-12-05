import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Clock,
  FileText,
  MapPin,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react';
import { DeliveryMapCanvas } from '../components/DeliveryMapCanvas';
import { formatINR } from '../core/billing';
import { ORDER_STAGES, type Order } from '../core/types';
import { useEmber } from '../state/EmberContext';

interface TrackViewProps {
  focusedOrderId: string | null;
  onOpenInvoice: (order: Order) => void;
  onOpenBag: () => void;
}

type HistoryFilter = 'All' | 'Active' | 'Delivered' | 'Cancelled';

export const TrackView: React.FC<TrackViewProps> = ({
  focusedOrderId,
  onOpenInvoice,
  onOpenBag,
}) => {
  const { orders, advanceOrderStage, cancelOrder, reorder } = useEmber();
  const [selectedId, setSelectedId] = useState<string>(focusedOrderId ?? orders[0]?.id ?? '');
  const [filter, setFilter] = useState<HistoryFilter>('All');

  useEffect(() => {
    if (focusedOrderId) setSelectedId(focusedOrderId);
  }, [focusedOrderId]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedId) ?? orders[0] ?? null,
    [orders, selectedId],
  );

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (filter === 'Active') return o.status !== 'Delivered' && o.status !== 'Cancelled';
      if (filter === 'Delivered') return o.status === 'Delivered';
      if (filter === 'Cancelled') return o.status === 'Cancelled';
      return true;
    });
  }, [orders, filter]);

  const currentStageIndex = selectedOrder ? ORDER_STAGES.indexOf(selectedOrder.status) : -1;
  const isActive =
    selectedOrder && selectedOrder.status !== 'Delivered' && selectedOrder.status !== 'Cancelled';
  const canCancel =
    selectedOrder &&
    (selectedOrder.status === 'Confirmed' ||
      selectedOrder.status === 'Preparing' ||
      selectedOrder.status === 'Out for Delivery');

  return (
    <main className="page-container">
      <div className="section-header anim-enter" style={{ marginTop: 20 }}>
        <div>
          <h1 className="section-title">Live Delivery & Orders</h1>
          <p className="section-meta">
            Real-time courier tracking, instant cancellation refunds, and printable tax invoices
          </p>
        </div>
      </div>

      {!selectedOrder ? (
        <div className="panel-card" style={{ textAlign: 'center', padding: 56 }}>
          <p style={{ color: 'var(--ivory-muted)' }}>No orders placed yet.</p>
        </div>
      ) : (
        <div className="track-layout anim-enter stagger-1">
          {/* Live Route & Status Tracker */}
          <section className="panel-card" aria-label="Live order tracker">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
                marginBottom: 18,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="mono" style={{ fontSize: '0.84rem', color: 'var(--gold)' }}>
                    {selectedOrder.id}
                  </span>
                  <span
                    className={`status-tag ${
                      selectedOrder.status === 'Delivered'
                        ? 'is-delivered'
                        : selectedOrder.status === 'Cancelled'
                          ? 'is-cancelled'
                          : 'is-active'
                    }`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
                <h2 className="display-font" style={{ fontSize: '1.9rem', fontWeight: 600, marginTop: 4 }}>
                  {selectedOrder.restaurantName}
                </h2>
              </div>

              {isActive && (
                <div style={{ textAlign: 'right' }}>
                  <div className="mono" style={{ fontSize: '1.45rem', fontWeight: 600, color: 'var(--gold-bright)' }}>
                    {selectedOrder.etaMinutes} min
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ivory-muted)' }}>
                    Estimated arrival
                  </div>
                </div>
              )}
            </div>

            <div className="map-frame">
              <DeliveryMapCanvas
                status={selectedOrder.status}
                restaurantName={selectedOrder.restaurantName}
                courierName={selectedOrder.courierName}
              />
              <div className="map-overlay-badge">
                <MapPin size={14} color="var(--ember)" />
                <span>{selectedOrder.deliveryAddress}</span>
              </div>
            </div>

            {/* 5-Stage Pipeline */}
            {selectedOrder.status !== 'Cancelled' ? (
              <div className="stage-steps" aria-label="Order progress">
                {ORDER_STAGES.map((stage, idx) => {
                  const isDone = idx < currentStageIndex;
                  const isCurrent = idx === currentStageIndex;
                  return (
                    <div
                      key={stage}
                      className={`stage-step ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}
                    >
                      <div className="stage-bar">
                        <div className="stage-bar-fill" />
                      </div>
                      <span className="stage-label">{stage}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(226, 85, 54, 0.1)',
                  border: '1px solid rgba(226, 85, 54, 0.25)',
                  color: '#ff9a82',
                  fontSize: '0.86rem',
                  margin: '16px 0',
                }}
              >
                Order cancelled.{' '}
                {selectedOrder.paymentMethod !== 'Cash on Delivery' &&
                  `${formatINR(selectedOrder.bill.grandTotal)} credited back to Ember Wallet.`}
              </div>
            )}

            {/* Courier & Order Items Summary */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                background: 'var(--bg-base)',
                border: '1px solid var(--border-subtle)',
                marginBottom: 18,
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ivory-muted)' }}>
                  Courier Partner
                </div>
                <div style={{ fontWeight: 600, fontSize: '0.94rem', marginTop: 2 }}>
                  {selectedOrder.courierName}
                  <span className="mono" style={{ marginLeft: 10, fontSize: '0.8rem', color: 'var(--gold-bright)' }}>
                    <Star size={11} fill="var(--gold-bright)" style={{ display: 'inline', marginRight: 3 }} />
                    {selectedOrder.courierRating.toFixed(1)}
                  </span>
                </div>
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ivory-muted)' }}>
                  Total · {selectedOrder.paymentMethod}
                </div>
                <div className="mono" style={{ fontWeight: 600, color: 'var(--gold-bright)', fontSize: '1.05rem', marginTop: 2 }}>
                  {formatINR(selectedOrder.bill.grandTotal)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 22 }}>
              {selectedOrder.items.map((item) => (
                <div
                  key={item.menuItemId + item.name}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.86rem',
                    color: 'var(--ivory-soft)',
                  }}
                >
                  <span>
                    <span className="mono" style={{ color: 'var(--gold)', marginRight: 8 }}>
                      {item.quantity}×
                    </span>
                    {item.name}
                  </span>
                  <span className="mono">{formatINR(item.unitPrice * item.quantity)}</span>
                </div>
              ))}
            </div>

            {/* Action Bar */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {isActive && (
                <button
                  id="advance-stage-btn"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => advanceOrderStage(selectedOrder.id)}
                >
                  Advance Delivery Stage
                  <ChevronRight size={15} />
                </button>
              )}

              <button
                id="view-invoice-btn"
                type="button"
                className="btn btn-ivory btn-sm"
                onClick={() => onOpenInvoice(selectedOrder)}
              >
                <FileText size={14} />
                Tax Invoice
              </button>

              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  reorder(selectedOrder);
                  onOpenBag();
                }}
              >
                <RotateCcw size={14} />
                Reorder
              </button>

              {canCancel && (
                <button
                  id="cancel-order-btn"
                  type="button"
                  className="btn btn-danger btn-sm"
                  style={{ marginLeft: 'auto' }}
                  onClick={() => cancelOrder(selectedOrder.id)}
                >
                  <XCircle size={14} />
                  Cancel Order
                </button>
              )}
            </div>
          </section>

          {/* Order History Panel */}
          <aside className="panel-card" aria-label="Order history">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 className="display-font" style={{ fontSize: '1.55rem', fontWeight: 600 }}>
                Order History
              </h2>
              <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--ivory-muted)' }}>
                {filteredOrders.length} total
              </span>
            </div>

            <div className="pill-group" style={{ marginBottom: 16 }}>
              {(['All', 'Active', 'Delivered', 'Cancelled'] as HistoryFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`filter-pill ${filter === f ? 'is-active' : ''}`}
                  style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                  onClick={() => setFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 540, overflowY: 'auto' }}>
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  id={`order-history-${order.id}`}
                  className={`order-row-card ${selectedOrder.id === order.id ? 'is-selected' : ''}`}
                  onClick={() => setSelectedId(order.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setSelectedId(order.id);
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--gold)' }}>
                        {order.id}
                      </span>
                      <span
                        className={`status-tag ${
                          order.status === 'Delivered'
                            ? 'is-delivered'
                            : order.status === 'Cancelled'
                              ? 'is-cancelled'
                              : 'is-active'
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.94rem', marginTop: 4 }}>
                      {order.restaurantName}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ivory-muted)', marginTop: 2 }}>
                      <Clock size={11} style={{ display: 'inline', marginRight: 4 }} />
                      {new Date(order.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      · {order.items.reduce((a, b) => a + b.quantity, 0)} items
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div className="mono" style={{ fontWeight: 600, color: 'var(--ivory)' }}>
                      {formatINR(order.bill.grandTotal)}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--ivory-muted)', marginTop: 2 }}>
                      {order.paymentMethod}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
};
