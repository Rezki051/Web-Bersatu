import React, { useRef, useState } from 'react';

interface Tilt3DCardProps {
  children: React.ReactNode;
  className?: string;
  intensity?: number;
  variant?: 'ivory' | 'navy';
  onClick?: () => void;
}

export function Tilt3DCard({
  children,
  className = '',
  intensity = 8,
  variant = 'ivory',
  onClick,
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * intensity * 2;
    const rx = -(py - 0.5) * intensity * 2;
    setTilt({
      rx,
      ry,
      gx: px * 100,
      gy: py * 100,
      hovered: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });
  };

  const baseClass = variant === 'navy' ? 'card-3d-navy' : 'card-3d';

  return (
    <div className="stage-3d h-full">
      <div
        ref={cardRef}
        onClick={onClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={`${baseClass} preserve-3d relative overflow-hidden h-full ${className}`}
        style={{
          transform: tilt.hovered
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-5px)`
            : 'rotateX(0deg) rotateY(0deg) translateY(0px)',
          transition: tilt.hovered
            ? 'transform 0.08s ease-out, box-shadow 0.25s ease'
            : 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.35s ease',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{
            opacity: tilt.hovered ? 1 : 0,
            background:
              variant === 'navy'
                ? `radial-gradient(circle 280px at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.16), transparent 70%)`
                : `radial-gradient(circle 260px at ${tilt.gx}% ${tilt.gy}%, rgba(240,175,16,0.14), transparent 70%)`,
          }}
        />
        <div className="relative z-10 h-full">{children}</div>
      </div>
    </div>
  );
}
