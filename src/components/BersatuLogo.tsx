import { LOGO_IMAGE } from '../data/bersatuData';

interface BersatuLogoProps {
  size?: number;
  framed?: boolean;
  className?: string;
}

export function BersatuLogo({ size = 38, framed = false, className = '' }: BersatuLogoProps) {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none ${
        framed
          ? 'rounded-full bg-white p-1.5 shadow-[0_3px_0_rgba(1,24,52,0.45),0_8px_16px_rgba(0,0,0,0.22)] ring-1 ring-white/40'
          : ''
      } ${className}`}
      style={{
        width: framed ? size + 10 : size,
        height: framed ? size + 10 : size,
      }}
    >
      <img
        src={LOGO_IMAGE}
        alt="Logo BERSATU"
        className="w-full h-full object-contain block"
        draggable={false}
      />
    </span>
  );
}
