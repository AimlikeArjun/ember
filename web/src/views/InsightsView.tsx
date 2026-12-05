import React, { useMemo } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import {
  buildSalesCsv,
  computeRestaurantRevenue,
  computeSalesReport,
  computeTopDishes,
} from '../core/analytics';
import { formatINR } from '../core/billing';
import { useEmber } from '../state/EmberContext';

export const InsightsView: React.FC = () => {
  const { restaurants, orders, resetDemoData, pushToast } = useEmber();

  const sales = useMemo(() => computeSalesReport(orders), [orders]);
  const restaurantRevenue = useMemo(
    () => computeRestaurantRevenue(restaurants, orders),
    [restaurants, orders],
  );
  const topDishes = useMemo(() => computeTopDishes(orders), [orders]);

  const handleExportCsv = () => {
    const csv = buildSalesCsv(orders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ember_sales_report.csv';
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported ember_sales_report.csv');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ sales, restaurantRevenue, topDishes, orders }, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ember_insights.json';
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported ember_insights.json');
  };

  // Custom SVG Area Chart Geometry
  const chartWidth = 540;
  const chartHeight = 200;
  const padX = 28;
  const padY = 22;
  const series = sales.dailySeries;
  const maxVal = Math.max(100, ...series.map((d) => d.revenue));

  const points = series.map((d, idx) => {
    const x =
      series.length === 1
        ? chartWidth / 2
        : padX + (idx / (series.length - 1)) * (chartWidth - padX * 2);
    const y = chartHeight - padY - (d.revenue / maxVal) * (chartHeight - padY * 2 - 12);
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${chartHeight - padY} L ${points[0].x.toFixed(1)} ${chartHeight - padY} Z`
      : '';

  return (
    <main className="page-container">
      <div className="section-header anim-enter" style={{ marginTop: 20 }}>
        <div>
          <h1 className="section-title">Sales & Revenue Insights</h1>
          <p className="section-meta">Live billing aggregates, GST ledger, and kitchen performance</p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            id="export-csv-btn"
            type="button"
            className="btn btn-ivory btn-sm"
            onClick={handleExportCsv}
          >
            <Download size={14} />
            Export CSV
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleExportJson}>
            JSON
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={resetDemoData}
            title="Restore default catalog and sample orders"
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="kpi-strip anim-enter stagger-1" aria-label="Key metrics">
        <div className="kpi-tile">
          <div className="kpi-label">Net Revenue</div>
          <div className="kpi-value">{formatINR(sales.netRevenue)}</div>
          <div className="kpi-foot">{sales.completedOrders + sales.activeOrders} fulfilled orders</div>
        </div>
        <div className="kpi-tile">
          <div className="kpi-label">Gross Food Sales</div>
          <div className="kpi-value">{formatINR(sales.grossSales)}</div>
          <div className="kpi-foot">-{formatINR(sales.totalDiscounts)} promo savings</div>
        </div>
        <div className="kpi-tile">
          <div className="kpi-label">GST Collected (5%)</div>
          <div className="kpi-value">{formatINR(sales.totalGst)}</div>
          <div className="kpi-foot">Tax-compliant ledger</div>
        </div>
        <div className="kpi-tile">
          <div className="kpi-label">Avg Order Value</div>
          <div className="kpi-value">{formatINR(sales.averageOrderValue)}</div>
          <div className="kpi-foot">{sales.cancelledOrders} cancelled total</div>
        </div>
      </section>

      <div className="insights-grid anim-enter stagger-2">
        {/* Sales Trend Chart + Top Dishes */}
        <section className="panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
            <h2 className="display-font" style={{ fontSize: '1.6rem', fontWeight: 600 }}>
              Revenue Trajectory
            </h2>
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--gold)' }}>
              Recent sessions
            </span>
          </div>

          <div
            style={{
              background: 'var(--bg-base)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-subtle)',
              padding: '12px 10px 6px',
              marginBottom: 24,
            }}
          >
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ width: '100%', height: 'auto', display: 'block' }}>
              <defs>
                <linearGradient id="emberAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f26419" stopOpacity="0.34" />
                  <stop offset="65%" stopColor="#f2b84b" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="#070606" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="emberStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#f26419" />
                  <stop offset="100%" stopColor="#f2b84b" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75].map((ratio) => {
                const y = padY + ratio * (chartHeight - padY * 2);
                return (
                  <line
                    key={ratio}
                    x1={padX}
                    x2={chartWidth - padX}
                    y1={y}
                    y2={y}
                    stroke="rgba(250,246,240,0.06)"
                    strokeDasharray="4 5"
                  />
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#emberAreaGrad)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="url(#emberStrokeGrad)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {points.map((pt) => (
                <g key={pt.label}>
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill="#faf6f0" stroke="#f26419" strokeWidth="2" />
                  <text
                    x={pt.x}
                    y={pt.y - 11}
                    textAnchor="middle"
                    fill="#fad17a"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    ₹{Math.round(pt.revenue)}
                  </text>
                  <text
                    x={pt.x}
                    y={chartHeight - 5}
                    textAnchor="middle"
                    fill="#9a8e82"
                    fontSize="10"
                    fontFamily="Plus Jakarta Sans, sans-serif"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <h3 className="display-font" style={{ fontSize: '1.38rem', fontWeight: 600, marginBottom: 14 }}>
            Top Performing Dishes
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {topDishes.map((dish, idx) => (
              <div
                key={dish.name + dish.restaurantName}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="mono" style={{ color: 'var(--gold)', fontSize: '0.78rem' }}>
                    0{idx + 1}
                  </span>
                  <div>
                    <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{dish.name}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ivory-muted)' }}>
                      {dish.restaurantName} · {dish.unitsSold} sold
                    </div>
                  </div>
                </div>
                <span className="mono" style={{ fontWeight: 600, color: 'var(--gold-bright)' }}>
                  {formatINR(dish.revenue)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Restaurant Revenue Leaderboard */}
        <section className="panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 18 }}>
            <h2 className="display-font" style={{ fontSize: '1.6rem', fontWeight: 600 }}>
              Kitchen Revenue Share
            </h2>
            <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--ivory-muted)' }}>
              {restaurantRevenue.length} houses
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {restaurantRevenue.map((row) => (
              <div
                key={row.restaurantId}
                style={{
                  padding: '14px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-base)',
                  border: '1px solid var(--border-subtle)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.96rem' }}>{row.restaurantName}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--ivory-muted)' }}>
                      {row.cuisine} · {row.orderCount} {row.orderCount === 1 ? 'order' : 'orders'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="mono" style={{ fontWeight: 600, color: 'var(--gold-bright)' }}>
                      {formatINR(row.totalRevenue)}
                    </div>
                    <div className="mono" style={{ fontSize: '0.74rem', color: 'var(--ivory-muted)' }}>
                      {row.revenueSharePercent.toFixed(1)}%
                    </div>
                  </div>
                </div>
                <div className="rev-bar-track">
                  <div
                    className="rev-bar-fill"
                    style={{ width: `${Math.max(2, row.revenueSharePercent)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
};
