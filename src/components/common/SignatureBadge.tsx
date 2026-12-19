'use client';

import { useEffect, useRef } from 'react';

interface SignatureBadgeProps {
  name?: string;
  project?: string;
  className?: string;
}

/**
 * Compact glitch signature badge (inspired by the ThoughtOS signature).
 */
export default function SignatureBadge({
  name = 'H3YSAM',
  project = 'STREMIOTV',
  className = '',
}: SignatureBadgeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let w = 0;
    let h = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      w = parent.clientWidth;
      h = parent.clientHeight;
      canvas.width = w;
      canvas.height = h;
    };

    const render = () => {
      ctx.clearRect(0, 0, w, h);
      if (Math.random() < 0.04) {
        const y = Math.random() * h;
        ctx.fillStyle = 'rgba(180, 180, 190, 0.06)';
        ctx.fillRect(0, y, w, 1);
      }
      if (Math.random() < 0.015) {
        const y = Math.random() * h;
        const x = Math.random() * Math.max(0, w - 40);
        ctx.fillStyle = 'rgba(229, 9, 20, 0.18)';
        ctx.fillRect(x, y, 28, 1);
      }
      animId = requestAnimationFrame(render);
    };

    resize();
    window.addEventListener('resize', resize);
    render();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div
      className={`relative inline-flex flex-col items-center justify-center overflow-hidden select-none sm:items-end ${className}`}
      aria-label={`Built by ${name}`}
    >
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" />

      <span
        className="sig-glitch-text relative z-[2] inline-block font-black uppercase leading-none tracking-[-0.03em] text-white/35"
        data-text={name}
        style={{
          fontFamily: "'Syne', 'Segoe UI', sans-serif",
          fontSize: 'clamp(22px, 3.2vw, 34px)',
          ['--sig-opacity' as string]: 0.35,
        }}
      >
        {name}
      </span>

      <div className="relative z-[2] mt-2 flex items-center gap-2 font-mono text-[9px] uppercase tracking-[0.35em] text-white/35">
        <span>{project}</span>
        <span className="h-1 w-1 rounded-full bg-[#e11d48] shadow-[0_0_8px_rgba(225,29,72,0.9)]" />
        <span>BUILT BY {name}</span>
      </div>

      <style>{`
        .sig-glitch-text {
          animation: sig-jitter-main 6.5s infinite ease-in-out;
        }
        .sig-glitch-text::before,
        .sig-glitch-text::after {
          content: attr(data-text);
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        .sig-glitch-text::before {
          color: #e11d48;
          opacity: 0;
          animation: sig-aberration-red 6.5s infinite;
        }
        .sig-glitch-text::after {
          color: #00d2ff;
          opacity: 0;
          animation: sig-aberration-cyan 6.5s infinite;
        }
        @keyframes sig-jitter-main {
          0%, 88%, 100% { transform: none; }
          89% { transform: skewX(-2deg) translateX(1px); }
          91% { transform: skewX(1.8deg) translateX(-1.2px); }
          92.5% { transform: skewX(-0.8deg) translateX(0.6px); }
          94% { transform: none; }
          96% { transform: translateY(0.8px); }
          97.5% { transform: none; }
        }
        @keyframes sig-aberration-red {
          0%, 88%, 100% { opacity: 0; transform: none; clip-path: polygon(0 0, 0 0, 0 0, 0 0); }
          89% { opacity: calc(var(--sig-opacity, 0.35) * 1.25); transform: translateX(-3px) translateY(-1px); clip-path: polygon(0 18%, 100% 18%, 100% 44%, 0 44%); }
          91% { opacity: calc(var(--sig-opacity, 0.35) * 1.25); transform: translateX(2.5px) translateY(1px); clip-path: polygon(0 58%, 100% 58%, 100% 82%, 0 82%); }
          93% { opacity: 0; transform: none; }
          96.5% { opacity: calc(var(--sig-opacity, 0.35) * 0.9); transform: translateX(-2px); clip-path: polygon(0 75%, 100% 75%, 100% 90%, 0 90%); }
          98% { opacity: 0; }
        }
        @keyframes sig-aberration-cyan {
          0%, 88%, 100% { opacity: 0; transform: none; clip-path: polygon(0 0, 0 0, 0 0, 0 0); }
          89% { opacity: calc(var(--sig-opacity, 0.35) * 1.1); transform: translateX(3px) translateY(1px); clip-path: polygon(0 35%, 100% 35%, 100% 55%, 0 55%); }
          91.5% { opacity: calc(var(--sig-opacity, 0.35) * 1.1); transform: translateX(-2.5px) translateY(-1px); clip-path: polygon(0 12%, 100% 12%, 100% 32%, 0 32%); }
          93% { opacity: 0; transform: none; }
          97% { opacity: calc(var(--sig-opacity, 0.35) * 0.8); transform: translateX(2px); clip-path: polygon(0 62%, 100% 62%, 100% 80%, 0 80%); }
          98.5% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
