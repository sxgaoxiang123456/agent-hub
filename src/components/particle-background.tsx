'use client';

import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  opacity: number;
}

function parseHslToHsla(hsl: string, alpha: number): string {
  const match = hsl.match(/hsl\((\d+(?:\.\d+)?)\s+([\d.]+)%\s+([\d.]+)%\)/);
  if (!match) return `hsla(220 90% 60% / ${alpha})`;
  return `hsla(${match[1]} ${match[2]}% ${match[3]}% / ${alpha})`;
}

function createParticles(count: number, width: number, height: number): Particle[] {
  const particles: Particle[] = [];
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.4,
      radius: 1.5 + Math.random() * 2,
      opacity: 0.3 + Math.random() * 0.3,
    });
  }
  return particles;
}

export function ParticleBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let particles: Particle[] = [];
    let dpr = window.devicePixelRatio || 1;

    const getParticleCount = () => (window.innerWidth < 768 ? 20 : 60);

    const primaryColor = getComputedStyle(canvas).getPropertyValue('--color-primary-default').trim() || 'hsl(220 90% 60%)';

    function resize() {
      if (!container || !canvas || !ctx) return;
      const rect = container.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(getParticleCount(), rect.width, rect.height);
    }

    function animate() {
      if (!container || !ctx) return;
      const rect = container.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > rect.width) p.vx *= -1;
        if (p.y < 0 || p.y > rect.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = parseHslToHsla(primaryColor, p.opacity);
        ctx.fill();
      }

      animationId = requestAnimationFrame(animate);
    }

    const resizeObserver = new ResizeObserver(() => {
      resize();
    });
    resizeObserver.observe(container);

    resize();
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div ref={containerRef} className="absolute inset-0 z-0 pointer-events-none" aria-hidden="true">
      {/* 静态渐变背景：reduced-motion 时粒子不绘制，此层可见；正常时粒子覆盖此层 */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent" />
      <canvas ref={canvasRef} className="absolute inset-0 block" />
    </div>
  );
}
