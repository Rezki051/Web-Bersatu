import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Home,
  ListChecks,
  LogOut,
  Map as MapIcon,
  Menu,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import {
  EWS_MATRIX_GUIDE,
  KATEGORI_LIST,
  STATUS_LIST,
  WILAYAH_LIST,
} from '../data/bersatuData';
import {
  downloadAttachmentAsync,
  formatTanggal,
  getDashboardStatsAsync,
  getNotificationsAsync,
  getReportByIdAsync,
  isPusatRole,
  listReportsAsync,
  listUsersAsync,
  logoutUserAsync,
  saveUserRecordAsync,
  toggleUserActiveAsync,
  updateReportByIdAsync,
} from '../services/bersatuStore';
import type {
  DashboardData,
  EwsLevel,
  NotifItem,
  PrivatePage,
  PublicUser,
  ReportFilter,
  ReportRecord,
  ReportStatus,
  UserRecord,
  UserRole,
  Wilayah,
} from '../types/bersatu';
import { BersatuLogo } from './BersatuLogo';
import { EwsBadge } from './EwsBadge';
import { GisMapPanel } from './GisMapPanel';
import { GoogleSheetsModal } from './GoogleSheetsModal';
import { ReportWizard } from './ReportWizard';
import { Tilt3DCard } from './Tilt3DCard';

interface PrivatePortalProps {
  user: PublicUser;
  page: PrivatePage;
  selectedReportId: string | null;
  onNavigate: (page: PrivatePage, reportId?: string) => void;
  onLoggedOut: () => void;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

function CountUpNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 600);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className="font-mono-num">{display}</span>;
}

export function PrivatePortal({
  user,
  page,
  selectedReportId,
  onNavigate,
  onLoggedOut,
  onToast,
}: PrivatePortalProps) {
  const [sidebarMini, setSidebarMini] = useState(false);
  const [mobileSideOpen, setMobileSideOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  // List reports filters & pagination
  const [reportFilter, setReportFilter] = useState<ReportFilter>({});
  const [reportPage, setReportPage] = useState(1);

  // Detail & Update form state
  const [detailData, setDetailData] = useState<ReportRecord | null>(null);
  const [updStatus, setUpdStatus] = useState<ReportStatus>('Baru');
  const [updEws, setUpdEws] = useState<EwsLevel>('');
  const [updPj, setUpdPj] = useState('');
  const [updPesan, setUpdPesan] = useState('');
  const [updCatatan, setUpdCatatan] = useState('');

  // Modals
  const [profileOpen, setProfileOpen] = useState(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [addUserOpen, setAddUserOpen] = useState(false);
  const [createdPassModal, setCreatedPassModal] = useState<string | null>(null);
  const [assessTarget, setAssessTarget] = useState<ReportRecord | null>(null);
  const [assessStatus, setAssessStatus] = useState<ReportStatus>('Diverifikasi');
  const [assessEws, setAssessEws] = useState<EwsLevel>('Hijau');
  const [assessPj, setAssessPj] = useState('');
  const [assessPesan, setAssessPesan] = useState('');
  const [assessCatatan, setAssessCatatan] = useState('');
  const [assessSaving, setAssessSaving] = useState(false);
  const [newUserForm, setNewUserForm] = useState<{
    un: string;
    nama: string;
    role: UserRole;
    instansi: string;
    wilayah: Wilayah | 'Semua Wilayah';
  }>({
    un: '',
    nama: '',
    role: 'Admin Kabupaten/Kota',
    instansi: '',
    wilayah: 'Kota Tarakan',
  });

  const isPusat = isPusatRole(user.role);
  const [notifs, setNotifs] = useState<{ items: NotifItem[]; baru: number }>({
    items: [],
    baru: 0,
  });
  const [dashboard, setDashboard] = useState<DashboardData>({
    kpi: { total: 0, Hijau: 0, Kuning: 0, Merah: 0, belum: 0 },
    wil: {},
    kat: {},
    terbaru: [],
    updated: new Date().toISOString(),
  });
  const [reportsPageData, setReportsPageData] = useState<{
    rows: ReportRecord[];
    total: number;
    page: number;
    size: number;
  }>({ rows: [], total: 0, page: 1, size: 12 });
  const [usersList, setUsersList] = useState<Omit<UserRecord, 'passwordHash'>[]>([]);
  const [queueRows, setQueueRows] = useState<ReportRecord[]>([]);

  useEffect(() => {
    let active = true;
    getNotificationsAsync(user)
      .then((res) => {
        if (active) setNotifs(res);
      })
      .catch(() => {});
    getDashboardStatsAsync(user)
      .then((res) => {
        if (active) setDashboard(res);
      })
      .catch(() => {});
    listReportsAsync(user, {}, 1, 50, 'waktu', 'desc')
      .then((res) => {
        if (active) setQueueRows(res.rows);
      })
      .catch(() => {});
    if (isPusat) {
      listUsersAsync(user)
        .then((res) => {
          if (active) setUsersList(res);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [user.un, isPusat, refreshTick]);

  useEffect(() => {
    let active = true;
    listReportsAsync(user, reportFilter, reportPage, 12, 'waktu', 'desc')
      .then((res) => {
        if (active) setReportsPageData(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user.un, reportFilter, reportPage, refreshTick]);

  // Load detail record whenever selectedReportId or page changes
  useEffect(() => {
    let active = true;
    if (page === 'p-detail' && selectedReportId) {
      getReportByIdAsync(user, selectedReportId)
        .then((rec) => {
          if (!active) return;
          setDetailData(rec);
          setUpdStatus(rec.status);
          setUpdEws(rec.ews);
          setUpdPj(rec.pj || '');
          setUpdPesan(rec.pesan || '');
          setUpdCatatan('');
        })
        .catch((err) => {
          if (!active) return;
          onToast(err instanceof Error ? err.message : 'Laporan tidak ditemukan.', 'err');
          onNavigate('p-laporan');
        });
    }
    return () => {
      active = false;
    };
  }, [page, selectedReportId, refreshTick, user.un]);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setReportFilter((f) => ({ ...f, q: globalSearch.trim() || undefined }));
    setReportPage(1);
    onNavigate('p-laporan');
  };

  const handleLogout = async () => {
    await logoutUserAsync();
    onToast('Anda telah keluar dari sistem.');
    onLoggedOut();
  };

  const handleUpdateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detailData) return;
    try {
      const updated = await updateReportByIdAsync(user, detailData.id, {
        status: updStatus,
        ews: updEws,
        pj: updPj,
        pesan: updPesan,
        catatan: updCatatan,
      });
      setDetailData(updated);
      setUpdCatatan('');
      setRefreshTick((t) => t + 1);
      onToast('Perubahan status EWS berhasil disimpan.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan pembaruan.', 'err');
    }
  };

  const openQuickAssess = (rec: ReportRecord) => {
    setAssessTarget(rec);
    setAssessEws(rec.ews || 'Kuning');
    setAssessStatus(rec.status === 'Baru' ? 'Diverifikasi' : rec.status);
    setAssessPj(rec.pj || `Tim Verifikator & FKUB ${rec.wilayah}`);
    setAssessPesan(
      rec.pesan && !rec.pesan.includes('menunggu asesmen')
        ? rec.pesan
        : 'Laporan telah diverifikasi oleh Tim Verifikator Kemenag & FKUB dan ditindaklanjuti sesuai prosedur penanganan damai.'
    );
    setAssessCatatan('');
  };

  const handleSaveQuickAssess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assessTarget) return;
    setAssessSaving(true);
    try {
      await updateReportByIdAsync(user, assessTarget.id, {
        status: assessStatus,
        ews: assessEws,
        pj: assessPj,
        pesan: assessPesan,
        catatan: assessCatatan || `Asesmen cepat EWS ditetapkan ke Level ${assessEws || 'Belum Dinilai'}.`,
      });
      setAssessTarget(null);
      setRefreshTick((t) => t + 1);
      onToast(`Asesmen EWS untuk ${assessTarget.id} berhasil diperbarui.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal menyimpan asesmen.', 'err');
    } finally {
      setAssessSaving(false);
    }
  };

  const handleSaveNewUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await saveUserRecordAsync(user, newUserForm);
      setAddUserOpen(false);
      setNewUserForm({
        un: '',
        nama: '',
        role: 'Admin Kabupaten/Kota',
        instansi: '',
        wilayah: 'Kota Tarakan',
      });
      setRefreshTick((t) => t + 1);
      if (res.temp) setCreatedPassModal(res.temp);
      onToast('Data petugas berhasil didaftarkan.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mendaftarkan petugas.', 'err');
    }
  };

  const handleToggleUser = async (targetUn: string) => {
    try {
      await toggleUserActiveAsync(user, targetUn);
      setRefreshTick((t) => t + 1);
      onToast('Status keaktifan akun petugas diperbarui.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal mengubah status akun.', 'err');
    }
  };

  const menuItems: { id: PrivatePage; label: string; Icon: typeof Home; pusatOnly?: boolean }[] = [
    { id: 'p-dashboard', label: 'Dashboard', Icon: Home },
    { id: 'p-lapor', label: 'Lapor Dini', Icon: Plus },
    { id: 'p-peta', label: 'Peta GIS', Icon: MapIcon },
    { id: 'p-laporan', label: 'Daftar Laporan', Icon: ListChecks },
    { id: 'p-notif', label: 'Notifikasi', Icon: Bell },
    { id: 'p-pengguna', label: 'Kelola Pengguna', Icon: Users, pusatOnly: true },
    { id: 'p-bantuan', label: 'Panduan EWS', Icon: HelpCircle },
  ];

  const allowedMenu = menuItems.filter((m) => !m.pusatOnly || isPusat);

  // Conic gradient for dashboard EWS donut
  const kpi = dashboard.kpi;
  const totalSafe = Math.max(1, kpi.total);
  const segments = [
    { label: 'Aman', val: kpi.Hijau, color: '#188830' },
    { label: 'Waspada', val: kpi.Kuning, color: '#D9930D' },
    { label: 'Darurat', val: kpi.Merah, color: '#C62828' },
    { label: 'Belum dinilai', val: kpi.belum, color: '#B8BCC8' },
  ];
  let acc = 0;
  const conicStops =
    kpi.total > 0
      ? segments
          .map((s) => {
            const startPct = (acc / totalSafe) * 100;
            acc += s.val;
            const endPct = (acc / totalSafe) * 100;
            return `${s.color} ${startPct}% ${endPct}%`;
          })
          .join(', ')
      : '#EFEBE1 0% 100%';

  return (
    <div className="min-h-screen bg-[#F8F7F4] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileSideOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 md:hidden"
          onClick={() => setMobileSideOpen(false)}
        />
      )}

      {/* ================= SIDEBAR ================= */}
      <aside
        aria-label="Menu petugas"
        className={`fixed md:sticky top-0 left-0 z-50 h-screen bg-[#023976] text-white flex flex-col border-r border-white/12 transition-all duration-200 ${
          sidebarMini ? 'w-[78px]' : 'w-[252px]'
        } ${mobileSideOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
      >
        <div className="h-[70px] px-4 flex items-center gap-3 border-b border-white/12 shrink-0">
          <BersatuLogo size={34} framed />
          {!sidebarMini && (
            <div className="min-w-0">
              <p className="font-display text-base font-bold text-white leading-none m-0">
                BERSATU
              </p>
              <p className="text-[11px] text-white/70 m-0 mt-1 truncate">EWS Kaltara</p>
            </div>
          )}
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {allowedMenu.map(({ id, label, Icon }) => {
            const active = page === id || (page === 'p-detail' && id === 'p-laporan');
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMobileSideOpen(false);
                  onNavigate(id);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#F0AF10] text-[#012147] shadow-[0_3px_0_#B27700]'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                } ${sidebarMini ? 'justify-center px-0' : ''}`}
                title={sidebarMini ? label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarMini && <span className="truncate">{label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/12">
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white transition cursor-pointer ${
              sidebarMini ? 'justify-center px-0' : ''
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarMini && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* ================= MAIN SHELL ================= */}
      <div className="flex-1 min-w-0 flex flex-col pb-20 md:pb-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-[70px] bg-white border-b border-[#DFD8C8] px-4 sm:px-6 flex items-center gap-3 shadow-xs">
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 768) setMobileSideOpen((v) => !v);
              else setSidebarMini((v) => !v);
            }}
            aria-label="Ciutkan atau buka menu samping"
            className="w-10 h-10 rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] flex items-center justify-center text-[#023976] hover:bg-[#EFEBE1] cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <form onSubmit={handleGlobalSearch} className="flex-1 max-w-md relative">
            <Search className="w-4 h-4 text-[#525D73] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Cari ID atau judul laporan…"
              aria-label="Cari ID atau judul laporan"
              className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] pl-10 pr-4 py-2 text-sm focus:bg-white focus:border-[#023976] focus:outline-none"
            />
          </form>

          <div className="ml-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSheetsModalOpen(true)}
              aria-label="Koneksi Google Sheet"
              title="Koneksi Google Sheet"
              className="w-10 h-10 rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] flex items-center justify-center text-[#188830] hover:bg-[#EFEBE1] cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('p-notif')}
              aria-label="Notifikasi"
              className="relative w-10 h-10 rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] flex items-center justify-center text-[#023976] hover:bg-[#EFEBE1] cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {notifs.baru > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C62828] text-white text-[10px] font-bold flex items-center justify-center">
                  {notifs.baru}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-2.5 rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-2.5 py-1.5 hover:bg-[#EFEBE1] cursor-pointer"
            >
              <span className="w-8 h-8 rounded-lg bg-[#023976] text-white font-bold text-sm flex items-center justify-center shrink-0">
                {(user.nama || '?')[0].toUpperCase()}
              </span>
              <span className="hidden sm:block text-left leading-tight">
                <span className="block text-xs font-bold text-[#023976] truncate max-w-[150px]">
                  {user.nama}
                </span>
                <span className="block text-[11px] text-[#525D73] truncate max-w-[150px]">
                  {user.role}
                </span>
              </span>
            </button>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          <AnimatePresence mode="wait">
            {/* ---------------- DASHBOARD ---------------- */}
            {page === 'p-dashboard' && (
              <motion.div
                key={`dash-${refreshTick}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#023976] mb-1">
                      Dashboard EWS Internal Petugas
                    </h1>
                    <p className="text-sm text-[#525D73] m-0">
                      Selamat datang, {user.nama} &middot; Monitoring Deteksi Dini Kerukunan Umat Beragama Kaltara.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('p-peta')}
                      className="btn-3d btn-3d-navy !min-h-[40px] !text-sm"
                    >
                      <MapIcon className="w-4 h-4" />
                      Peta Spasial Kaltara
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRefreshTick((t) => t + 1);
                        onToast('Data dashboard diperbarui.');
                      }}
                      className="btn-3d btn-3d-ivory !min-h-[40px] !text-sm"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Segarkan Data
                    </button>
                  </div>
                </div>

                {/* 3D KPI Cards with SLA targets */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    {
                      label: 'Total Laporan',
                      sub: `${kpi.belum} menunggu penilaian`,
                      val: kpi.total,
                      Icon: FileText,
                      iconBg: 'bg-[#E5EFFB] text-[#023976]',
                    },
                    {
                      label: 'Level Hijau',
                      sub: 'Kondusif / Rendah',
                      val: kpi.Hijau,
                      Icon: CheckCircle2,
                      iconBg: 'bg-[#DDF3E2] text-[#188830]',
                    },
                    {
                      label: 'Level Kuning',
                      sub: 'Waspada / Sedang · SLA < 24 jam',
                      val: kpi.Kuning,
                      Icon: AlertTriangle,
                      iconBg: 'bg-[#FFEFC2] text-[#8A5700]',
                    },
                    {
                      label: 'Level Merah',
                      sub: 'Darurat / Tinggi · SLA < 2 jam',
                      val: kpi.Merah,
                      Icon: ShieldAlert,
                      iconBg: 'bg-[#FDE3E1] text-[#C62828]',
                    },
                  ].map((item) => {
                    const Icon = item.Icon;
                    return (
                      <Tilt3DCard key={item.label} className="p-5">
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${item.iconBg}`}
                          >
                            <Icon className="w-6 h-6" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-3xl font-bold text-[#023976] leading-none m-0">
                              <CountUpNumber value={item.val} />
                            </p>
                            <p className="text-xs font-bold text-[#023976] mt-1.5 mb-0">
                              {item.label}
                            </p>
                            <p className="text-[11px] font-medium text-[#525D73] mt-0.5 mb-0 truncate">
                              {item.sub}
                            </p>
                          </div>
                        </div>
                      </Tilt3DCard>
                    );
                  })}
                </div>

                {/* Donut & Regional Distribution */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="card-3d p-6">
                    <h3 className="font-display text-lg font-bold text-[#023976] mb-5">
                      Sebaran Status EWS
                    </h3>
                    <div className="flex flex-col sm:flex-row items-center gap-6">
                      <div
                        className="relative w-40 h-40 rounded-full shrink-0 flex items-center justify-center shadow-inner"
                        style={{ background: `conic-gradient(${conicStops})` }}
                        role="img"
                        aria-label="Sebaran status EWS"
                      >
                        <div className="w-24 h-24 rounded-full bg-white flex flex-col items-center justify-center shadow-sm">
                          <span className="font-mono-num text-2xl font-bold text-[#023976] leading-none">
                            {kpi.total}
                          </span>
                          <span className="text-[11px] text-[#525D73] mt-1">laporan</span>
                        </div>
                      </div>

                      <ul className="flex-1 w-full space-y-2.5 text-sm">
                        {segments.map((seg) => (
                          <li key={seg.label} className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-[#182135]">
                              <span
                                className="w-3 h-3 rounded-xs shrink-0"
                                style={{ backgroundColor: seg.color }}
                              />
                              {seg.label}
                            </span>
                            <strong className="font-mono-num text-[#023976]">{seg.val}</strong>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="card-3d p-6">
                    <h3 className="font-display text-lg font-bold text-[#023976] mb-5">
                      Distribusi per Wilayah
                    </h3>
                    <div className="space-y-3.5">
                      {Object.entries(dashboard.wil).length === 0 ? (
                        <p className="text-sm text-[#525D73]">Belum ada data.</p>
                      ) : (
                        Object.entries(dashboard.wil).map(([wName, counts]) => {
                          const belumCount = Math.max(
                            0,
                            counts.total - counts.Hijau - counts.Kuning - counts.Merah
                          );
                          return (
                            <div key={wName} className="space-y-1">
                              <div className="flex items-center justify-between text-xs font-semibold">
                                <span className="text-[#182135]">{wName}</span>
                                <span className="font-mono-num text-[#023976]">{counts.total}</span>
                              </div>
                              <div className="h-3 rounded-full overflow-hidden bg-[#EFEBE1] flex">
                                {counts.Hijau > 0 && (
                                  <div
                                    style={{ flex: counts.Hijau }}
                                    className="bg-[#188830]"
                                    title={`Aman: ${counts.Hijau}`}
                                  />
                                )}
                                {counts.Kuning > 0 && (
                                  <div
                                    style={{ flex: counts.Kuning }}
                                    className="bg-[#D9930D]"
                                    title={`Waspada: ${counts.Kuning}`}
                                  />
                                )}
                                {counts.Merah > 0 && (
                                  <div
                                    style={{ flex: counts.Merah }}
                                    className="bg-[#C62828]"
                                    title={`Darurat: ${counts.Merah}`}
                                  />
                                )}
                                {belumCount > 0 && (
                                  <div
                                    style={{ flex: belumCount }}
                                    className="bg-[#B8BCC8]"
                                    title={`Belum dinilai: ${belumCount}`}
                                  />
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>

                {/* Category Breakdown */}
                <div className="card-3d p-6">
                  <h3 className="font-display text-lg font-bold text-[#023976] mb-4">
                    Kategori Persoalan
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(dashboard.kat).map(([katName, count]) => (
                      <div key={katName} className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold">
                          <span>{katName}</span>
                          <span className="font-mono-num text-[#023976]">{count}</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#EFEBE1] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#048797]"
                            style={{ width: `${(count / totalSafe) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Antrean Verifikasi & Penilaian */}
                <div className="card-3d p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#023976] m-0">
                        Antrean Verifikasi &amp; Penilaian
                      </h3>
                      <p className="text-xs text-[#525D73] mt-1 mb-0">
                        Menetapkan bobot EWS definitif bagi laporan berstatus Belum Dinilai serta disposisi tanggap darurat.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate('p-laporan')}
                      className="btn-3d btn-3d-ivory !min-h-[36px] !text-xs"
                    >
                      Buka Seluruh Data
                    </button>
                  </div>
                  {(() => {
                    const prioritized = [...queueRows].sort((a, b) => {
                      const aPending = a.ews === '' || a.status === 'Baru' ? 0 : 1;
                      const bPending = b.ews === '' || b.status === 'Baru' ? 0 : 1;
                      if (aPending !== bPending) return aPending - bPending;
                      return b.waktu.localeCompare(a.waktu);
                    });
                    const queueSlice = prioritized.slice(0, 6);
                    if (queueSlice.length === 0) {
                      return (
                        <p className="text-sm text-[#525D73] py-6 text-center m-0">
                          Belum ada laporan dalam antrean verifikasi.
                        </p>
                      );
                    }
                    return (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[#DFD8C8] text-xs uppercase tracking-wider text-[#525D73]">
                              <th className="py-3 pr-4">ID Laporan</th>
                              <th className="py-3 pr-4">Judul Persoalan</th>
                              <th className="py-3 pr-4">Wilayah</th>
                              <th className="py-3 pr-4">Level EWS</th>
                              <th className="py-3 pr-4">Status</th>
                              <th className="py-3 text-right">Aksi Verifikator</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#DFD8C8]">
                            {queueSlice.map((r) => (
                              <tr key={r.id} className="hover:bg-[#FAF8F4]">
                                <td className="py-3 pr-4 font-mono-num text-xs font-bold text-[#048797] whitespace-nowrap">
                                  {r.id}
                                </td>
                                <td className="py-3 pr-4 font-semibold text-[#182135] min-w-[200px]">
                                  {r.judul}
                                </td>
                                <td className="py-3 pr-4 whitespace-nowrap">{r.wilayah}</td>
                                <td className="py-3 pr-4 whitespace-nowrap">
                                  <EwsBadge ews={r.ews} size="sm" />
                                </td>
                                <td className="py-3 pr-4 whitespace-nowrap">
                                  <span className="px-2 py-0.5 rounded-lg bg-[#E5EFFB] text-[#023976] text-xs font-bold">
                                    {r.status}
                                  </span>
                                </td>
                                <td className="py-3 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => openQuickAssess(r)}
                                      className="btn-3d btn-3d-gold !min-h-[34px] !px-3 !text-xs"
                                    >
                                      Nilai &amp; Disposisi
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onNavigate('p-detail', r.id)}
                                      className="btn-3d btn-3d-ivory !min-h-[34px] !px-3 !text-xs"
                                    >
                                      Detail
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </div>

                {/* Matriks Klasifikasi Urgensi (PRD Bab 4.2 Butir 3) */}
                <div className="card-3d p-6">
                  <div className="mb-4">
                    <h3 className="font-display text-lg font-bold text-[#023976] m-0">
                      Matriks Klasifikasi Urgensi (PRD Bab 4.2 Butir 3)
                    </h3>
                    <p className="text-xs text-[#525D73] mt-1 mb-0">
                      Panduan operasional standar penentuan bobot eskalasi dan target SLA bagi verifikator Kemenag &amp; FKUB.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#DFD8C8] text-xs uppercase tracking-wider text-[#525D73]">
                          <th className="py-3 pr-4">Level EWS</th>
                          <th className="py-3 pr-4">Klasifikasi</th>
                          <th className="py-3 pr-4">Target SLA</th>
                          <th className="py-3 pr-4">Kriteria Indikasi Lapangan</th>
                          <th className="py-3">Disposisi Otoritas</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#DFD8C8]">
                        {EWS_MATRIX_GUIDE.map((row) => (
                          <tr key={row.ews} className="align-top">
                            <td className="py-3.5 pr-4 whitespace-nowrap">
                              <EwsBadge ews={row.ews} size="sm" />
                            </td>
                            <td className="py-3.5 pr-4 whitespace-nowrap">
                              <span className="font-bold text-[#023976] block">{row.levelLabel}</span>
                              <span className="text-xs text-[#525D73]">{row.bobot}</span>
                            </td>
                            <td className="py-3.5 pr-4 whitespace-nowrap font-mono-num text-xs font-bold text-[#048797]">
                              {row.sla}
                            </td>
                            <td className="py-3.5 pr-4 text-xs sm:text-sm text-[#182135] leading-relaxed min-w-[240px]">
                              {row.kriteria}
                            </td>
                            <td className="py-3.5 text-xs font-semibold text-[#023976] min-w-[180px]">
                              {row.disposisi}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ---------------- LAPOR INTERNAL ---------------- */}
            {page === 'p-lapor' && (
              <motion.div
                key="p-lapor"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="max-w-[860px]"
              >
                <div className="mb-6">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#023976] mb-1">
                    Input Laporan Deteksi Dini
                  </h1>
                  <p className="text-sm text-[#525D73] m-0">
                    Pencatatan resmi petugas lapangan, penyuluh agama, dan tokoh FKUB.
                  </p>
                </div>
                <ReportWizard
                  internal
                  user={user}
                  onToast={onToast}
                  onSuccessNavigate={(route) => {
                    setRefreshTick((t) => t + 1);
                    if (route === 'p-laporan') onNavigate('p-laporan');
                  }}
                />
              </motion.div>
            )}

            {/* ---------------- PETA GIS ---------------- */}
            {page === 'p-peta' && (
              <motion.div
                key="p-peta"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              >
                <GisMapPanel user={user} onOpenReport={(id) => onNavigate('p-detail', id)} />
              </motion.div>
            )}

            {/* ---------------- DAFTAR LAPORAN ---------------- */}
            {page === 'p-laporan' && (
              <motion.div
                key="p-laporan"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#023976] mb-1">
                      Daftar Pengaduan Masuk
                    </h1>
                    <p className="text-sm text-[#525D73] m-0">
                      Kelola verifikasi, tingkat kewaspadaan EWS, dan disposisi tindak lanjut.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('p-lapor')}
                    className="btn-3d btn-3d-gold !min-h-[40px] !text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Input Laporan Baru
                  </button>
                </div>

                {/* Filters */}
                <div className="card-3d p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    type="text"
                    value={reportFilter.q || ''}
                    onChange={(e) => {
                      setReportFilter((f) => ({ ...f, q: e.target.value || undefined }));
                      setReportPage(1);
                    }}
                    placeholder="Cari ID atau judul…"
                    className="rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  />
                  <select
                    value={reportFilter.wilayah || ''}
                    onChange={(e) => {
                      setReportFilter((f) => ({ ...f, wilayah: e.target.value || undefined }));
                      setReportPage(1);
                    }}
                    className="rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  >
                    <option value="">Semua Wilayah</option>
                    {WILAYAH_LIST.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                  <select
                    value={reportFilter.kategori || ''}
                    onChange={(e) => {
                      setReportFilter((f) => ({ ...f, kategori: e.target.value || undefined }));
                      setReportPage(1);
                    }}
                    className="rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  >
                    <option value="">Semua Kategori</option>
                    {KATEGORI_LIST.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                  <select
                    value={reportFilter.ews || ''}
                    onChange={(e) => {
                      setReportFilter((f) => ({ ...f, ews: e.target.value || undefined }));
                      setReportPage(1);
                    }}
                    className="rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  >
                    <option value="">Semua Status EWS</option>
                    <option value="Hijau">AMAN (Hijau)</option>
                    <option value="Kuning">WASPADA (Kuning)</option>
                    <option value="Merah">DARURAT (Merah)</option>
                    <option value="-">Belum Dinilai</option>
                  </select>
                </div>

                <div className="card-3d p-5 space-y-4">
                  <ReportsTable
                    rows={reportsPageData.rows}
                    onDetail={(id) => onNavigate('p-detail', id)}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#DFD8C8]">
                    <span className="text-xs text-[#525D73]">
                      {reportsPageData.total} laporan &middot; hal. {reportsPageData.page}/
                      {Math.max(1, Math.ceil(reportsPageData.total / reportsPageData.size))}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={reportPage <= 1}
                        onClick={() => setReportPage((p) => Math.max(1, p - 1))}
                        className="btn-3d btn-3d-ivory !min-h-[36px] !px-3.5 !text-xs"
                      >
                        Sebelumnya
                      </button>
                      <button
                        type="button"
                        disabled={
                          reportPage >= Math.ceil(reportsPageData.total / reportsPageData.size)
                        }
                        onClick={() => setReportPage((p) => p + 1)}
                        className="btn-3d btn-3d-ivory !min-h-[36px] !px-3.5 !text-xs"
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ---------------- DETAIL & UPDATE ---------------- */}
            {page === 'p-detail' && detailData && (
              <motion.div
                key={`detail-${detailData.id}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('p-laporan')}
                    className="btn-3d btn-3d-ivory !min-h-[38px] !text-xs"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Kembali ke Daftar
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="btn-3d btn-3d-ivory !min-h-[38px] !text-xs"
                  >
                    <Printer className="w-4 h-4" />
                    Cetak Berkas
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6 items-start">
                  <div className="space-y-5">
                    <div className="card-3d p-6">
                      <span className="font-mono-num text-xs font-bold text-[#048797]">
                        {detailData.id}
                      </span>
                      <h2 className="font-display text-2xl font-bold text-[#023976] mt-1 mb-3">
                        {detailData.judul}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2.5 mb-5">
                        <EwsBadge ews={detailData.ews} />
                        <span className="px-2.5 py-1 rounded-lg bg-[#E5EFFB] text-[#023976] text-xs font-bold">
                          {detailData.status}
                        </span>
                        <span className="text-xs text-[#525D73]">
                          Dilaporkan pada {formatTanggal(detailData.waktu)}
                        </span>
                      </div>

                      <dl className="space-y-4 text-sm">
                        <div>
                          <dt className="text-xs font-bold uppercase tracking-wider text-[#525D73]">
                            Kategori &amp; Urgensi
                          </dt>
                          <dd className="font-semibold text-[#182135] mt-0.5">
                            {detailData.kategori} / {detailData.urgensi}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-bold uppercase tracking-wider text-[#525D73]">
                            Lokasi Kejadian
                          </dt>
                          <dd className="text-[#182135] mt-0.5">
                            {[
                              detailData.alamat,
                              detailData.desa,
                              detailData.kecamatan,
                              detailData.wilayah,
                            ]
                              .filter(Boolean)
                              .join(', ')}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                            Kronologi Peristiwa
                          </dt>
                          <dd className="bg-[#F8F7F4] border border-[#DFD8C8] rounded-xl p-4 whitespace-pre-wrap text-[#182135] leading-relaxed">
                            {detailData.deskripsi}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-xs font-bold uppercase tracking-wider text-[#525D73]">
                            Identitas Pelapor (Rahasia/Privat)
                          </dt>
                          <dd className="text-[#182135] mt-0.5">
                            {detailData.pelapor} ({detailData.kontak})
                          </dd>
                        </div>
                        {detailData.lampiran.length > 0 && (
                          <div>
                            <dt className="text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                              Lampiran Bukti ({detailData.lampiran.length})
                            </dt>
                            <dd className="space-y-2">
                              {detailData.lampiran.map((att, attIdx) => (
                                <div
                                  key={att.id || `${att.n}-${attIdx}`}
                                  className="flex items-center justify-between rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-xs"
                                >
                                  <span className="font-medium truncate">{att.n}</span>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        const url = await downloadAttachmentAsync(
                                          detailData.id,
                                          attIdx,
                                          att
                                        );
                                        if (!url) {
                                          onToast('Lampiran hanya tersedia di sesi unggah.', 'err');
                                          return;
                                        }
                                        const a = document.createElement('a');
                                        a.href = url;
                                        a.download = att.n;
                                        a.click();
                                      } catch (err) {
                                        onToast(
                                          err instanceof Error
                                            ? err.message
                                            : 'Gagal mengunduh lampiran.',
                                          'err'
                                        );
                                      }
                                    }}
                                    className="font-bold text-[#023976] hover:underline shrink-0 ml-2 cursor-pointer"
                                  >
                                    Unduh
                                  </button>
                                </div>
                              ))}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>

                    <div className="card-3d p-6">
                      <h3 className="font-display text-lg font-bold text-[#023976] mb-4">
                        Riwayat Penanganan &amp; Catatan Mediasi
                      </h3>
                      <ul className="space-y-4 border-l-2 border-[#DFD8C8] pl-4">
                        {detailData.timeline.map((t, idx) => (
                          <li key={idx} className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <strong className="text-sm text-[#023976]">{t.ke}</strong>
                              {t.ews && <EwsBadge ews={t.ews} size="sm" />}
                            </div>
                            <p className="text-xs text-[#525D73] m-0">
                              {formatTanggal(t.waktu)} oleh {t.oleh}
                            </p>
                            <p className="text-sm text-[#182135] m-0">{t.catatan}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Update Evaluation Form */}
                  <div className="card-3d p-6">
                    <h3 className="font-display text-lg font-bold text-[#023976] mb-4">
                      Pembaruan Status EWS
                    </h3>
                    <form onSubmit={handleUpdateReport} className="space-y-4">
                      <div>
                        <label htmlFor="u-st" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
                          Status Penanganan
                        </label>
                        <select
                          id="u-st"
                          value={updStatus}
                          onChange={(e) => setUpdStatus(e.target.value as ReportStatus)}
                          className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                        >
                          {STATUS_LIST.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="u-ews" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
                          Penilaian Kerawanan (EWS)
                        </label>
                        <select
                          id="u-ews"
                          value={updEws}
                          onChange={(e) => setUpdEws(e.target.value as EwsLevel)}
                          className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                        >
                          <option value="">Belum Ditentukan</option>
                          <option value="Hijau">AMAN (Hijau)</option>
                          <option value="Kuning">WASPADA (Kuning)</option>
                          <option value="Merah">DARURAT (Merah)</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="u-pj" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
                          Disposisi / Petugas Pendamping
                        </label>
                        <input
                          id="u-pj"
                          type="text"
                          value={updPj}
                          onChange={(e) => setUpdPj(e.target.value)}
                          placeholder="Nama tim atau petugas pendamping"
                          className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label htmlFor="u-ps" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
                          Pesan Untuk Pelapor (Muncul di Cek Status)
                        </label>
                        <textarea
                          id="u-ps"
                          rows={3}
                          value={updPesan}
                          onChange={(e) => setUpdPesan(e.target.value)}
                          className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label htmlFor="u-ct" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
                          Catatan Perkembangan Internal
                        </label>
                        <textarea
                          id="u-ct"
                          rows={3}
                          value={updCatatan}
                          onChange={(e) => setUpdCatatan(e.target.value)}
                          placeholder="Tuliskan hasil koordinasi atau dialog…"
                          className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                        />
                      </div>

                      <button type="submit" className="btn-3d btn-3d-navy w-full">
                        Simpan Hasil Evaluasi
                      </button>
                    </form>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ---------------- NOTIFIKASI ---------------- */}
            {page === 'p-notif' && (
              <motion.div
                key="p-notif"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-5 max-w-[840px]"
              >
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#023976] mb-1">
                  Notifikasi Masuk
                </h1>
                <div className="card-3d divide-y divide-[#DFD8C8]">
                  {notifs.items.length === 0 ? (
                    <p className="p-6 text-sm text-[#525D73] m-0">Belum ada notifikasi baru.</p>
                  ) : (
                    notifs.items.map((item) => (
                      <div
                        key={item.id}
                        className="p-5 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded-md ${
                                item.prioritas === 'DARURAT'
                                  ? 'bg-[#FDE3E1] text-[#C62828]'
                                  : 'bg-[#E5EFFB] text-[#023976]'
                              }`}
                            >
                              {item.prioritas}
                            </span>
                            <span className="font-mono-num text-xs text-[#525D73]">{item.id}</span>
                          </div>
                          <p className="font-semibold text-sm text-[#182135] m-0">{item.teks}</p>
                          <p className="text-xs text-[#525D73] m-0">{formatTanggal(item.waktu)}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('p-detail', item.id)}
                          className="btn-3d btn-3d-ivory !min-h-[36px] !text-xs"
                        >
                          Periksa
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}

            {/* ---------------- KELOLA PENGGUNA ---------------- */}
            {page === 'p-pengguna' && isPusat && (
              <motion.div
                key={`users-${refreshTick}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#023976] m-0">
                    Manajemen Petugas EWS
                  </h1>
                  <button
                    type="button"
                    onClick={() => setAddUserOpen(true)}
                    className="btn-3d btn-3d-gold !min-h-[40px] !text-sm"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Petugas
                  </button>
                </div>

                <div className="card-3d p-5 overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#DFD8C8] text-xs uppercase tracking-wider text-[#525D73]">
                        <th className="py-3 pr-4">Nama &amp; Instansi</th>
                        <th className="py-3 pr-4">Username</th>
                        <th className="py-3 pr-4">Role</th>
                        <th className="py-3 pr-4">Wilayah</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFD8C8]">
                      {usersList.map((u) => (
                        <tr key={u.un}>
                          <td className="py-3.5 pr-4">
                            <p className="font-bold text-[#023976] m-0">{u.nama}</p>
                            <p className="text-xs text-[#525D73] m-0">{u.instansi || '-'}</p>
                          </td>
                          <td className="py-3.5 pr-4 font-mono-num text-xs">{u.un}</td>
                          <td className="py-3.5 pr-4">{u.role}</td>
                          <td className="py-3.5 pr-4">{u.wilayah}</td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                                u.aktif === 'Ya'
                                  ? 'bg-[#DDF3E2] text-[#188830]'
                                  : 'bg-[#EFEBE1] text-[#525D73]'
                              }`}
                            >
                              {u.aktif === 'Ya' ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td className="py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleUser(u.un)}
                              className="btn-3d btn-3d-ivory !min-h-[34px] !px-3 !text-xs"
                            >
                              {u.aktif === 'Ya' ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {/* ---------------- PANDUAN EWS ---------------- */}
            {page === 'p-bantuan' && (
              <motion.div
                key="p-bantuan"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="max-w-[960px] space-y-5"
              >
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#023976] mb-1">
                  Panduan Operasional EWS BERSATU
                </h1>

                <div className="card-3d p-6 sm:p-7 space-y-5">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#023976] mb-3">
                      Matriks Klasifikasi Urgensi (PRD Bab 4.2 Butir 3)
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[#DFD8C8] text-xs uppercase tracking-wider text-[#525D73]">
                            <th className="py-2.5 pr-4">Level EWS</th>
                            <th className="py-2.5 pr-4">Target SLA</th>
                            <th className="py-2.5 pr-4">Kriteria Lapangan</th>
                            <th className="py-2.5">Disposisi Otoritas</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DFD8C8]">
                          {EWS_MATRIX_GUIDE.map((row) => (
                            <tr key={row.ews} className="align-top">
                              <td className="py-3 pr-4 whitespace-nowrap">
                                <EwsBadge ews={row.ews} size="sm" />
                                <p className="text-[11px] font-bold text-[#023976] mt-1 mb-0">
                                  {row.levelLabel}
                                </p>
                              </td>
                              <td className="py-3 pr-4 whitespace-nowrap font-mono-num text-xs font-bold text-[#048797]">
                                {row.sla}
                              </td>
                              <td className="py-3 pr-4 text-xs sm:text-sm text-[#182135]">
                                {row.kriteria}
                              </td>
                              <td className="py-3 text-xs font-semibold text-[#023976]">
                                {row.disposisi}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#DFD8C8]">
                    <h3 className="font-display text-lg font-bold text-[#023976] mb-2">
                      Kerahasiaan Data Warga (UU PDP)
                    </h3>
                    <p className="text-sm text-[#525D73] leading-relaxed m-0">
                      Identitas dan nomor WhatsApp pelapor umum terlindungi enkripsi UU PDP dan hanya boleh diakses petugas berwenang untuk validasi kebenaran kejadian di lapangan serta pendampingan dialog kekeluargaan.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation */}
        <nav
          aria-label="Navigasi cepat"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-[#DFD8C8] px-2 py-1.5 grid grid-cols-5 gap-1 shadow-[0_-4px_16px_rgba(2,57,118,0.08)]"
        >
          {[
            { id: 'p-dashboard' as const, label: 'Dashboard', Icon: Home },
            { id: 'p-peta' as const, label: 'Peta GIS', Icon: MapIcon },
            { id: 'p-lapor' as const, label: 'Lapor', Icon: Plus },
            { id: 'p-laporan' as const, label: 'Laporan', Icon: ListChecks },
          ].map(({ id, label, Icon }) => {
            const active = page === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-semibold ${
                  active ? 'text-[#023976] bg-[#E5EFFB]' : 'text-[#525D73]'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="flex flex-col items-center justify-center py-1 rounded-xl text-[11px] font-semibold text-[#525D73]"
          >
            <UserIcon className="w-4 h-4 mb-0.5" />
            <span>Akun</span>
          </button>
        </nav>
      </div>

      {/* ================= PROFILE MODAL ================= */}
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#011834]/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setProfileOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#DFD8C8]"
              role="dialog"
              aria-modal="true"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-xl font-bold text-[#023976] m-0">
                  Profil Petugas
                </h3>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="p-1.5 rounded-lg text-[#525D73] hover:bg-[#EFEBE1]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2.5 text-sm mb-6">
                <p className="m-0">
                  <strong>Nama:</strong> {user.nama}
                </p>
                <p className="m-0">
                  <strong>Role:</strong> {user.role}
                </p>
                <p className="m-0">
                  <strong>Instansi:</strong> {user.instansi || '-'}
                </p>
                <p className="m-0">
                  <strong>Wilayah Tugas:</strong> {user.wilayah}
                </p>
              </div>
              <div className="flex flex-wrap justify-between items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setSheetsModalOpen(true);
                  }}
                  className="btn-3d btn-3d-ivory !min-h-[38px] !text-xs"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#188830]" />
                  Google Sheet
                </button>
                <div className="flex gap-2.5 ml-auto">
                  <button
                    type="button"
                    onClick={() => setProfileOpen(false)}
                    className="btn-3d btn-3d-ivory !min-h-[38px] !text-sm"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      handleLogout();
                    }}
                    className="btn-3d btn-3d-navy !min-h-[38px] !text-sm"
                  >
                    Keluar
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <GoogleSheetsModal
        open={sheetsModalOpen}
        onClose={() => setSheetsModalOpen(false)}
        user={user}
        onDataChanged={() => setRefreshTick((t) => t + 1)}
        onToast={onToast}
      />

      {/* ================= ADD USER MODAL ================= */}
      <AnimatePresence>
        {addUserOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#011834]/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setAddUserOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#DFD8C8]"
              role="dialog"
              aria-modal="true"
            >
              <h3 className="font-display text-xl font-bold text-[#023976] mb-4">
                Tambah Petugas Baru
              </h3>
              <form onSubmit={handleSaveNewUser} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                    Username / NIP
                  </label>
                  <input
                    required
                    value={newUserForm.un}
                    onChange={(e) => setNewUserForm((s) => ({ ...s, un: e.target.value }))}
                    className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                    Nama Lengkap
                  </label>
                  <input
                    required
                    value={newUserForm.nama}
                    onChange={(e) => setNewUserForm((s) => ({ ...s, nama: e.target.value }))}
                    className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                    Peran / Role
                  </label>
                  <select
                    value={newUserForm.role}
                    onChange={(e) =>
                      setNewUserForm((s) => ({ ...s, role: e.target.value as UserRole }))
                    }
                    className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  >
                    <option value="Admin Kabupaten/Kota">Admin Kabupaten/Kota</option>
                    <option value="Penyuluh Agama">Penyuluh Agama</option>
                    <option value="Tokoh Agama/FKUB">Tokoh Agama/FKUB</option>
                    <option value="Super Admin Kanwil">Super Admin Kanwil</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                    Instansi
                  </label>
                  <input
                    value={newUserForm.instansi}
                    onChange={(e) => setNewUserForm((s) => ({ ...s, instansi: e.target.value }))}
                    placeholder="Kemenag / FKUB…"
                    className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                    Wilayah Penugasan
                  </label>
                  <select
                    value={newUserForm.wilayah}
                    onChange={(e) =>
                      setNewUserForm((s) => ({
                        ...s,
                        wilayah: e.target.value as Wilayah | 'Semua Wilayah',
                      }))
                    }
                    className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  >
                    {WILAYAH_LIST.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddUserOpen(false)}
                    className="btn-3d btn-3d-ivory !min-h-[38px] !text-sm"
                  >
                    Batal
                  </button>
                  <button type="submit" className="btn-3d btn-3d-navy !min-h-[38px] !text-sm">
                    Daftarkan
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= CREATED PASSWORD MODAL ================= */}
      <AnimatePresence>
        {createdPassModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#011834]/75 flex items-center justify-center p-4"
            onClick={() => setCreatedPassModal(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-[#DFD8C8]"
              role="dialog"
              aria-modal="true"
            >
              <h3 className="font-display text-xl font-bold text-[#023976] mb-2">
                Petugas Berhasil Dibuat
              </h3>
              <p className="text-sm text-[#525D73] mb-4">
                Salin kata sandi awal berikut untuk petugas bersangkutan:
              </p>
              <div className="bg-[#EFEBE1] border-2 border-dashed border-[#023976]/35 rounded-xl py-3 px-4 text-center font-mono-num text-lg font-bold text-[#023976] mb-5">
                {createdPassModal}
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setCreatedPassModal(null)}
                  className="btn-3d btn-3d-navy !min-h-[38px] !text-sm"
                >
                  Tutup
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= QUICK VERIFICATION & ASSESSMENT MODAL ================= */}
      <AnimatePresence>
        {assessTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#011834]/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setAssessTarget(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#DFD8C8]"
              role="dialog"
              aria-modal="true"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <span className="font-mono-num text-xs font-bold text-[#048797]">
                    {assessTarget.id} &middot; {assessTarget.wilayah}
                  </span>
                  <h3 className="font-display text-xl font-bold text-[#023976] mt-0.5 mb-0">
                    Verifikasi &amp; Penilaian Bobot EWS
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAssessTarget(null)}
                  aria-label="Tutup modal penilaian"
                  className="p-1.5 rounded-lg text-[#525D73] hover:bg-[#EFEBE1] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] p-3 mb-4">
                <p className="text-xs font-bold text-[#023976] mb-1">{assessTarget.judul}</p>
                <p className="text-xs text-[#525D73] line-clamp-2 m-0">{assessTarget.deskripsi}</p>
              </div>

              <form onSubmit={handleSaveQuickAssess} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="qa-ews" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                      Level EWS Definitif
                    </label>
                    <select
                      id="qa-ews"
                      value={assessEws}
                      onChange={(e) => setAssessEws(e.target.value as EwsLevel)}
                      className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                    >
                      <option value="Hijau">Hijau (Kondusif / Rendah)</option>
                      <option value="Kuning">Kuning (Waspada / SLA &lt; 24 jam)</option>
                      <option value="Merah">Merah (Darurat / SLA &lt; 2 jam)</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="qa-status" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                      Tahap Penanganan
                    </label>
                    <select
                      id="qa-status"
                      value={assessStatus}
                      onChange={(e) => setAssessStatus(e.target.value as ReportStatus)}
                      className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                    >
                      {STATUS_LIST.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="qa-pj" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                    Disposisi Tim / Penyuluh Pendamping
                  </label>
                  <input
                    id="qa-pj"
                    type="text"
                    value={assessPj}
                    onChange={(e) => setAssessPj(e.target.value)}
                    placeholder="Tim Verifikator Kemenag & FKUB"
                    className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="qa-pesan" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                    Pernyataan Resmi (Tampil di Pelacakan Publik)
                  </label>
                  <textarea
                    id="qa-pesan"
                    rows={3}
                    value={assessPesan}
                    onChange={(e) => setAssessPesan(e.target.value)}
                    className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="qa-catatan" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1">
                    Catatan Disposisi Lapangan
                  </label>
                  <input
                    id="qa-catatan"
                    type="text"
                    value={assessCatatan}
                    onChange={(e) => setAssessCatatan(e.target.value)}
                    placeholder="Instruksi mediasi atau dialog kekeluargaan…"
                    className="w-full rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setAssessTarget(null)}
                    className="btn-3d btn-3d-ivory !min-h-[38px] !text-sm"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={assessSaving}
                    className="btn-3d btn-3d-navy !min-h-[38px] !text-sm"
                  >
                    {assessSaving ? 'Menyimpan…' : 'Simpan & Disposisikan'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ReportsTable({
  rows,
  onDetail,
}: {
  rows: ReportRecord[];
  onDetail: (id: string) => void;
}) {
  if (rows.length === 0) {
    return (
      <p className="text-center text-sm text-[#525D73] py-8 m-0">Belum ada catatan laporan.</p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left border-collapse">
        <thead>
          <tr className="border-b border-[#DFD8C8] text-xs uppercase tracking-wider text-[#525D73]">
            <th className="py-3 pr-4">ID Laporan</th>
            <th className="py-3 pr-4">Judul Persoalan</th>
            <th className="py-3 pr-4">Wilayah</th>
            <th className="py-3 pr-4">Kategori</th>
            <th className="py-3 pr-4">EWS</th>
            <th className="py-3 pr-4">Status</th>
            <th className="py-3 pr-4">Tanggal</th>
            <th className="py-3 text-right">Tindakan</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#DFD8C8]">
          {rows.map((r) => (
            <tr key={r.id} className="hover:bg-[#FAF8F4]">
              <td className="py-3 pr-4 font-mono-num text-xs font-bold text-[#048797] whitespace-nowrap">
                {r.id}
              </td>
              <td className="py-3 pr-4 font-semibold text-[#182135] min-w-[200px]">{r.judul}</td>
              <td className="py-3 pr-4 whitespace-nowrap">{r.wilayah}</td>
              <td className="py-3 pr-4 whitespace-nowrap">{r.kategori}</td>
              <td className="py-3 pr-4 whitespace-nowrap">
                <EwsBadge ews={r.ews} size="sm" />
              </td>
              <td className="py-3 pr-4 whitespace-nowrap">
                <span className="px-2 py-0.5 rounded-lg bg-[#E5EFFB] text-[#023976] text-xs font-bold">
                  {r.status}
                </span>
              </td>
              <td className="py-3 pr-4 text-xs text-[#525D73] whitespace-nowrap">
                {formatTanggal(r.waktu)}
              </td>
              <td className="py-3 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => onDetail(r.id)}
                  className="btn-3d btn-3d-ivory !min-h-[34px] !px-3 !text-xs"
                >
                  Detail
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
