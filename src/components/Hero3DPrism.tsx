import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  BatteryFull,
  Eye,
  Lock,
  Menu,
  Search,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { GALLERY_ITEMS, HERO_IMAGE } from '../data/bersatuData';
import type { PublicPage } from '../types/bersatu';
import { BersatuLogo } from './BersatuLogo';

interface Hero3DPrismProps {
  onNavigate?: (page: PublicPage) => void;
}

export function Hero3DPrism({ onNavigate }: Hero3DPrismProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [rot, setRot] = useState({ rx: 6, ry: -12, gx: 30, gy: 25, hovered: false });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setRot({
      rx: (0.5 - py) * 18,
      ry: (px - 0.5) * 24,
      gx: px * 100,
      gy: py * 100,
      hovered: true,
    });
  };

  const onLeave = () =>
    setRot({ rx: 6, ry: -12, gx: 30, gy: 25, hovered: false });

  const istiqlal = GALLERY_ITEMS[0];

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      initial={{ opacity: 0, y: 26, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.75, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      className="stage-3d relative flex items-center justify-center lg:justify-end py-3 select-none"
    >
      {/* Ambient Halo Glow Behind 3D Phone */}
      <div
        aria-hidden="true"
        className="absolute w-[310px] h-[440px] rounded-full bg-gradient-to-tr from-[#048797]/40 via-[#2F74C0]/30 to-[#F0AF10]/30 blur-3xl pointer-events-none"
      />

      {/* 3D Floating & Tilted Smartphone Assembly */}
      <div
        className="preserve-3d relative animate-float-3d"
        style={{
          transform: `rotateX(${rot.rx.toFixed(2)}deg) rotateY(${rot.ry.toFixed(2)}deg)`,
          transition: rot.hovered
            ? 'transform 0.09s ease-out'
            : 'transform 0.55s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* 3D Extruded Phone Thickness Backplate (simulates real physical side wall depth) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-[44px] bg-gradient-to-br from-[#3C5878] via-[#1C3350] to-[#0A1728]"
          style={{
            transform: 'translateZ(-14px) translateX(7px) translateY(7px)',
            boxShadow: '0 28px 60px rgba(0, 10, 26, 0.65)',
          }}
        />

        {/* Side Hardware Buttons (Left: Volume, Right: Power) */}
        <div
          aria-hidden="true"
          className="absolute -left-[4px] top-[108px] w-[4px] h-[34px] rounded-l-sm bg-gradient-to-b from-[#7E96B5] to-[#344A66]"
          style={{ transform: 'translateZ(-4px)' }}
        />
        <div
          aria-hidden="true"
          className="absolute -left-[4px] top-[152px] w-[4px] h-[34px] rounded-l-sm bg-gradient-to-b from-[#7E96B5] to-[#344A66]"
          style={{ transform: 'translateZ(-4px)' }}
        />
        <div
          aria-hidden="true"
          className="absolute -right-[4px] top-[128px] w-[4px] h-[52px] rounded-r-sm bg-gradient-to-b from-[#7E96B5] to-[#344A66]"
          style={{ transform: 'translateZ(-4px)' }}
        />

        {/* Main 3D Phone Chassis */}
        <div
          className="preserve-3d relative w-[294px] sm:w-[308px] rounded-[44px] p-[11px] bg-gradient-to-b from-[#667D9B] via-[#273B55] to-[#111E30] border border-white/30"
          style={{
            boxShadow:
              '0 10px 0 #0D1C31, 0 26px 55px -10px rgba(0, 12, 30, 0.72), inset 0 2px 3px rgba(255,255,255,0.45)',
          }}
        >
          {/* Inner Black Glass Bezel */}
          <div className="relative rounded-[34px] bg-[#0B121D] p-[5px] overflow-hidden ring-1 ring-black/60">
            {/* Screen Viewport */}
            <div className="relative rounded-[29px] bg-[#F8F7F4] text-[#182135] overflow-hidden flex flex-col">
              {/* Phone Status Bar + Dynamic Island */}
              <div className="bg-[#012247] text-white px-4 pt-2 pb-1.5 flex items-center justify-between text-[10px] font-semibold">
                <span className="font-mono-num">09:41</span>
                <div
                  aria-hidden="true"
                  className="w-[74px] h-[18px] rounded-full bg-black flex items-center justify-end px-2 shadow-inner"
                >
                  <span className="w-2 h-2 rounded-full bg-[#143054] ring-1 ring-white/15" />
                </div>
                <div className="flex items-center gap-1 text-white/90">
                  <Wifi className="w-2.5 h-2.5" />
                  <BatteryFull className="w-3 h-3" />
                </div>
              </div>

              {/* Mobile Browser URL Bar */}
              <div className="bg-[#01264F] px-3 pb-2 pt-0.5 border-b border-white/10">
                <div className="flex items-center justify-center gap-1.5 rounded-full bg-white/12 border border-white/15 px-2.5 py-1 text-[10px] text-white/90 font-medium">
                  <Lock className="w-2.5 h-2.5 text-[#66E28F] shrink-0" />
                  <span className="truncate">bersatu.kaltara.go.id</span>
                </div>
              </div>

              {/* BERSATU Website Navbar Inside Phone */}
              <div className="bg-[#023976] text-white px-3 py-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <BersatuLogo size={20} framed />
                  <div className="leading-none">
                    <span className="block font-display text-[11px] font-bold tracking-tight">
                      BERSATU
                    </span>
                    <span className="block text-[7.5px] text-white/70">
                      Portal EWS Kaltara
                    </span>
                  </div>
                </div>
                <Menu className="w-3.5 h-3.5 text-white/85" />
              </div>

              {/* BERSATU Website Mini Hero Inside Phone */}
              <div className="relative bg-[#01264F] text-white px-3.5 pt-3.5 pb-4 overflow-hidden">
                <img
                  src={HERO_IMAGE}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover opacity-25"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-[#023976]/95 via-[#01264F]/92 to-[#04475B]/90"
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <p className="text-[8px] font-bold uppercase tracking-widest text-[#FFD354] m-0">
                      EWS Kerukunan &middot; Kaltara
                    </p>
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#188830]/25 border border-[#66E28F]/40 px-1.5 py-0.5 text-[7.5px] font-bold text-[#8FF5B0] whitespace-nowrap">
                      Status: Kondusif
                    </span>
                  </div>
                  <p className="font-display text-[13.5px] font-bold leading-tight text-white m-0 mb-1.5">
                    BERSATU. BERSAMA SALING JAGA TOLERANSI UMAT.
                  </p>
                  <p className="text-[9px] text-white/80 leading-snug m-0 mb-2.5">
                    Merajut harmoni &amp; menjaga kedamaian di beranda batas NKRI.
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigate?.('lapor')}
                      className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-b from-[#FFC933] to-[#F0AF10] text-[#012147] text-[9px] font-bold px-2.5 py-1.5 shadow-[0_2px_0_#B27700] cursor-pointer hover:brightness-105 active:translate-y-0.5 transition whitespace-nowrap"
                    >
                      Lapor Dini Sekarang
                      <ArrowRight className="w-2.5 h-2.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate?.('status')}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/15 border border-white/35 text-white text-[9px] font-semibold px-2 py-1.5 cursor-pointer hover:bg-white/25 transition whitespace-nowrap"
                    >
                      <Search className="w-2.5 h-2.5" />
                      Cek Status
                    </button>
                  </div>
                </div>
              </div>

              {/* Anyam Nusantara Divider */}
              <div className="anyam-strip !h-[6px]" aria-hidden="true" />

              {/* Mini Website Sections Inside Phone */}
              <div className="p-3 space-y-2.5 bg-[#F8F7F4]">
                {/* Mini Quick Status Bar */}
                <div className="rounded-xl bg-white border border-[#DFD8C8] p-2.5 shadow-[0_2px_0_#E6DFCE]">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-display text-[10.5px] font-bold text-[#023976]">
                      Sudah pernah melapor?
                    </span>
                    <span className="text-[8px] font-semibold text-[#048797]">5 Kab/Kota</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="rounded-md bg-[#F8F7F4] border border-[#DFD8C8] px-2 py-1 text-[8.5px] font-mono-num text-[#525D73]">
                      BST-TRK-260511
                    </div>
                    <div className="rounded-md bg-[#023976] text-white px-2 py-1 text-[8.5px] font-bold text-center">
                      Lacak Laporan
                    </div>
                  </div>
                </div>

                {/* Mini Feature Cards */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-white border border-[#DFD8C8] p-2 shadow-[0_2px_0_#E6DFCE]">
                    <div className="w-5 h-5 rounded-md bg-[#E5EFFB] text-[#023976] flex items-center justify-center mb-1">
                      <ShieldCheck className="w-3 h-3" />
                    </div>
                    <p className="font-display text-[10px] font-bold text-[#023976] m-0">
                      01 Lapor Dini
                    </p>
                    <p className="text-[8px] text-[#525D73] leading-tight m-0 mt-0.5">
                      Cepat, netral &amp; terjaga privasi
                    </p>
                  </div>

                  <div className="rounded-xl bg-white border border-[#DFD8C8] p-2 shadow-[0_2px_0_#E6DFCE]">
                    <div className="w-5 h-5 rounded-md bg-[#DDF3E2] text-[#188830] flex items-center justify-center mb-1">
                      <Eye className="w-3 h-3" />
                    </div>
                    <p className="font-display text-[10px] font-bold text-[#023976] m-0">
                      02 Dipantau
                    </p>
                    <p className="text-[8px] text-[#525D73] leading-tight m-0 mt-0.5">
                      Ditindaklanjuti petugas FKUB
                    </p>
                  </div>
                </div>

                {/* Mini Masjid Istiqlal Gallery Preview Card */}
                <div className="relative h-[74px] rounded-xl overflow-hidden border border-[#DFD8C8] shadow-[0_2px_0_#E6DFCE]">
                  <img
                    src={istiqlal.image}
                    alt={istiqlal.title}
                    className="w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-[#011834]/90 via-[#011834]/20 to-transparent"
                  />
                  <div className="absolute bottom-1.5 left-2.5 right-2.5 text-white">
                    <p className="text-[7.5px] font-bold uppercase tracking-wider text-[#FFD354] m-0">
                      Galeri Kerukunan
                    </p>
                    <p className="font-display text-[10px] font-bold m-0 leading-tight">
                      {istiqlal.title}
                    </p>
                  </div>
                </div>
              </div>

              {/* Home Indicator */}
              <div className="bg-[#F8F7F4] py-1.5 flex justify-center">
                <div className="w-20 h-1 rounded-full bg-[#182135]/25" />
              </div>

              {/* Dynamic 3D Glass Reflection Glare Over Phone Screen */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(circle 240px at ${rot.gx}% ${rot.gy}%, rgba(255,255,255,0.22), transparent 65%)`,
                }}
              />
            </div>
          </div>

          {/* 3D Floating Medallion Pop-out (Top-Right) */}
          <div
            className="hidden sm:flex items-center gap-2 rounded-2xl bg-white/95 text-[#023976] px-3 py-2 border border-white shadow-[0_6px_0_#D8D0BE,0_16px_30px_rgba(0,0,0,0.35)] absolute -top-4 -right-6"
            style={{ transform: 'translateZ(42px)' }}
          >
            <BersatuLogo size={26} />
            <div className="leading-tight">
              <p className="text-[10px] font-extrabold text-[#023976] m-0">Status Kaltara</p>
              <p className="text-[9px] font-bold text-[#188830] m-0">Kondusif &middot; Siaga 24 Jam</p>
            </div>
          </div>

          {/* 3D Floating Regional Seal Pop-out (Bottom-Left) */}
          <div
            className="hidden sm:flex items-center gap-2 rounded-2xl bg-[#023976] text-white px-3.5 py-2 border border-white/25 shadow-[0_6px_0_#011B3A,0_16px_30px_rgba(0,0,0,0.4)] absolute -bottom-3 -left-7"
            style={{ transform: 'translateZ(36px)' }}
          >
            <ShieldCheck className="w-4 h-4 text-[#F0AF10] shrink-0" />
            <div className="leading-tight">
              <p className="text-[10px] font-bold text-white m-0">5 Wilayah Kaltara</p>
              <p className="text-[9px] text-white/75 m-0">Netral &amp; UU PDP Privat</p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
