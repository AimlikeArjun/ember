import React, { useMemo, useRef, useState } from 'react';
import { Clock, Flame, Minus, Plus, Search, Star, X } from 'lucide-react';
import { formatINR } from '../core/billing';
import { STUDIO_IMAGES } from '../data/images';
import { useEmber } from '../state/EmberContext';

interface DiscoverViewProps {
  onOpenBag: () => void;
}

type SortKey = 'rating' | 'eta' | 'fee';

export const DiscoverView: React.FC<DiscoverViewProps> = ({ onOpenBag }) => {
  const { restaurants, cart, addToCart, updateCartQty } = useEmber();

  const [query, setQuery] = useState('');
  const [cuisineFilter, setCuisineFilter] = useState<string>('All');
  const [vegOnly, setVegOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>('rating');
  const [selectedRestId, setSelectedRestId] = useState<string>(restaurants[0]?.id ?? '');
  const [menuCategory, setMenuCategory] = useState<string>('All');

  const menuRef = useRef<HTMLElement | null>(null);

  const cuisines = useMemo(() => {
    const unique = Array.from(new Set(restaurants.map((r) => r.cuisine)));
    return ['All', ...unique];
  }, [restaurants]);

  const filteredRestaurants = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = restaurants.filter((r) => {
      if (cuisineFilter !== 'All' && r.cuisine !== cuisineFilter) return false;
      if (!q) return true;
      const inRest =
        r.name.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q);
      const inMenu = r.menu.some(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.note.toLowerCase().includes(q),
      );
      return inRest || inMenu;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'eta') return a.etaMinutes - b.etaMinutes;
      return a.deliveryFee - b.deliveryFee;
    });
  }, [restaurants, cuisineFilter, query, sortBy]);

  const activeRestaurant = useMemo(() => {
    return (
      restaurants.find((r) => r.id === selectedRestId) ??
      filteredRestaurants[0] ??
      restaurants[0] ??
      null
    );
  }, [restaurants, selectedRestId, filteredRestaurants]);

  const menuCategories = useMemo(() => {
    if (!activeRestaurant) return ['All'];
    return ['All', ...Array.from(new Set(activeRestaurant.menu.map((m) => m.category)))];
  }, [activeRestaurant]);

  const visibleMenu = useMemo(() => {
    if (!activeRestaurant) return [];
    const q = query.trim().toLowerCase();
    return activeRestaurant.menu.filter((m) => {
      if (vegOnly && !m.vegetarian) return false;
      if (menuCategory !== 'All' && m.category !== menuCategory) return false;
      if (q) {
        const restMatches = activeRestaurant.name.toLowerCase().includes(q);
        if (!restMatches) {
          return (
            m.name.toLowerCase().includes(q) ||
            m.category.toLowerCase().includes(q) ||
            m.note.toLowerCase().includes(q)
          );
        }
      }
      return true;
    });
  }, [activeRestaurant, vegOnly, menuCategory, query]);

  const getCartQty = (menuItemId: string) =>
    cart.find((c) => c.menuItemId === menuItemId)?.quantity ?? 0;

  const handleSelectRestaurant = (id: string) => {
    setSelectedRestId(id);
    setMenuCategory('All');
    window.setTimeout(() => {
      menuRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <main className="page-container">
      {/* Editorial Obsidian Hero */}
      <section className="hero-banner anim-enter">
        <img
          src={STUDIO_IMAGES.hero}
          alt="Wood-fired artisan flatbread and saffron platter"
          className="hero-media"
        />
        <div className="hero-vignette" aria-hidden="true" />

        <div className="hero-content">
          <div className="hero-kicker">Wood-Fired · Late Night · Curated</div>
          <h1 className="hero-title">Fire-crafted kitchens, delivered warm.</h1>
          <p className="hero-sub">
            Small-batch restaurants, transparent GST billing, and live doorstep tracking.
          </p>

          <div className="hero-search-row">
            <Search size={17} color="var(--gold)" />
            <input
              id="discover-search-input"
              type="text"
              className="hero-search-input"
              placeholder="Search dishes, kitchens, or cuisines..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() =>
                menuRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            >
              Explore
            </button>
          </div>
        </div>

        <div className="hero-stats-strip">
          <div>
            <div className="hero-stat-val">{restaurants.length}</div>
            <div className="hero-stat-label">Kitchens</div>
          </div>
          <div>
            <div className="hero-stat-val">22m</div>
            <div className="hero-stat-label">Avg ETA</div>
          </div>
          <div>
            <div className="hero-stat-val">EMBER20</div>
            <div className="hero-stat-label">20% Off</div>
          </div>
        </div>
      </section>

      {/* Kitchens Discovery */}
      <div className="section-header anim-enter stagger-1">
        <div>
          <h2 className="section-title">Curated Kitchens</h2>
          <p className="section-meta">Select any house to browse its live menu</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            id="veg-filter-btn"
            type="button"
            className={`filter-pill ${vegOnly ? 'is-active' : ''}`}
            onClick={() => setVegOnly((v) => !v)}
          >
            Veg Only
          </button>
          <select
            id="sort-restaurants-select"
            aria-label="Sort kitchens"
            className="sort-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
          >
            <option value="rating">Top Rated</option>
            <option value="eta">Fastest ETA</option>
            <option value="fee">Lowest Delivery Fee</option>
          </select>
        </div>
      </div>

      <div className="filter-strip anim-enter stagger-2">
        <div className="pill-group">
          {cuisines.map((c) => (
            <button
              key={c}
              type="button"
              className={`filter-pill ${cuisineFilter === c ? 'is-active' : ''}`}
              onClick={() => setCuisineFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="restaurant-grid anim-enter stagger-3">
        {filteredRestaurants.map((rest) => {
          const isSelected = activeRestaurant?.id === rest.id;
          return (
            <button
              key={rest.id}
              id={`restaurant-card-${rest.id}`}
              type="button"
              className={`restaurant-card ${isSelected ? 'is-selected' : ''}`}
              onClick={() => handleSelectRestaurant(rest.id)}
            >
              <div className="restaurant-thumb-wrap">
                <img
                  src={STUDIO_IMAGES[rest.imageKey]}
                  alt={rest.name}
                  className="restaurant-thumb"
                  loading="lazy"
                />
                <div className="restaurant-thumb-fade" />
                <div className="restaurant-rating-tag">
                  <Star size={12} fill="var(--gold-bright)" color="var(--gold-bright)" />
                  {rest.rating.toFixed(1)}
                </div>
              </div>
              <div className="restaurant-body">
                <div className="restaurant-top">
                  <span className="restaurant-name">{rest.name}</span>
                  <span className="restaurant-eta">
                    <Clock size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: '-1px' }} />
                    {rest.etaMinutes}m
                  </span>
                </div>
                <div className="restaurant-sub">
                  <span>
                    {rest.cuisine} · {rest.area}
                  </span>
                  <span className="mono">{formatINR(rest.deliveryFee)} fee</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Kitchen Live Menu */}
      {activeRestaurant && (
        <section ref={menuRef} className="menu-panel anim-enter stagger-4" aria-label="Menu">
          <div className="menu-panel-head">
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.74rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.14em',
                  color: 'var(--gold)',
                  marginBottom: 6,
                }}
              >
                <Flame size={13} />
                {activeRestaurant.cuisine} · {activeRestaurant.area}
              </div>
              <h2 className="section-title">{activeRestaurant.name}</h2>
            </div>

            <div className="pill-group">
              {menuCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`filter-pill ${menuCategory === cat ? 'is-active' : ''}`}
                  onClick={() => setMenuCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {visibleMenu.length === 0 ? (
            <p style={{ color: 'var(--ivory-muted)', padding: '24px 0' }}>
              No dishes match the active filters in this kitchen.
            </p>
          ) : (
            <div className="dish-grid">
              {visibleMenu.map((dish) => {
                const qty = getCartQty(dish.id);
                return (
                  <article
                    key={dish.id}
                    className={`dish-card ${!dish.available ? 'is-unavailable' : ''}`}
                  >
                    <img
                      src={STUDIO_IMAGES[dish.imageKey]}
                      alt={dish.name}
                      className="dish-img"
                      loading="lazy"
                    />
                    <div className="dish-info">
                      <div>
                        <div className="dish-meta-row">
                          <span
                            className={`diet-dot ${dish.vegetarian ? 'is-veg' : 'is-nonveg'}`}
                            title={dish.vegetarian ? 'Vegetarian' : 'Non-Vegetarian'}
                          />
                          <span className="dish-cat">{dish.category}</span>
                        </div>
                        <h3 className="dish-name">{dish.name}</h3>
                        <p className="dish-note">{dish.note}</p>
                      </div>

                      <div className="dish-bottom">
                        <span className="dish-price">{formatINR(dish.price)}</span>

                        {!dish.available ? (
                          <span style={{ fontSize: '0.76rem', color: 'var(--ivory-dim)' }}>
                            Sold Out
                          </span>
                        ) : qty === 0 ? (
                          <button
                            id={`add-dish-${dish.id}`}
                            type="button"
                            className="btn btn-ivory btn-sm"
                            onClick={() => addToCart(activeRestaurant, dish)}
                          >
                            <Plus size={14} />
                            Add
                          </button>
                        ) : (
                          <div className="qty-stepper">
                            <button
                              type="button"
                              aria-label={`Remove one ${dish.name}`}
                              onClick={() => updateCartQty(dish.id, -1)}
                            >
                              <Minus size={13} />
                            </button>
                            <span>{qty}</span>
                            <button
                              type="button"
                              aria-label={`Add one ${dish.name}`}
                              onClick={() => updateCartQty(dish.id, 1)}
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {cart.length > 0 && (
            <div
              style={{
                marginTop: 26,
                paddingTop: 20,
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
              <button type="button" className="btn btn-primary" onClick={onOpenBag}>
                Review Bag & Checkout
              </button>
            </div>
          )}
        </section>
      )}
    </main>
  );
};
