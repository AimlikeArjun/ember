import React, { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import type { ImageKey } from '../core/types';
import { COVER_OPTIONS, STUDIO_IMAGES } from '../data/images';
import { useEmber } from '../state/EmberContext';

export const StudioView: React.FC = () => {
  const {
    restaurants,
    priceUndoStack,
    addRestaurant,
    addMenuItem,
    updateItemPrice,
    bulkAdjustPrices,
    undoLastPriceChange,
    toggleItemAvailability,
    deleteMenuItem,
  } = useEmber();

  const [selectedRestId, setSelectedRestId] = useState<string>(restaurants[0]?.id ?? '');
  const [showAddRest, setShowAddRest] = useState(false);
  const [showAddDish, setShowAddDish] = useState(false);

  // Add Restaurant form state
  const [restName, setRestName] = useState('');
  const [restCuisine, setRestCuisine] = useState('');
  const [restArea, setRestArea] = useState('');
  const [restEta, setRestEta] = useState('25');
  const [restFee, setRestFee] = useState('40');
  const [restCover, setRestCover] = useState<ImageKey>('charcoal');

  // Add Menu Item form state
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState('Signatures');
  const [dishNote, setDishNote] = useState('');
  const [dishPrice, setDishPrice] = useState('480');
  const [dishVeg, setDishVeg] = useState(true);
  const [dishImage, setDishImage] = useState<ImageKey>('biryani');

  // Inline price drafts
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const activeRest = useMemo(
    () => restaurants.find((r) => r.id === selectedRestId) ?? restaurants[0] ?? null,
    [restaurants, selectedRestId],
  );

  const handleCreateRestaurant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restName.trim()) return;
    const created = addRestaurant({
      name: restName,
      cuisine: restCuisine,
      area: restArea,
      etaMinutes: Number(restEta) || 25,
      deliveryFee: Number(restFee) || 40,
      imageKey: restCover,
    });
    setSelectedRestId(created.id);
    setRestName('');
    setRestCuisine('');
    setRestArea('');
    setShowAddRest(false);
  };

  const handleCreateDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRest || !dishName.trim()) return;
    addMenuItem(activeRest.id, {
      name: dishName,
      category: dishCategory,
      note: dishNote,
      price: Number(dishPrice) || 350,
      vegetarian: dishVeg,
      imageKey: dishImage,
    });
    setDishName('');
    setDishNote('');
    setShowAddDish(false);
  };

  const commitInlinePrice = (menuItemId: string) => {
    if (!activeRest) return;
    const draft = priceDrafts[menuItemId];
    if (draft === undefined) return;
    const parsed = Number(draft);
    if (!Number.isNaN(parsed) && parsed >= 10) {
      updateItemPrice(activeRest.id, menuItemId, parsed);
    }
    setPriceDrafts((prev) => {
      const next = { ...prev };
      delete next[menuItemId];
      return next;
    });
  };

  return (
    <main className="page-container">
      <div className="section-header anim-enter" style={{ marginTop: 20 }}>
        <div>
          <h1 className="section-title">Restaurant Studio</h1>
          <p className="section-meta">
            Add kitchens, curate menus, and update live pricing with instant catalog sync
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {priceUndoStack.length > 0 && (
            <button
              id="undo-price-btn"
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={undoLastPriceChange}
            >
              <RotateCcw size={14} />
              Undo Price ({priceUndoStack.length})
            </button>
          )}
          <button
            id="open-add-restaurant-btn"
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowAddRest(true)}
          >
            <Plus size={15} />
            Add Kitchen
          </button>
        </div>
      </div>

      <div className="studio-layout anim-enter stagger-1">
        {/* Left Kitchen Rail */}
        <aside className="panel-card" style={{ padding: 18 }}>
          <div className="field-label" style={{ marginBottom: 12 }}>
            Active Kitchens ({restaurants.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {restaurants.map((r) => (
              <button
                key={r.id}
                id={`studio-select-${r.id}`}
                type="button"
                className={`studio-rest-item ${activeRest?.id === r.id ? 'is-selected' : ''}`}
                onClick={() => setSelectedRestId(r.id)}
              >
                <img
                  src={STUDIO_IMAGES[r.imageKey]}
                  alt={r.name}
                  style={{ width: 46, height: 46, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.92rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {r.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--ivory-muted)' }}>
                    {r.menu.length} {r.menu.length === 1 ? 'dish' : 'dishes'} · {r.area}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>

        {/* Right Menu & Pricing Workspace */}
        {activeRest && (
          <section className="panel-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 14,
                paddingBottom: 20,
                borderBottom: '1px solid var(--border-subtle)',
                flexWrap: 'wrap',
              }}
            >
              <div>
                <h2 className="display-font" style={{ fontSize: '1.85rem', fontWeight: 600 }}>
                  {activeRest.name}
                </h2>
                <p style={{ fontSize: '0.82rem', color: 'var(--ivory-muted)' }}>
                  {activeRest.cuisine} · {activeRest.etaMinutes} min ETA · ₹{activeRest.deliveryFee}{' '}
                  delivery
                </p>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm mono"
                  onClick={() => bulkAdjustPrices(activeRest.id, -5)}
                >
                  -5% All
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm mono"
                  onClick={() => bulkAdjustPrices(activeRest.id, 5)}
                >
                  +5% All
                </button>
                <button
                  id="toggle-add-dish-btn"
                  type="button"
                  className="btn btn-ivory btn-sm"
                  onClick={() => setShowAddDish((v) => !v)}
                >
                  <Plus size={14} />
                  Add Dish
                </button>
              </div>
            </div>

            {showAddDish && (
              <form
                onSubmit={handleCreateDish}
                style={{
                  marginTop: 20,
                  padding: 18,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-warm)',
                  display: 'grid',
                  gap: 12,
                }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 140px 110px', gap: 10 }}>
                  <div>
                    <label className="field-label" htmlFor="new-dish-name">
                      Dish Name
                    </label>
                    <input
                      id="new-dish-name"
                      className="field-input"
                      placeholder="Smoked Lamb Chops"
                      value={dishName}
                      onChange={(e) => setDishName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="new-dish-cat">
                      Category
                    </label>
                    <input
                      id="new-dish-cat"
                      className="field-input"
                      value={dishCategory}
                      onChange={(e) => setDishCategory(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="new-dish-price">
                      Price (₹)
                    </label>
                    <input
                      id="new-dish-price"
                      type="number"
                      min={10}
                      className="field-input mono"
                      value={dishPrice}
                      onChange={(e) => setDishPrice(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 150px 120px', gap: 10, alignItems: 'end' }}>
                  <div>
                    <label className="field-label" htmlFor="new-dish-note">
                      Short Tasting Note
                    </label>
                    <input
                      id="new-dish-note"
                      className="field-input"
                      placeholder="Charred crust, saffron butter"
                      value={dishNote}
                      onChange={(e) => setDishNote(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="new-dish-img">
                      Visual Style
                    </label>
                    <select
                      id="new-dish-img"
                      className="field-input"
                      value={dishImage}
                      onChange={(e) => setDishImage(e.target.value as ImageKey)}
                    >
                      {COVER_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    className={`filter-pill ${dishVeg ? 'is-active' : ''}`}
                    style={{ height: 40 }}
                    onClick={() => setDishVeg((v) => !v)}
                  >
                    {dishVeg ? 'Veg' : 'Non-Veg'}
                  </button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setShowAddDish(false)}
                  >
                    Cancel
                  </button>
                  <button id="save-new-dish-btn" type="submit" className="btn btn-primary btn-sm">
                    Save Dish
                  </button>
                </div>
              </form>
            )}

            {/* Menu List with Live Inline Price Editing */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 20 }}>
              {activeRest.menu.length === 0 ? (
                <p style={{ color: 'var(--ivory-muted)', padding: '28px 0', textAlign: 'center' }}>
                  No dishes yet. Click “Add Dish” above to build this menu.
                </p>
              ) : (
                activeRest.menu.map((item) => {
                  const draft = priceDrafts[item.id];
                  const isDirty = draft !== undefined && Number(draft) !== item.price;
                  return (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 14,
                        padding: '12px 16px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--bg-base)',
                        border: '1px solid var(--border-subtle)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <img
                          src={STUDIO_IMAGES[item.imageKey]}
                          alt={item.name}
                          style={{ width: 48, height: 44, borderRadius: 8, objectFit: 'cover' }}
                        />
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span
                              className={`diet-dot ${item.vegetarian ? 'is-veg' : 'is-nonveg'}`}
                            />
                            <span style={{ fontWeight: 600, fontSize: '0.94rem' }}>
                              {item.name}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--ivory-muted)' }}>
                            {item.category} · {item.note}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <span style={{ fontSize: '0.82rem', color: 'var(--ivory-muted)' }}>₹</span>
                          <input
                            id={`price-input-${item.id}`}
                            aria-label={`Price for ${item.name}`}
                            type="number"
                            min={10}
                            className="price-inline-input"
                            value={draft ?? String(item.price)}
                            onChange={(e) =>
                              setPriceDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                            }
                            onBlur={() => commitInlinePrice(item.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitInlinePrice(item.id);
                            }}
                          />
                          {isDirty && (
                            <button
                              type="button"
                              className="icon-btn"
                              style={{ width: 30, height: 30, background: 'var(--ember)', color: '#fff' }}
                              onClick={() => commitInlinePrice(item.id)}
                              aria-label="Save price"
                            >
                              <Check size={14} />
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          className={`filter-pill ${item.available ? 'is-active' : ''}`}
                          style={{ padding: '6px 12px', fontSize: '0.75rem' }}
                          onClick={() => toggleItemAvailability(activeRest.id, item.id)}
                        >
                          {item.available ? 'Live' : 'Paused'}
                        </button>

                        <button
                          type="button"
                          className="icon-btn"
                          style={{ width: 32, height: 32 }}
                          onClick={() => deleteMenuItem(activeRest.id, item.id)}
                          aria-label={`Delete ${item.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}
      </div>

      {/* Add Restaurant Modal */}
      {showAddRest && (
        <div
          className="overlay-backdrop is-centered"
          role="dialog"
          aria-modal="true"
          aria-label="Add New Kitchen"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddRest(false);
          }}
        >
          <form className="modal-card" onSubmit={handleCreateRestaurant}>
            <div className="modal-header">
              <h2 className="display-font" style={{ fontSize: '1.6rem', fontWeight: 600 }}>
                Add New Kitchen
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowAddRest(false)}
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>
            <div className="modal-body">
              <div>
                <label className="field-label" htmlFor="new-rest-name">
                  Kitchen Name
                </label>
                <input
                  id="new-rest-name"
                  className="field-input"
                  placeholder="Copper Hearth"
                  value={restName}
                  onChange={(e) => setRestName(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="field-label" htmlFor="new-rest-cuisine">
                    Cuisine
                  </label>
                  <input
                    id="new-rest-cuisine"
                    className="field-input"
                    placeholder="Smokehouse"
                    value={restCuisine}
                    onChange={(e) => setRestCuisine(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="new-rest-area">
                    Neighborhood
                  </label>
                  <input
                    id="new-rest-area"
                    className="field-input"
                    placeholder="Indiranagar"
                    value={restArea}
                    onChange={(e) => setRestArea(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="field-label" htmlFor="new-rest-eta">
                    Avg ETA (min)
                  </label>
                  <input
                    id="new-rest-eta"
                    type="number"
                    min={10}
                    className="field-input mono"
                    value={restEta}
                    onChange={(e) => setRestEta(e.target.value)}
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="new-rest-fee">
                    Delivery Fee (₹)
                  </label>
                  <input
                    id="new-rest-fee"
                    type="number"
                    min={0}
                    className="field-input mono"
                    value={restFee}
                    onChange={(e) => setRestFee(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <span className="field-label">Cover Photography</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {COVER_OPTIONS.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setRestCover(opt.key)}
                      style={{
                        borderRadius: 10,
                        overflow: 'hidden',
                        border:
                          restCover === opt.key
                            ? '2px solid var(--gold)'
                            : '1px solid var(--border-subtle)',
                        position: 'relative',
                        aspectRatio: '4/3',
                      }}
                    >
                      <img
                        src={STUDIO_IMAGES[opt.key]}
                        alt={opt.label}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowAddRest(false)}
                >
                  Cancel
                </button>
                <button id="submit-new-restaurant-btn" type="submit" className="btn btn-primary btn-sm">
                  Create Kitchen
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
