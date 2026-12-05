import React, { useEffect, useRef } from 'react';

interface SmokePlume {
  x: number;
  y: number;
  radius: number;
  vx: number;
  vy: number;
  alpha: number;
  hueType: 'ember' | 'gold' | 'smoke';
  phase: number;
}

/**
 * Subtle 60fps atmospheric volumetric ember glow & soft rising charcoal-gold smoke drift.
 */
export const AmbientEmberCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const plumes: SmokePlume[] = Array.from({ length: 14 }, (_, i) => ({
      x: (i / 14) * width + (Math.random() - 0.5) * 180,
      y: Math.random() * height,
      radius: 140 + Math.random() * 210,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -(0.12 + Math.random() * 0.24),
      alpha: i % 3 === 0 ? 0.055 : i % 3 === 1 ? 0.042 : 0.06,
      hueType: i % 3 === 0 ? 'ember' : i % 3 === 1 ? 'gold' : 'smoke',
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 0.008;
      ctx.clearRect(0, 0, width, height);

      // Slow breathing warm aura pools in deep obsidian corners
      const g1 = ctx.createRadialGradient(
        width * 0.82 + Math.sin(tick) * 45,
        height * 0.14 + Math.cos(tick * 0.8) * 30,
        10,
        width * 0.82,
        height * 0.14,
        Math.max(width, height) * 0.48,
      );
      g1.addColorStop(0, 'rgba(242, 100, 25, 0.11)');
      g1.addColorStop(0.45, 'rgba(130, 56, 18, 0.05)');
      g1.addColorStop(1, 'rgba(7, 6, 6, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const g2 = ctx.createRadialGradient(
        width * 0.16 + Math.cos(tick * 0.7) * 38,
        height * 0.78 + Math.sin(tick * 0.6) * 28,
        10,
        width * 0.16,
        height * 0.78,
        Math.max(width, height) * 0.42,
      );
      g2.addColorStop(0, 'rgba(242, 184, 75, 0.08)');
      g2.addColorStop(0.5, 'rgba(62, 38, 22, 0.05)');
      g2.addColorStop(1, 'rgba(7, 6, 6, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Drifting translucent smoke & warm light wisps
      for (const p of plumes) {
        if (!reducedMotion) {
          p.x += p.vx + Math.sin(tick + p.phase) * 0.18;
          p.y += p.vy;
          if (p.y < -p.radius) {
            p.y = height + p.radius * 0.8;
            p.x = Math.random() * width;
          }
          if (p.x < -p.radius) p.x = width + p.radius;
          if (p.x > width + p.radius) p.x = -p.radius;
        }

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius);
        if (p.hueType === 'ember') {
          grad.addColorStop(0, `rgba(242, 100, 25, ${p.alpha})`);
          grad.addColorStop(0.55, `rgba(110, 48, 20, ${p.alpha * 0.45})`);
          grad.addColorStop(1, 'rgba(7, 6, 6, 0)');
        } else if (p.hueType === 'gold') {
          grad.addColorStop(0, `rgba(242, 184, 75, ${p.alpha})`);
          grad.addColorStop(0.5, `rgba(92, 62, 28, ${p.alpha * 0.35})`);
          grad.addColorStop(1, 'rgba(7, 6, 6, 0)');
        } else {
          grad.addColorStop(0, `rgba(74, 52, 38, ${p.alpha})`);
          grad.addColorStop(0.6, `rgba(38, 27, 20, ${p.alpha * 0.4})`);
          grad.addColorStop(1, 'rgba(7, 6, 6, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="ambient-canvas" aria-hidden="true" />;
};
