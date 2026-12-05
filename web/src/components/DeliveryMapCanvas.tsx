import React, { useEffect, useRef } from 'react';
import type { OrderStatus } from '../core/types';

interface DeliveryMapCanvasProps {
  status: OrderStatus;
  restaurantName: string;
  courierName: string;
}

function targetProgressFor(status: OrderStatus): number {
  switch (status) {
    case 'Confirmed':
      return 0.08;
    case 'Preparing':
      return 0.24;
    case 'Out for Delivery':
      return 0.64;
    case 'Arriving':
      return 0.89;
    case 'Delivered':
      return 1;
    case 'Cancelled':
      return 0.14;
  }
}

export const DeliveryMapCanvas: React.FC<DeliveryMapCanvasProps> = ({
  status,
  restaurantName,
  courierName,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progressRef = useRef(targetProgressFor(status));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let t = 0;

    const draw = () => {
      t += 0.03;
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      const target = targetProgressFor(status);
      progressRef.current += (target - progressRef.current) * 0.045;
      const p = progressRef.current;

      // Obsidian backdrop
      ctx.fillStyle = '#090706';
      ctx.fillRect(0, 0, w, h);

      // Subtle architectural road arteries (warm espresso brown)
      ctx.strokeStyle = 'rgba(72, 52, 37, 0.34)';
      ctx.lineWidth = 1.2;
      const streetsY = [0.22, 0.44, 0.66, 0.84];
      for (const sy of streetsY) {
        ctx.beginPath();
        ctx.moveTo(0, h * sy);
        ctx.bezierCurveTo(w * 0.35, h * (sy - 0.04), w * 0.65, h * (sy + 0.05), w, h * sy);
        ctx.stroke();
      }
      const streetsX = [0.16, 0.38, 0.61, 0.82];
      for (const sx of streetsX) {
        ctx.beginPath();
        ctx.moveTo(w * sx, 0);
        ctx.bezierCurveTo(w * (sx + 0.03), h * 0.4, w * (sx - 0.04), h * 0.72, w * sx, h);
        ctx.stroke();
      }

      // Route endpoints & quadratic Bezier curve
      const start = { x: w * 0.16, y: h * 0.72 };
      const ctrl = { x: w * 0.48, y: h * 0.14 };
      const end = { x: w * 0.84, y: h * 0.38 };

      const pointOnCurve = (u: number) => {
        const inv = 1 - u;
        return {
          x: inv * inv * start.x + 2 * inv * u * ctrl.x + u * u * end.x,
          y: inv * inv * start.y + 2 * inv * u * ctrl.y + u * u * end.y,
        };
      };

      // Base dashed remaining path
      ctx.save();
      ctx.strokeStyle = 'rgba(250, 246, 240, 0.16)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 7]);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, end.x, end.y);
      ctx.stroke();
      ctx.restore();

      // Active illuminated golden-ember traveled curve
      if (status !== 'Cancelled') {
        const routeGrad = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
        routeGrad.addColorStop(0, '#f26419');
        routeGrad.addColorStop(1, '#f2b84b');

        ctx.save();
        ctx.strokeStyle = routeGrad;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(242, 140, 40, 0.55)';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        const steps = 40;
        for (let i = 1; i <= steps; i++) {
          const u = (i / steps) * p;
          const pt = pointOnCurve(u);
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Kitchen origin node
      ctx.fillStyle = '#261b13';
      ctx.strokeStyle = '#f26419';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(start.x, start.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Destination home node
      ctx.fillStyle = '#261b13';
      ctx.strokeStyle = '#f2b84b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(end.x, end.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Labels
      ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#ded5ca';
      ctx.fillText(restaurantName, Math.max(12, start.x - 24), start.y + 24);
      ctx.fillText('Dropoff', end.x - 22, end.y - 16);

      // Moving Courier Beacon with subtle volumetric pulse
      const courierPt = pointOnCurve(p);
      if (status !== 'Cancelled') {
        const pulseRadius = 14 + Math.sin(t * 1.8) * 5;
        const glow = ctx.createRadialGradient(
          courierPt.x,
          courierPt.y,
          2,
          courierPt.x,
          courierPt.y,
          pulseRadius * 2.1,
        );
        glow.addColorStop(0, 'rgba(242, 184, 75, 0.52)');
        glow.addColorStop(0.5, 'rgba(242, 100, 25, 0.18)');
        glow.addColorStop(1, 'rgba(7, 6, 6, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(courierPt.x, courierPt.y, pulseRadius * 2.1, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#faf6f0';
        ctx.beginPath();
        ctx.arc(courierPt.x, courierPt.y, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f26419';
        ctx.beginPath();
        ctx.arc(courierPt.x, courierPt.y, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillStyle = '#fad17a';
        const firstName = courierName.split(' ')[0];
        if (p > 0.72) {
          ctx.fillText(firstName, courierPt.x - 42, courierPt.y + 22);
        } else {
          ctx.fillText(firstName, courierPt.x + 12, courierPt.y + 4);
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [status, restaurantName, courierName]);

  return <canvas ref={canvasRef} className="map-canvas" aria-label="Live delivery route map" />;
};
