import React, { useEffect, useState } from 'react';
import { AmbientEmberCanvas } from './components/AmbientEmberCanvas';
import { BagDrawer } from './components/BagDrawer';
import { InvoiceModal } from './components/InvoiceModal';
import { Navbar, type NavTab } from './components/Navbar';
import { PaymentModal } from './components/PaymentModal';
import type { Order } from './core/types';
import { EmberProvider, useEmber } from './state/EmberContext';
import { DiscoverView } from './views/DiscoverView';
import { InsightsView } from './views/InsightsView';
import { StudioView } from './views/StudioView';
import { TrackView } from './views/TrackView';

const EmberShell: React.FC = () => {
  const { toasts } = useEmber();

  const [activeTab, setActiveTab] = useState<NavTab>('discover');
  const [bagOpen, setBagOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [focusedOrderId, setFocusedOrderId] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab]);

  const handleProceedToPay = (notes: string) => {
    setCheckoutNotes(notes);
    setBagOpen(false);
    setPayOpen(true);
  };

  const handleOrderComplete = (order: Order) => {
    setPayOpen(false);
    setFocusedOrderId(order.id);
    setActiveTab('track');
  };

  return (
    <div className="app-shell">
      <AmbientEmberCanvas />

      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenBag={() => setBagOpen(true)}
      />

      {activeTab === 'discover' && <DiscoverView onOpenBag={() => setBagOpen(true)} />}
      {activeTab === 'track' && (
        <TrackView
          focusedOrderId={focusedOrderId}
          onOpenInvoice={(order) => setInvoiceOrder(order)}
          onOpenBag={() => setBagOpen(true)}
        />
      )}
      {activeTab === 'studio' && <StudioView />}
      {activeTab === 'insights' && <InsightsView />}

      <BagDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        onProceedToPay={handleProceedToPay}
      />

      <PaymentModal
        open={payOpen}
        notes={checkoutNotes}
        onClose={() => setPayOpen(false)}
        onOrderComplete={handleOrderComplete}
      />

      <InvoiceModal order={invoiceOrder} onClose={() => setInvoiceOrder(null)} />

      <div className="toast-region" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast-pill">
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
};

export function App() {
  return (
    <EmberProvider>
      <EmberShell />
    </EmberProvider>
  );
}

export default App;
