import React from 'react';
import { BarChart3, Compass, MapPin, ShoppingBag, Store, Wallet } from 'lucide-react';
import { formatINR } from '../core/billing';
import { useEmber } from '../state/EmberContext';

export type NavTab = 'discover' | 'track' | 'studio' | 'insights';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenBag: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ activeTab, onSelectTab, onOpenBag }) => {
  const { cartCount, bill, walletBalance, orders, topUpWallet } = useEmber();
  const hasActiveOrder = orders.some(
    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled',
  );

  const tabs: { id: NavTab; label: string; icon: React.ReactNode; liveDot?: boolean }[] = [
    { id: 'discover', label: 'Discover', icon: <Compass size={15} /> },
    { id: 'track', label: 'Track', icon: <MapPin size={15} />, liveDot: hasActiveOrder },
    { id: 'studio', label: 'Studio', icon: <Store size={15} /> },
    { id: 'insights', label: 'Insights', icon: <BarChart3 size={15} /> },
  ];

  return (
    <header className="nav-wrap">
      <nav className="nav-bar" aria-label="Primary navigation">
        <button
          id="nav-brand-btn"
          type="button"
          className="brand-mark"
          onClick={() => onSelectTab('discover')}
        >
          <span className="brand-ember-dot" aria-hidden="true" />
          EMBER
        </button>

        <div className="nav-tabs" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              role="tab"
              aria-selected={activeTab === tab.id}
              type="button"
              className={`nav-tab ${activeTab === tab.id ? 'is-active' : ''}`}
              onClick={() => onSelectTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.liveDot && <span className="nav-live-dot" aria-label="Live order active" />}
            </button>
          ))}
        </div>

        <div className="nav-actions">
          <button
            id="wallet-topup-btn"
            type="button"
            className="wallet-chip mono"
            onClick={() => topUpWallet(1000)}
            title="Click to quick-add ₹1,000 to Ember Wallet"
          >
            <Wallet size={14} />
            <span>{formatINR(walletBalance)}</span>
          </button>

          <button
            id="open-bag-btn"
            type="button"
            className={`bag-trigger ${cartCount === 0 ? 'is-empty' : ''}`}
            onClick={onOpenBag}
          >
            <ShoppingBag size={16} />
            <span>{cartCount > 0 ? formatINR(bill.grandTotal) : 'Bag'}</span>
            {cartCount > 0 && <span className="bag-count mono">{cartCount}</span>}
          </button>
        </div>
      </nav>
    </header>
  );
};
