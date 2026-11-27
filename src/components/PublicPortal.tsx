import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  FileSearch,
  Lock,
  Mail,
  MapPin,
  Maximize2,
  Menu,
  Phone,
  PlayCircle,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  GALLERY_ITEMS,
  HERO_IMAGE,
  INTERFAITH_UNITY_IMAGE,
  MEDIA_ITEMS,
  WILAYAH_LIST,
  WILAYAH_META,
} from '../data/bersatuData';
import {
  checkReportStatusAsync,
  formatTanggal,
  loginUserAsync,
} from '../services/bersatuStore';
import type {
  GalleryItem,
  MediaItem,
  PublicPage,
  PublicUser,
  StatusLookupResult,
} from '../types/bersatu';
import { BersatuLogo } from './BersatuLogo';
import { Hero3DPrism } from './Hero3DPrism';
import { ReportWizard } from './ReportWizard';
import { Tilt3DCard } from './Tilt3DCard';

interface PublicPortalProps {
  page: PublicPage;
  onNavigate: (page: PublicPage | 'p-dashboard') => void;
  onLoggedIn: (user: PublicUser) => void;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export function PublicPortal({
  page,
  onNavigate,
  onLoggedIn,
  onToast,
}: PublicPortalProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Quick & Full status lookup state
  const [quickId, setQuickId] = useState('');
  const [quickTok, setQuickTok] = useState('');
  const [statusId, setStatusId] = useState('');
  const [statusTok, setStatusTok] = useState('');
  const [statusResult, setStatusResult] = useState<StatusLookupResult | null>(null);
  const [statusError, setStatusError] = useState('');

  // Media filter & reader modal
  const [mediaFilter, setMediaFilter] = useState<'Semua' | 'Artikel' | 'Video' | 'Buku Saku' | 'Infografis'>('Semua');
  const [activeMedia, setActiveMedia] = useState<MediaItem | null>(null);

  // Gallery lightbox modal
  const [activeGallery, setActiveGallery] = useState<GalleryItem | null>(null);

  // Login form state
  const [loginUserField, setLoginUserField] = useState('');
  const [loginPassField, setLoginPassField] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginErr, setLoginErr] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const go = (target: PublicPage) => {
    setMobileMenuOpen(false);
    onNavigate(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const runStatusCheck = async (idVal: string, tokVal: string) => {
    setStatusError('');
    setStatusResult(null);
    if (!idVal.trim() || !tokVal.trim()) {
      setStatusError('Mohon isi ID Laporan dan Kode Pelacakan.');
      return;
    }
    try {
      const res = await checkReportStatusAsync(idVal, tokVal);
      setStatusResult(res);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Laporan tidak ditemukan.');
    }
  };

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusId(quickId);
    setStatusTok(quickTok);
    onNavigate('status');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (quickId.trim() && quickTok.trim()) {
      void runStatusCheck(quickId, quickTok);
    }
  };

  const handleStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runStatusCheck(statusId, statusTok);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginErr('');
    setLoggingIn(true);
    try {
      const user = await loginUserAsync(loginUserField, loginPassField);
      setLoginPassField('');
      onToast(`Selamat datang, ${user.nama}`);
      onLoggedIn(user);
    } catch (err) {
      setLoginErr(err instanceof Error ? err.message : 'Gagal masuk ke sistem.');
    } finally {
      setLoggingIn(false);
    }
  };

  const navItems: { id: PublicPage; label: string }[] = [
    { id: 'beranda', label: 'Beranda' },
    { id: 'tentang', label: 'Tentang' },
    { id: 'media', label: 'Media' },
    { id: 'status', label: 'Cek Status' },
    { id: 'kontak', label: 'Kontak' },
  ];

  const filteredMedia = MEDIA_ITEMS.filter(
    (m) => mediaFilter === 'Semua' || m.jenis === mediaFilter
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4]">
      {/* ================= HEADER ================= */}
      <header className="sticky top-0 z-40 h-[74px] bg-[#023976] text-white border-b border-white/15 shadow-[0_6px_24px_rgba(1,26,56,0.28)]">
        <div className="max-w-[1160px] mx-auto px-5 h-full flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => go('beranda')}
            className="flex items-center gap-3 text-left shrink-0 group cursor-pointer focus-visible:outline-white"
            aria-label="BERSATU – ke beranda"
          >
            <BersatuLogo size={38} framed />
            <span className="leading-tight">
              <span className="block font-display text-lg font-bold tracking-tight text-white">
                BERSATU
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-white/75 tracking-wide">
                Bersama Saling Jaga Toleransi Umat
              </span>
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    active
                      ? 'bg-white/18 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'
                      : 'text-white/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => go('lapor')}
              className="btn-3d btn-3d-gold !min-h-[38px] !px-4 !text-[13.5px] ml-2"
            >
              Lapor Sekarang
            </button>
            <button
              type="button"
              onClick={() => go('masuk')}
              className="btn-3d btn-3d-glass !min-h-[38px] !px-4 !text-[13.5px] ml-1"
            >
              Masuk
            </button>
          </nav>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white"
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="md:hidden bg-[#01264F] border-b border-white/15 px-5 py-4 space-y-2 shadow-2xl"
            >
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className={`block w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold ${
                    page === item.id ? 'bg-white/15 text-white' : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-2 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => go('lapor')}
                  className="btn-3d btn-3d-gold !min-h-[42px] !text-sm w-full"
                >
                  Lapor Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => go('masuk')}
                  className="btn-3d btn-3d-glass !min-h-[42px] !text-sm w-full"
                >
                  Masuk
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* ================= MAIN CONTENT ================= */}
      <main id="main" className="flex-1">
        <AnimatePresence mode="wait">
          {/* ---------------- BERANDA ---------------- */}
          {page === 'beranda' && (
            <motion.div
              key="beranda"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              {/* 3D HERO SECTION (NO "Tiga tingkat peringatan") */}
              <section className="relative overflow-hidden bg-[#01264F] text-white pt-14 pb-24 sm:pt-20 sm:pb-28">
                {/* Ambient Hero Photo Backdrop */}
                <img
                  src={HERO_IMAGE}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover opacity-25 scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-br from-[#023976]/95 via-[#01264F]/92 to-[#04475B]/88"
                />
                {/* Subtle 3D Grid Glow */}
                <div
                  aria-hidden="true"
                  className="absolute -top-28 -right-24 w-[480px] h-[480px] rounded-full bg-[#F0AF10]/15 blur-3xl pointer-events-none"
                />

                <div className="relative z-10 max-w-[1160px] mx-auto px-5 grid grid-cols-1 lg:grid-cols-[1.22fr_0.78fr] gap-10 lg:gap-12 items-center">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <p className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.14em] text-[#FFD354] mb-4">
                      Early Warning System &middot; Kalimantan Utara
                    </p>
                    <h1 className="font-display text-white text-3xl sm:text-5xl font-bold leading-[1.08] tracking-tight mb-5">
                      BERSATU.
                      <br />
                      BERSAMA SALING JAGA TOLERANSI UMAT.
                    </h1>
                    <p className="text-white/85 text-base sm:text-lg leading-relaxed max-w-2xl mb-8">
                      Strategi Penguatan Early Warning System (EWS) Melalui Promosi Kerukunan
                      Umat Beragama Berbasis Digital Pada Kanwil Kaltara. &ldquo;Merajut Harmoni,
                      Menjaga Kedamaian di Beranda Batas NKRI Melalui Portal EWS&rdquo;
                    </p>
                    <div className="flex flex-wrap items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => go('lapor')}
                        className="btn-3d btn-3d-gold"
                      >
                        Lapor Dini Sekarang
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => go('status')}
                        className="btn-3d btn-3d-glass"
                      >
                        <Search className="w-4 h-4" />
                        Cek Status
                      </button>
                      <button
                        type="button"
                        onClick={() => go('tentang')}
                        className="btn-3d btn-3d-glass"
                      >
                        Pelajari Lebih Lanjut
                      </button>
                    </div>
                  </motion.div>

                  {/* 3D Interactive Smartphone Opening BERSATU Web */}
                  <Hero3DPrism onNavigate={go} />
                </div>
              </section>

              {/* QUICK STATUS LOOKUP CARD */}
              <div className="max-w-[1160px] mx-auto px-5 -mt-12 relative z-20">
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.15 }}
                  className="card-3d p-6 sm:p-7"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="font-display text-xl font-bold text-[#023976] m-0">
                      Cek Status Laporan Anda
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickId('BST-TRK-882910');
                        setQuickTok('TRK8921A');
                      }}
                      className="text-xs font-semibold text-[#048797] hover:underline cursor-pointer"
                    >
                      Isi contoh: BST-TRK-882910 &middot; TRK8921A
                    </button>
                  </div>
                  <form
                    onSubmit={handleQuickSubmit}
                    className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr_auto] gap-3.5 items-end"
                  >
                    <div>
                      <label htmlFor="qid" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
                        Nomor Registrasi / ID Laporan
                      </label>
                      <input
                        id="qid"
                        type="text"
                        value={quickId}
                        onChange={(e) => setQuickId(e.target.value)}
                        placeholder="Contoh: BST-TRK-882910"
                        className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-4 py-2.5 text-sm font-mono-num text-[#182135] focus:bg-white focus:border-[#023976] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="qtk" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
                        Kode Pelacakan (8 Karakter)
                      </label>
                      <input
                        id="qtk"
                        type="text"
                        value={quickTok}
                        onChange={(e) => setQuickTok(e.target.value)}
                        placeholder="Contoh: TRK8921A"
                        className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-4 py-2.5 text-sm font-mono-num text-[#182135] focus:bg-white focus:border-[#023976] focus:outline-none"
                      />
                    </div>
                    <button type="submit" className="btn-3d btn-3d-navy !min-h-[44px]">
                      <Search className="w-4 h-4" />
                      Cek Status
                    </button>
                  </form>
                  <p className="text-xs text-[#525D73] mt-3 mb-0">
                    Pantau perkembangan verifikasi, asesmen penyuluh, dan kesepahaman dialog secara rahasia tanpa login.
                  </p>
                </motion.div>
              </div>

              {/* ALUR PELAPORAN FRICTIONLESS 3 LANGKAH */}
              <section className="py-16 sm:py-20">
                <div className="max-w-[1160px] mx-auto px-5">
                  <div className="mb-8 max-w-2xl">
                    <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#023976] mb-2">
                      Laporkan dalam 3 Langkah Mudah
                    </h2>
                    <p className="text-sm sm:text-base text-[#525D73] m-0">
                      Pelapor masyarakat tidak perlu menentukan tingkat urgensi teknis. Cukup ceritakan fakta dan tandai lokasi, petugas akan menilai secara objektif.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                      {
                        num: '01',
                        title: 'Isi Form Express 2 Bagian',
                        desc: 'Pilih kategori persoalan, tulis kronologi ringkas beserta tanggal kejadian, dan jatuhkan pin lokasi di peta interaktif dengan dukungan GPS.',
                        Icon: Shield,
                        accent: 'bg-[#E5EFFB] text-[#023976] shadow-[0_4px_0_#C4D9F2]',
                      },
                      {
                        num: '02',
                        title: 'Verifikasi & Asesmen Kemenag',
                        desc: 'Identitas terlindungi enkripsi UU PDP. Penyuluh Agama & FKUB menentukan bobot eskalasi EWS (Hijau, Kuning, atau Merah) sesuai standar.',
                        Icon: Eye,
                        accent: 'bg-[#DDF3E2] text-[#188830] shadow-[0_4px_0_#B4DFBF]',
                      },
                      {
                        num: '03',
                        title: 'Pantau & Dialog Kekeluargaan',
                        desc: 'Lacak 4 tahap tindak lanjut dengan ID & kode unik rahasia, serta baca pernyataan resmi dan hasil kesepahaman di lapangan.',
                        Icon: PlayCircle,
                        accent: 'bg-[#FFEFC2] text-[#8A5700] shadow-[0_4px_0_#E6CD88]',
                      },
                    ].map((card, i) => {
                      const Icon = card.Icon;
                      return (
                        <motion.div
                          key={card.num}
                          initial={{ opacity: 0, y: 18 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.25 }}
                          transition={{ duration: 0.45, delay: i * 0.08 }}
                        >
                          <Tilt3DCard className="p-6 sm:p-7">
                            <div className="flex items-center justify-between mb-5">
                              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.accent}`}>
                                <Icon className="w-6 h-6" />
                              </div>
                              <span className="font-mono-num text-sm font-bold text-[#048797]">
                                {card.num}
                              </span>
                            </div>
                            <h3 className="font-display text-xl font-bold text-[#023976] mb-2">
                              {card.title}
                            </h3>
                            <p className="text-sm text-[#525D73] leading-relaxed m-0">{card.desc}</p>
                          </Tilt3DCard>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* GALLERY: KERUKUNAN DAN KEINDAHAN YANG KITA JAGA BERSAMA */}
              <section className="pb-16 sm:pb-20">
                <div className="max-w-[1160px] mx-auto px-5">
                  <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                    <div>
                      <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#023976] m-0">
                        Kerukunan dan keindahan yang kita jaga bersama
                      </h2>
                      <p className="text-sm text-[#525D73] mt-2 mb-0">
                        Ketuk foto untuk melihat detail simbol toleransi Nusantara dan Kalimantan Utara.
                      </p>
                    </div>
                  </div>

                  {/* 3D Bento Photography Grid — all local verified images */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    {GALLERY_ITEMS.map((item, idx) => (
                      <motion.button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveGallery(item)}
                        initial={{ opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{ duration: 0.4, delay: idx * 0.05 }}
                        className={`gallery-card-3d group text-left cursor-pointer focus-visible:outline-[#0B6FBF] ${
                          item.featured
                            ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2 min-h-[300px] lg:min-h-[430px]'
                            : item.wide
                              ? 'sm:col-span-2 lg:col-span-2 min-h-[210px]'
                              : 'min-h-[210px]'
                        }`}
                      >
                        <img
                          src={item.image}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#011834]/95 via-[#011834]/25 to-transparent"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-3 right-3 w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/25 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                        >
                          <Maximize2 className="w-4 h-4" />
                        </span>
                        <div className="relative z-10 h-full flex flex-col justify-end p-4 sm:p-5">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFD354] mb-1">
                            {item.location}
                          </span>
                          <h3 className="font-display text-white text-lg sm:text-xl font-bold leading-snug m-0">
                            {item.title}
                          </h3>
                          <p className="text-white/80 text-xs sm:text-[13px] mt-1 mb-0 line-clamp-2">
                            {item.subtitle}
                          </p>
                        </div>
                      </motion.button>
                    ))}
                  </div>

                  {/* MODERASI BERAGAMA 3D BANNER + UNMISTAKABLE CLICKABLE 3D GOLD BUTTON */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.45 }}
                    className="card-3d-navy p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
                  >
                    <div className="max-w-2xl">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#FFD354] mb-2">
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        Prinsip Dasar Kerukunan
                      </span>
                      <h3 className="font-display text-white text-2xl sm:text-3xl font-bold mb-2">
                        Moderasi beragama
                      </h3>
                      <p className="text-white/85 text-sm sm:text-base leading-relaxed m-0">
                        Beragama dengan teguh tanpa merendahkan yang lain. Empat cirinya:
                        komitmen kebangsaan, toleransi, menolak kekerasan, dan menghargai
                        budaya lokal.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => go('tentang')}
                      className="btn-3d btn-3d-gold shrink-0"
                    >
                      <span>Pelajari Lebih Lanjut</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </motion.div>
                </div>
              </section>

              {/* JANGKAUAN 5 WILAYAH OPERASIONAL KALTARA */}
              <section className="py-16 bg-[#EFEBE1] border-y border-[#DFD8C8]">
                <div className="max-w-[1160px] mx-auto px-5">
                  <div className="mb-8 max-w-2xl">
                    <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#023976] mb-2">
                      Jangkauan 5 Wilayah Operasional Kaltara
                    </h2>
                    <p className="text-sm sm:text-base text-[#525D73] m-0">
                      Kesiapsiagaan posko FKUB, Kemenag kabupaten/kota, dan jejaring penyuluh agama di seluruh beranda perbatasan Kalimantan Utara.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {WILAYAH_LIST.map((w, idx) => {
                      const meta = WILAYAH_META[w];
                      return (
                        <motion.div
                          key={w}
                          initial={{ opacity: 0, y: 16 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 0.35, delay: idx * 0.05 }}
                        >
                          <Tilt3DCard className="p-5 h-full">
                            <div className="flex items-center justify-between gap-2 mb-3">
                              <div className="w-9 h-9 rounded-xl bg-[#E5EFFB] text-[#023976] flex items-center justify-center shadow-[0_3px_0_#C4D9F2]">
                                <MapPin className="w-4 h-4" />
                              </div>
                              <span className="font-mono-num text-xs font-bold tracking-wider px-2.5 py-1 rounded-lg bg-[#023976] text-white">
                                {meta.kode}
                              </span>
                            </div>
                            <h3 className="font-display text-base font-bold text-[#023976] mb-1">
                              {w}
                            </h3>
                            <p className="text-[11px] font-bold text-[#188830] uppercase tracking-wide mb-2">
                              {meta.statusSiaga}
                            </p>
                            <div className="pt-2.5 border-t border-[#DFD8C8] space-y-1">
                              <p className="text-xs font-semibold text-[#023976] m-0 tabular-nums">
                                {meta.jumlahPenyuluh} Penyuluh Aktif
                              </p>
                              <p className="text-[11px] text-[#525D73] leading-snug m-0">
                                {meta.koordinator}
                              </p>
                            </div>
                          </Tilt3DCard>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* EDITORIAL NOTE & INTERFAITH UNITY SPOTLIGHT */}
              <section className="py-16 sm:py-20">
                <div className="max-w-[1160px] mx-auto px-5 space-y-12">
                  <div className="card-3d p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-7 lg:gap-10 items-center">
                    <button
                      type="button"
                      onClick={() => setActiveGallery(GALLERY_ITEMS[0])}
                      className="group relative rounded-2xl overflow-hidden border border-[#DFD8C8] aspect-[3/2] bg-[#0F2342] text-left cursor-pointer shadow-[0_12px_28px_rgba(2,57,118,0.12)]"
                    >
                      <img
                        src={INTERFAITH_UNITY_IMAGE}
                        alt="Kebersamaan Tokoh Lintas Agama Kalimantan Utara"
                        className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#011834]/85 to-transparent"
                      />
                      <span className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2 text-xs font-semibold text-white">
                        <span className="text-[#FFD354]">Tokoh Lintas Agama Kalimantan Utara</span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white/15 backdrop-blur-sm px-2.5 py-1 text-[11px]">
                          <Maximize2 className="w-3.5 h-3.5" />
                          Perbesar
                        </span>
                      </span>
                    </button>

                    <div className="text-left">
                      <div className="anyam-strip w-32 rounded-full mb-5" aria-hidden="true" />
                      <blockquote className="font-display text-2xl sm:text-3xl font-medium text-[#023976] leading-snug mb-4">
                        &ldquo;Harmoni dalam kebersamaan tumbuh dari perhatian kecil: tegur sapa yang
                        hangat, sikap saling menghormati, serta komunikasi yang terbuka saat ada
                        masalah.&rdquo;
                      </blockquote>
                      <p className="text-sm text-[#525D73] m-0">
                        BERSATU hadir agar kabar itu sampai lebih cepat kepada yang berwenang.
                      </p>
                    </div>
                  </div>

                  <div className="card-3d-navy p-8 sm:p-10 text-center">
                    <h2 className="font-display text-white text-2xl sm:text-3xl font-bold mb-2">
                      Bersama menjaga kerukunan, mulai dari satu laporan.
                    </h2>
                    <p className="text-white/80 text-sm sm:text-base mb-6">
                      Cepat, aman, terlindungi privasinya, dan statusnya dapat Anda pantau.
                    </p>
                    <button
                      type="button"
                      onClick={() => go('lapor')}
                      className="btn-3d btn-3d-gold"
                    >
                      Lapor Dini Sekarang
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </section>

              {/* MEDIA HUB MODERASI BERAGAMA PREVIEW */}
              <section className="py-16 bg-[#EFEBE1] border-t border-[#DFD8C8]">
                <div className="max-w-[1160px] mx-auto px-5">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div>
                      <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#023976] mb-1">
                        Media Hub Moderasi Beragama
                      </h2>
                      <p className="text-sm text-[#525D73] m-0">
                        Artikel edukasi, video liputan dialog lintas agama, buku saku moderasi, dan infografis EWS.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => go('media')}
                      className="btn-3d btn-3d-ivory !min-h-[40px] !text-sm"
                    >
                      Lihat Semua Media
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {MEDIA_ITEMS.slice(0, 3).map((m) => (
                      <Tilt3DCard
                        key={m.id}
                        className="p-6 cursor-pointer"
                        onClick={() => setActiveMedia(m)}
                      >
                        <div className="flex flex-col h-full justify-between">
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-widest text-[#048797] mb-2">
                              {m.jenis} &middot; {m.kategori}
                              {m.durasiAtauHalaman ? ` · ${m.durasiAtauHalaman}` : ''}
                            </p>
                            <h3 className="font-display text-lg font-bold text-[#023976] mb-2 leading-snug">
                              {m.judul}
                            </h3>
                            <p className="text-sm text-[#525D73] leading-relaxed mb-4">
                              {m.ringkasan}
                            </p>
                          </div>
                          <div className="flex items-center justify-between pt-3 border-t border-[#DFD8C8] text-xs font-semibold text-[#525D73]">
                            <span>{m.tanggal}</span>
                            <span className="inline-flex items-center gap-1 text-[#023976]">
                              {m.jenis === 'Video' ? 'Putar Ringkasan' : m.jenis === 'Buku Saku' ? 'Baca Buku Saku' : 'Baca'}
                              <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </Tilt3DCard>
                    ))}
                  </div>
                </div>
              </section>
            </motion.div>
          )}

          {/* ---------------- TENTANG ---------------- */}
          {page === 'tentang' && (
            <motion.section
              key="tentang"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="py-12 sm:py-16"
            >
              <div className="max-w-[920px] mx-auto px-5">
                <h1 className="font-display text-3xl sm:text-5xl font-bold text-[#023976] mb-4">
                  Tentang BERSATU
                </h1>
                <div className="anyam-strip w-32 rounded-full mb-6" aria-hidden="true" />
                <p className="text-base sm:text-lg text-[#182135] leading-relaxed mb-8">
                  BERSATU (Bersama Saling Jaga Toleransi Umat) adalah portal Early Warning
                  System kerukunan umat beragama di Kalimantan Utara. BERSATU bersikap netral,
                  tidak memihak agama, suku, atau kelompok mana pun, dan membantu petugas
                  mendeteksi serta menindaklanjuti potensi gangguan sejak dini.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-12">
                  {[
                    {
                      title: 'Netral',
                      desc: 'Tidak memihak agama, suku, atau kelompok mana pun.',
                      Icon: ShieldCheck,
                    },
                    {
                      title: 'Terjaga privasinya',
                      desc: 'Identitas pelapor hanya dilihat petugas berwenang.',
                      Icon: Lock,
                    },
                    {
                      title: 'Ditindaklanjuti',
                      desc: 'Setiap laporan diverifikasi dan dipantau statusnya.',
                      Icon: CheckCircle2,
                    },
                  ].map((val) => {
                    const Icon = val.Icon;
                    return (
                      <Tilt3DCard key={val.title} className="p-6">
                        <div className="w-10 h-10 rounded-xl bg-[#E5EFFB] text-[#023976] flex items-center justify-center mb-3 shadow-[0_3px_0_#C4D9F2]">
                          <Icon className="w-5 h-5" />
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#023976] mb-1">
                          {val.title}
                        </h3>
                        <p className="text-sm text-[#525D73] m-0">{val.desc}</p>
                      </Tilt3DCard>
                    );
                  })}
                </div>

                <div className="card-3d p-6 sm:p-8 mb-8">
                  <h2 className="font-display text-2xl font-bold text-[#023976] mb-4">
                    Cara melapor
                  </h2>
                  <ol className="space-y-3 text-sm sm:text-base text-[#182135] list-decimal pl-5">
                    <li>
                      Pilih <strong>Lapor Sekarang</strong> dan isi informasi kejadian secara faktual.
                    </li>
                    <li>Tentukan wilayah dan lokasi kejadian.</li>
                    <li>
                      Lampirkan foto atau dokumen bila ada (JPG, PNG, PDF; maks. 5 file, 10 MB per file).
                    </li>
                    <li>Periksa ringkasan, setujui penggunaan data, lalu kirim.</li>
                    <li>
                      Simpan <strong>ID laporan</strong> dan <strong>kode pelacakan</strong> untuk memeriksa status.
                    </li>
                  </ol>
                </div>

                <div className="card-3d p-6 sm:p-8 mb-8">
                  <h2 className="font-display text-2xl font-bold text-[#023976] mb-2">
                    Privasi &amp; Keamanan Data
                  </h2>
                  <p className="text-sm sm:text-base text-[#525D73] leading-relaxed m-0">
                    Identitas dan kontak pelapor hanya dilihat petugas berwenang untuk verifikasi
                    dan tidak ditampilkan di area publik. Lampiran bukti disimpan secara privat
                    dan diproses sesuai prinsip perlindungan data pribadi.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => go('lapor')}
                  className="btn-3d btn-3d-gold"
                >
                  Lapor Sekarang
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.section>
          )}

          {/* ---------------- LAPOR ---------------- */}
          {page === 'lapor' && (
            <motion.section
              key="lapor"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="py-10 sm:py-14"
            >
              <div className="max-w-[820px] mx-auto px-5">
                <div className="mb-8">
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#023976] mb-2">
                    Lapor Dini
                  </h1>
                  <p className="text-[#525D73] text-sm sm:text-base m-0">
                    Ceritakan apa yang terjadi dengan tenang dan apa adanya. Petugas akan memeriksanya.
                  </p>
                </div>
                <ReportWizard
                  internal={false}
                  onToast={onToast}
                  onSuccessNavigate={(route, prefill) => {
                    if (route === 'status' && prefill) {
                      setStatusId(prefill.id);
                      setStatusTok(prefill.token);
                      onNavigate('status');
                      runStatusCheck(prefill.id, prefill.token);
                    } else if (route === 'beranda') {
                      go('beranda');
                    }
                  }}
                />
              </div>
            </motion.section>
          )}

          {/* ---------------- CEK STATUS (PELACAKAN STATUS LAPORAN) ---------------- */}
          {page === 'status' && (
            <motion.section
              key="status"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="py-10 sm:py-14"
            >
              <div className="max-w-[740px] mx-auto px-5">
                <div className="mb-7">
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#023976] mb-2">
                    Pelacakan Status Laporan
                  </h1>
                  <p className="text-[#525D73] text-sm sm:text-base m-0">
                    Masukkan kombinasi ID Laporan dan Kode Pelacakan 8-karakter rahasia yang Anda terima saat mengirim laporan.
                  </p>
                </div>

                <div className="card-3d p-6 sm:p-7 mb-6">
                  <form onSubmit={handleStatusSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="sid" className="block text-sm font-semibold text-[#182135] mb-1.5">
                          ID Laporan
                        </label>
                        <input
                          id="sid"
                          type="text"
                          value={statusId}
                          onChange={(e) => setStatusId(e.target.value)}
                          placeholder="BST-TRK-882910"
                          className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-4 py-2.5 text-sm font-mono-num focus:bg-white focus:border-[#023976] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label htmlFor="stk" className="block text-sm font-semibold text-[#182135] mb-1.5">
                          Kode Pelacakan (8 Karakter Rahasia)
                        </label>
                        <input
                          id="stk"
                          type="text"
                          value={statusTok}
                          onChange={(e) => setStatusTok(e.target.value)}
                          placeholder="TRK8921A"
                          className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-4 py-2.5 text-sm font-mono-num focus:bg-white focus:border-[#023976] focus:outline-none"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button type="submit" className="btn-3d btn-3d-navy">
                        <FileSearch className="w-4 h-4" />
                        Lacak Status Laporan
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setStatusId('BST-TRK-882910');
                          setStatusTok('TRK8921A');
                          runStatusCheck('BST-TRK-882910', 'TRK8921A');
                        }}
                        className="text-xs font-semibold text-[#048797] hover:underline cursor-pointer"
                      >
                        Uji dengan contoh ID: BST-TRK-882910 (TRK8921A)
                      </button>
                    </div>
                  </form>
                </div>

                {statusError && (
                  <div className="card-3d p-5 border-[#C62828]/40 bg-[#FDE3E1] text-[#C62828] text-sm font-semibold">
                    {statusError}
                  </div>
                )}

                {statusResult && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-5"
                  >
                    <div className="card-3d p-6 sm:p-7">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="font-mono-num text-xs font-bold text-[#048797]">
                          {statusResult.id}
                        </span>
                        <span className="text-xs font-semibold text-[#525D73]">
                          {statusResult.wilayah}
                        </span>
                      </div>
                      <h2 className="font-display text-2xl font-bold text-[#023976] mb-1">
                        {statusResult.status}
                      </h2>
                      {statusResult.judul && (
                        <p className="text-sm font-semibold text-[#182135] mb-1">
                          {statusResult.judul}
                        </p>
                      )}
                      <p className="text-xs text-[#525D73] mb-6">
                        Diterima sistem pada {formatTanggal(statusResult.waktu)}
                      </p>

                      {/* STEPPER VISUAL 4 TAHAP */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                        {[
                          'Laporan Diterima',
                          'Verifikasi & Asesmen',
                          'Tindak Lanjut Lapangan',
                          'Selesai & Kesepahaman',
                        ].map((stepName, i) => {
                          const done = i <= statusResult.tahap;
                          const current = i === statusResult.tahap;
                          return (
                            <div key={stepName} className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${
                                    done
                                      ? 'bg-[#048797] text-white'
                                      : 'bg-[#EFEBE1] text-[#525D73] border border-[#DFD8C8]'
                                  }`}
                                >
                                  {i + 1}
                                </span>
                                <div
                                  className={`h-2 flex-1 rounded-full transition-colors ${
                                    done ? 'bg-[#048797]' : 'bg-[#DFD8C8]'
                                  }`}
                                />
                              </div>
                              <p
                                className={`text-xs leading-snug m-0 ${
                                  current
                                    ? 'font-bold text-[#023976]'
                                    : done
                                      ? 'font-semibold text-[#182135]'
                                      : 'text-[#525D73]'
                                }`}
                              >
                                {stepName}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      {/* PERNYATAAN RESMI TIM VERIFIKATOR & FKUB */}
                      <div className="rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold uppercase tracking-wider text-[#023976] m-0">
                            Pernyataan Resmi Tim Verifikator &amp; FKUB
                          </p>
                          {statusResult.pj && (
                            <span className="text-xs font-semibold text-[#048797]">
                              Pendamping: {statusResult.pj}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-[#182135] leading-relaxed m-0">
                          {statusResult.pesan}
                        </p>
                        {statusResult.dokumentasiDialog && (
                          <div className="pt-3 border-t border-[#DFD8C8]">
                            <p className="text-xs font-bold uppercase tracking-wider text-[#188830] mb-1">
                              Dokumentasi Dialog Kekeluargaan &amp; Kesepahaman
                            </p>
                            <p className="text-xs sm:text-sm text-[#182135] leading-relaxed m-0">
                              {statusResult.dokumentasiDialog}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* RIWAYAT MILESTONE PUBLIK (TERPROTEKSI) */}
                      {statusResult.timelinePublic && statusResult.timelinePublic.length > 0 && (
                        <div className="mt-6 pt-5 border-t border-[#DFD8C8]">
                          <h3 className="font-display text-base font-bold text-[#023976] mb-3">
                            Kronologi Tindak Lanjut Petugas
                          </h3>
                          <ul className="space-y-3 border-l-2 border-[#048797]/40 pl-4 m-0">
                            {statusResult.timelinePublic.map((step, idx) => (
                              <li key={idx} className="space-y-0.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <strong className="text-xs sm:text-sm text-[#023976]">
                                    {step.ke}
                                  </strong>
                                  <span className="text-[11px] text-[#525D73]">
                                    {formatTanggal(step.waktu)}
                                  </span>
                                </div>
                                <p className="text-xs text-[#048797] font-semibold m-0">
                                  {step.petugas}
                                </p>
                                <p className="text-xs sm:text-sm text-[#182135] m-0">
                                  {step.catatan}
                                </p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.section>
          )}

          {/* ---------------- MEDIA ---------------- */}
          {page === 'media' && (
            <motion.section
              key="media"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="py-10 sm:py-14"
            >
              <div className="max-w-[1160px] mx-auto px-5">
                <div className="mb-7">
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#023976] mb-2">
                    Media Hub Moderasi Beragama
                  </h1>
                  <p className="text-[#525D73] text-sm sm:text-base m-0">
                    Artikel edukasi, video liputan dialog lintas agama, buku saku moderasi, dan panduan visual kerukunan.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5 mb-8">
                  {(['Semua', 'Artikel', 'Video', 'Buku Saku', 'Infografis'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setMediaFilter(tab)}
                      className={`btn-3d !min-h-[38px] !px-4 !text-sm ${
                        mediaFilter === tab ? 'btn-3d-navy' : 'btn-3d-ivory'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredMedia.map((m) => (
                    <Tilt3DCard
                      key={m.id}
                      className="p-6 cursor-pointer"
                      onClick={() => setActiveMedia(m)}
                    >
                      <div className="flex flex-col h-full justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-widest text-[#048797] mb-2">
                            {m.jenis} &middot; {m.kategori}
                            {m.durasiAtauHalaman ? ` · ${m.durasiAtauHalaman}` : ''}
                          </p>
                          <h3 className="font-display text-xl font-bold text-[#023976] mb-2 leading-snug">
                            {m.judul}
                          </h3>
                          <p className="text-sm text-[#525D73] leading-relaxed mb-4">
                            {m.ringkasan}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-[#DFD8C8] text-xs font-semibold text-[#525D73]">
                          <span>{m.tanggal}</span>
                          <span className="inline-flex items-center gap-1 text-[#023976]">
                            <BookOpen className="w-3.5 h-3.5" />
                            {m.jenis === 'Video'
                              ? 'Lihat liputan'
                              : m.jenis === 'Buku Saku'
                                ? 'Buka buku saku'
                                : 'Baca selengkapnya'}
                          </span>
                        </div>
                      </div>
                    </Tilt3DCard>
                  ))}
                </div>
              </div>
            </motion.section>
          )}

          {/* ---------------- KONTAK ---------------- */}
          {page === 'kontak' && (
            <motion.section
              key="kontak"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="py-10 sm:py-14"
            >
              <div className="max-w-[820px] mx-auto px-5 space-y-6">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#023976] mb-2">
                    Kontak Resmi
                  </h1>
                  <p className="text-[#525D73] text-sm sm:text-base m-0">
                    Kanal koordinasi Kerukunan Umat Beragama Provinsi Kalimantan Utara.
                  </p>
                </div>

                <div className="card-3d p-6 sm:p-8 space-y-5">
                  <p className="text-sm sm:text-base text-[#182135] leading-relaxed m-0">
                    Kanal resmi instansi dikelola bersama Kanwil Kementerian Agama Provinsi
                    Kalimantan Utara dan FKUB setempat. Untuk kejadian yang membahayakan
                    keselamatan jiwa secara langsung, hubungi layanan darurat 110 / 112 setempat
                    terlebih dahulu.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] p-4 flex items-start gap-3">
                      <Mail className="w-5 h-5 text-[#023976] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#525D73] m-0">
                          Sekretariat Kanwil
                        </p>
                        <p className="text-sm font-semibold text-[#023976] mt-0.5 mb-0">
                          Tanjung Selor, Kab. Bulungan, Kalimantan Utara
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] p-4 flex items-start gap-3">
                      <Phone className="w-5 h-5 text-[#023976] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-[#525D73] m-0">
                          Layanan Pengaduan Daring
                        </p>
                        <p className="text-sm font-semibold text-[#023976] mt-0.5 mb-0">
                          Tersedia 24 Jam via Formulir Lapor Dini
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>
          )}

          {/* ---------------- MASUK (LOGIN) ---------------- */}
          {page === 'masuk' && (
            <motion.section
              key="masuk"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="py-12 sm:py-16 px-5"
            >
              <div className="max-w-[440px] mx-auto">
                <div className="card-3d p-7 sm:p-9">
                  <div className="text-center mb-6">
                    <div className="flex justify-center mb-3">
                      <BersatuLogo size={56} />
                    </div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#023976] mb-1">
                      Masuk ke BERSATU
                    </h1>
                    <p className="text-sm text-[#525D73] m-0">
                      Khusus petugas Kemenag, Penyuluh, dan FKUB terdaftar.
                    </p>
                  </div>

                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="lu" className="block text-sm font-semibold text-[#182135] mb-1.5">
                        Username atau NIP
                      </label>
                      <input
                        id="lu"
                        type="text"
                        autoComplete="username"
                        value={loginUserField}
                        onChange={(e) => setLoginUserField(e.target.value)}
                        placeholder="admin"
                        className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-4 py-2.5 text-sm focus:bg-white focus:border-[#023976] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="lp" className="block text-sm font-semibold text-[#182135] mb-1.5">
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="lp"
                          type={showPass ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={loginPassField}
                          onChange={(e) => setLoginPassField(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-4 py-2.5 pr-11 text-sm focus:bg-white focus:border-[#023976] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPass((v) => !v)}
                          aria-label={showPass ? 'Sembunyikan password' : 'Tampilkan password'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#525D73] hover:text-[#023976]"
                        >
                          {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {loginErr && (
                      <p role="alert" className="text-xs font-semibold text-[#C62828] m-0">
                        {loginErr}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={loggingIn}
                      className="btn-3d btn-3d-navy w-full"
                    >
                      {loggingIn ? 'Memverifikasi…' : 'Masuk'}
                    </button>

                    <div className="rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] p-3.5 text-xs text-[#525D73] space-y-1">
                      <p className="font-bold text-[#023976] m-0">Akses Uji Petugas Kanwil:</p>
                      <p className="m-0 font-mono-num">
                        User: <strong>admin</strong> &middot; Pass: <strong>AdminBersatu2026!</strong>
                      </p>
                    </div>
                  </form>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="bg-[#01264F] text-white/85 pt-12 pb-10 border-t border-white/10">
        <div className="max-w-[1160px] mx-auto px-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-white/12">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <BersatuLogo size={36} framed />
                <span className="font-display text-lg font-bold text-white">BERSATU</span>
              </div>
              <p className="text-xs leading-relaxed text-white/75 m-0">
                Merajut harmoni, menjaga kedamaian di beranda batas NKRI melalui portal Early
                Warning System Kalimantan Utara.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-3">
                Layanan
              </h4>
              <button
                type="button"
                onClick={() => go('lapor')}
                className="block text-sm text-white/80 hover:text-white cursor-pointer"
              >
                Lapor Dini
              </button>
              <button
                type="button"
                onClick={() => go('status')}
                className="block text-sm text-white/80 hover:text-white cursor-pointer"
              >
                Cek Status
              </button>
              <button
                type="button"
                onClick={() => go('media')}
                className="block text-sm text-white/80 hover:text-white cursor-pointer"
              >
                Media Hub
              </button>
            </div>

            <div>
              <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-3">
                Wilayah
              </h4>
              <p className="text-sm text-white/75 leading-relaxed m-0">
                Tarakan, Bulungan, Malinau, Nunukan, dan Tana Tidung
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-display text-sm font-bold text-white uppercase tracking-wider mb-3">
                Informasi
              </h4>
              <button
                type="button"
                onClick={() => go('tentang')}
                className="block text-sm text-white/80 hover:text-white cursor-pointer"
              >
                Tentang &amp; Privasi
              </button>
              <button
                type="button"
                onClick={() => go('kontak')}
                className="block text-sm text-white/80 hover:text-white cursor-pointer"
              >
                Kontak resmi
              </button>
            </div>
          </div>

          <p className="text-xs text-white/65 mt-6 mb-0">
            &copy; 2026 Kalimantan Utara, Portal EWS BERSATU
          </p>
        </div>
      </footer>

      {/* ================= GALLERY LIGHTBOX MODAL ================= */}
      <AnimatePresence>
        {activeGallery && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#011834]/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setActiveGallery(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl overflow-hidden max-w-2xl w-full shadow-2xl border border-[#DFD8C8]"
              role="dialog"
              aria-modal="true"
            >
              <div className="relative h-64 sm:h-80 bg-[#0F2342]">
                <img
                  src={activeGallery.image}
                  alt={activeGallery.title}
                  className="w-full h-full object-cover object-top"
                />
                <button
                  type="button"
                  onClick={() => setActiveGallery(null)}
                  aria-label="Tutup foto"
                  className="absolute top-3 right-3 w-10 h-10 rounded-xl bg-black/55 text-white flex items-center justify-center hover:bg-black/75 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-[#048797] mb-1">
                  {activeGallery.location}
                </p>
                <h3 className="font-display text-2xl font-bold text-[#023976] mb-2">
                  {activeGallery.title}
                </h3>
                <p className="text-sm text-[#525D73] leading-relaxed m-0">
                  {activeGallery.description}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= MEDIA ARTICLE MODAL ================= */}
      <AnimatePresence>
        {activeMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#011834]/80 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setActiveMedia(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-[#DFD8C8]"
              role="dialog"
              aria-modal="true"
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-[#048797] mb-1">
                    {activeMedia.jenis} &middot; {activeMedia.kategori} &middot; {activeMedia.tanggal}
                    {activeMedia.durasiAtauHalaman ? ` · ${activeMedia.durasiAtauHalaman}` : ''}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[#023976] m-0">
                    {activeMedia.judul}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveMedia(null)}
                  aria-label="Tutup bacaan"
                  className="p-2 rounded-xl text-[#525D73] hover:bg-[#EFEBE1] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="text-sm sm:text-base text-[#182135] leading-relaxed mb-6 whitespace-pre-line max-h-[60vh] overflow-y-auto pr-1">
                {activeMedia.konten}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveMedia(null)}
                  className="btn-3d btn-3d-navy !min-h-[40px] !text-sm"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
