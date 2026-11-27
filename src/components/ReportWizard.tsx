import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  FileText,
  Lock,
  Send,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react';
import { KATEGORI_LIST, WILAYAH_LIST } from '../data/bersatuData';
import { isPusatRole, submitReportAsync } from '../services/bersatuStore';
import type { AttachmentMeta, Kategori, PublicUser, Wilayah } from '../types/bersatu';
import { LocationPinMap } from './LocationPinMap';

interface ReportWizardProps {
  internal?: boolean;
  user?: PublicUser | null;
  onSuccessNavigate: (
    route: 'beranda' | 'status' | 'p-laporan',
    prefill?: { id: string; token: string }
  ) => void;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

const STEPS = [
  { num: 1, label: 'Detail Kejadian & Peta Interaktif' },
  { num: 2, label: 'Bukti & Identitas (UU PDP)' },
];

export function ReportWizard({
  internal = false,
  user = null,
  onSuccessNavigate,
  onToast,
}: ReportWizardProps) {
  const lockedWilayah = Boolean(internal && user && !isPusatRole(user.role));

  const [step, setStep] = useState<1 | 2>(1);
  const [kategori, setKategori] = useState<Kategori | ''>('');
  const [judul, setJudul] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [kejadian, setKejadian] = useState(() => new Date().toISOString().slice(0, 10));

  // Koordinat & Detail Wilayah Administratif Opsional (PRD Bab 4.1)
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [wilayah, setWilayah] = useState<Wilayah | ''>(
    lockedWilayah && user && user.wilayah !== 'Semua Wilayah' ? user.wilayah : ''
  );
  const [adminOpen, setAdminOpen] = useState(lockedWilayah);
  const [kecamatan, setKecamatan] = useState('');
  const [desa, setDesa] = useState('');
  const [alamat, setAlamat] = useState('');

  // Langkah 2: Bukti & Identitas
  const [files, setFiles] = useState<File[]>([]);
  const [nama, setNama] = useState('');
  const [kontak, setKontak] = useState('');
  const [setuju, setSetuju] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ id: string; token: string } | null>(null);

  const validateStep = (targetStep: 1 | 2): Record<string, string> => {
    const e: Record<string, string> = {};
    if (targetStep === 1) {
      if (!kategori) e.kategori = 'Pilih kategori persoalan.';
      if (judul.trim().length < 5) e.judul = 'Judul ringkas minimal 5 karakter.';
      if (deskripsi.trim().length < 10)
        e.deskripsi = 'Uraikan kronologi ringkas secara jelas (minimal 10 karakter).';
      if (!kejadian) e.kejadian = 'Pilih tanggal kejadian.';
    }
    if (targetStep === 2 && !internal) {
      if (nama.trim().length < 2) e.nama = 'Nama atau inisial pelapor wajib diisi.';
      if (kontak.trim().length < 8)
        e.kontak = 'Nomor WhatsApp aktif diperlukan untuk konfirmasi verifikator.';
      if (!setuju) e.setuju = 'Anda harus menyetujui pernyataan perlindungan data UU PDP.';
    }
    return e;
  };

  const handleNext = () => {
    const e = validateStep(1);
    setErrors(e);
    if (Object.keys(e).length === 0) {
      setStep(2);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setErrors({});
    setStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []);
    const next = [...files];
    for (const f of picked) {
      if (next.length >= 5) {
        onToast('Maksimal 5 berkas lampiran.', 'err');
        break;
      }
      if (f.size > 10485760) {
        onToast(`Berkas "${f.name}" melebihi batas 10 MB.`, 'err');
        continue;
      }
      next.push(f);
    }
    setFiles(next);
    e.target.value = '';
  };

  const handleSubmit = async () => {
    const e1 = validateStep(1);
    if (Object.keys(e1).length > 0) {
      setErrors(e1);
      setStep(1);
      return;
    }
    const e2 = validateStep(2);
    setErrors(e2);
    if (Object.keys(e2).length > 0) return;
    if (!kategori) return;

    setSubmitting(true);
    try {
      const prepared = await Promise.all(
        files.map(
          (f, idx) =>
            new Promise<AttachmentMeta>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => {
                const dataStr = typeof reader.result === 'string' ? reader.result : '';
                resolve({
                  id: `att-${Date.now()}-${idx}`,
                  n: f.name,
                  m: f.type,
                  size: f.size,
                  dataUrl: dataStr && f.size < 450000 ? dataStr : undefined,
                });
              };
              reader.readAsDataURL(f);
            })
        )
      );

      const res = await submitReportAsync(
        {
          kategori,
          judul,
          deskripsi,
          kejadian,
          wilayah,
          kecamatan,
          desa,
          alamat,
          lat,
          lng,
          nama,
          kontak,
          lampiran: prepared,
        },
        internal ? user : null
      );

      setSubmitted(res);
      onToast('Laporan berhasil diterima dan terlindungi enkripsi.');
    } catch {
      onToast('Gagal mengirim laporan. Silakan coba lagi.', 'err');
    } finally {
      setSubmitting(false);
    }
  };

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val).then(
      () => onToast(`${label} disalin ke papan klip.`),
      () => onToast(`Salin manual: ${val}`)
    );
  };

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="card-3d p-8 sm:p-10 text-center"
      >
        <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-[#DDF3E2] text-[#188830] flex items-center justify-center shadow-[0_5px_0_#B4DFBF]">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#023976] mb-2">
          Laporan Dini Berhasil Diterima
        </h2>
        <p className="text-[#525D73] max-w-md mx-auto text-sm sm:text-base mb-7">
          Simpan ID Laporan dan Kode Pelacakan 8-karakter berikut untuk memantau respons resmi
          Penyuluh Agama &amp; FKUB secara transparan.
        </p>

        <div className="max-w-md mx-auto space-y-4 mb-8">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-widest text-[#525D73] mb-1.5">
              ID Laporan
            </span>
            <div className="flex items-center justify-between gap-2 bg-[#EFEBE1] border-2 border-dashed border-[#023976]/35 rounded-xl px-4 py-3 shadow-[inset_0_2px_4px_rgba(0,0,0,0.04)]">
              <span className="font-mono-num text-lg sm:text-xl font-bold text-[#023976] tracking-wider">
                {submitted.id}
              </span>
              <button
                type="button"
                onClick={() => copyText(submitted.id, 'ID Laporan')}
                className="btn-3d btn-3d-ivory !min-h-[34px] !px-3 !text-xs"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin
              </button>
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-bold uppercase tracking-widest text-[#525D73] mb-1.5">
              Kode Pelacakan 8-Karakter Rahasia
            </span>
            <div className="flex items-center justify-between gap-2 bg-[#EFEBE1] border-2 border-dashed border-[#023976]/35 rounded-xl px-4 py-3 shadow-[inset_0_2px_4px_rgba(0,0,0,0.04)]">
              <span className="font-mono-num text-lg sm:text-xl font-bold text-[#023976] tracking-widest">
                {submitted.token}
              </span>
              <button
                type="button"
                onClick={() => copyText(submitted.token, 'Kode Pelacakan')}
                className="btn-3d btn-3d-ivory !min-h-[34px] !px-3 !text-xs"
              >
                <Copy className="w-3.5 h-3.5" />
                Salin
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {internal ? (
            <button
              type="button"
              onClick={() => onSuccessNavigate('p-laporan')}
              className="btn-3d btn-3d-navy"
            >
              Lihat Daftar Laporan
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onSuccessNavigate('status', submitted)}
                className="btn-3d btn-3d-navy"
              >
                Lacak Status Laporan
              </button>
              <button
                type="button"
                onClick={() => onSuccessNavigate('beranda')}
                className="btn-3d btn-3d-gold"
              >
                Selesai &amp; Kembali
              </button>
            </>
          )}
        </div>
      </motion.div>
    );
  }

  const inputBase =
    'w-full rounded-xl border border-[#DFD8C8] bg-white px-4 py-2.5 text-[15px] text-[#182135] shadow-[inset_0_2px_4px_rgba(2,57,118,0.04)] transition focus:border-[#023976] focus:outline-none focus:ring-2 focus:ring-[#0B6FBF]/20';

  return (
    <div>
      {/* Express 2-Step Indicator */}
      <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-7">
        {STEPS.map((s) => {
          const active = s.num === step;
          const done = s.num < step;
          return (
            <li
              key={s.num}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 border transition-all ${
                active
                  ? 'bg-[#023976] text-white border-[#01264F] shadow-[0_4px_0_#011936,0_10px_18px_-6px_rgba(2,57,118,0.35)] -translate-y-0.5'
                  : done
                  ? 'bg-[#DDF3E2] text-[#188830] border-[#188830]/30 shadow-[0_3px_0_#B4DFBF]'
                  : 'bg-white text-[#525D73] border-[#DFD8C8] shadow-[0_3px_0_#E6DFCE]'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                  active
                    ? 'bg-[#F0AF10] text-[#012147]'
                    : done
                    ? 'bg-[#188830] text-white'
                    : 'bg-[#EFEBE1] text-[#525D73]'
                }`}
              >
                {done ? '✓' : s.num}
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] uppercase tracking-wider opacity-75 font-bold">
                  Bagian {s.num} dari 2
                </span>
                <span className="block text-xs sm:text-sm font-bold leading-tight truncate">
                  {s.label}
                </span>
              </div>
            </li>
          );
        })}
      </ol>

      {/* Main 3D Card */}
      <div className="card-3d p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFD8C8] pb-4 mb-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#023976] m-0">
              {STEPS[step - 1].label}
            </h2>
            {!internal && (
              <p className="text-xs text-[#525D73] mt-1 mb-0">
                Tanpa perlu menilai tingkat urgensi teknis — cukup ceritakan fakta secara ringkas.
              </p>
            )}
          </div>
          <span className="font-mono-num text-xs font-bold text-[#048797]">
            Langkah {step} / 2
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            {step === 1 && (
              <div className="space-y-6">
                {/* Fakta Utama Kejadian */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="f-kategori" className="block text-sm font-semibold text-[#182135] mb-1.5">
                      Kategori Persoalan
                    </label>
                    <select
                      id="f-kategori"
                      value={kategori}
                      onChange={(e) => setKategori(e.target.value as Kategori | '')}
                      className={`${inputBase} ${errors.kategori ? '!border-[#C62828]' : ''}`}
                    >
                      <option value="">Pilih kategori…</option>
                      {KATEGORI_LIST.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                    {errors.kategori && (
                      <p className="text-xs font-semibold text-[#C62828] mt-1">{errors.kategori}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="f-kejadian" className="block text-sm font-semibold text-[#182135] mb-1.5">
                      Tanggal Kejadian
                    </label>
                    <input
                      id="f-kejadian"
                      type="date"
                      value={kejadian}
                      max={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setKejadian(e.target.value)}
                      className={`${inputBase} ${errors.kejadian ? '!border-[#C62828]' : ''}`}
                    />
                    {errors.kejadian && (
                      <p className="text-xs font-semibold text-[#C62828] mt-1">{errors.kejadian}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="f-judul" className="block text-sm font-semibold text-[#182135] mb-1.5">
                      Judul / Ringkasan Kejadian
                    </label>
                    <input
                      id="f-judul"
                      type="text"
                      value={judul}
                      onChange={(e) => setJudul(e.target.value)}
                      placeholder="Contoh: Koordinasi akses parkir kegiatan warga atau klarifikasi rumor"
                      className={`${inputBase} ${errors.judul ? '!border-[#C62828]' : ''}`}
                    />
                    {errors.judul && (
                      <p className="text-xs font-semibold text-[#C62828] mt-1">{errors.judul}</p>
                    )}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="f-deskripsi" className="block text-sm font-semibold text-[#182135] mb-1.5">
                      Kronologi Ringkas
                    </label>
                    <textarea
                      id="f-deskripsi"
                      rows={4}
                      maxLength={1000}
                      value={deskripsi}
                      onChange={(e) => setDeskripsi(e.target.value)}
                      placeholder="Tuliskan peristiwa secara faktual, objektif, dan tenang..."
                      className={`${inputBase} ${errors.deskripsi ? '!border-[#C62828]' : ''}`}
                    />
                    <p className="text-xs text-[#525D73] mt-1 mb-0">
                      Ringkas dan faktual ({deskripsi.length}/1000 karakter).
                    </p>
                    {errors.deskripsi && (
                      <p className="text-xs font-semibold text-[#C62828] mt-1">{errors.deskripsi}</p>
                    )}
                  </div>
                </div>

                {/* Peta Interaktif Pin-Drop + Koordinat */}
                <div className="pt-5 border-t border-[#DFD8C8] space-y-4">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#023976] mb-1">
                      Pin-Drop Lokasi Kejadian &amp; Koordinat
                    </h3>
                    <p className="text-xs text-[#525D73] m-0">
                      Gunakan tombol GPS otomatis, pilih salah satu kab/kota Kaltara, atau ketuk peta untuk menjatuhkan pin.
                    </p>
                  </div>

                  <LocationPinMap
                    lat={lat}
                    lng={lng}
                    onToast={onToast}
                    onChangeCoordinates={(nextLat, nextLng, detectedWilayah) => {
                      setLat(nextLat);
                      setLng(nextLng);
                      if (!lockedWilayah) {
                        setWilayah(detectedWilayah);
                      }
                    }}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="f-lat" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
                        Koordinat Latitude
                      </label>
                      <input
                        id="f-lat"
                        type="text"
                        value={lat}
                        onChange={(e) => setLat(e.target.value)}
                        placeholder="3.327400"
                        className={`${inputBase} font-mono-num`}
                      />
                    </div>
                    <div>
                      <label htmlFor="f-lng" className="block text-xs font-bold uppercase tracking-wider text-[#525D73] mb-1.5">
                        Koordinat Longitude
                      </label>
                      <input
                        id="f-lng"
                        type="text"
                        value={lng}
                        onChange={(e) => setLng(e.target.value)}
                        placeholder="117.578500"
                        className={`${inputBase} font-mono-num`}
                      />
                    </div>
                  </div>
                </div>

                {/* Detail Wilayah Administratif Opsional */}
                <div className="rounded-xl border border-[#DFD8C8] bg-[#FAF8F4] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setAdminOpen((v) => !v)}
                    className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#EFEBE1]/60 transition"
                  >
                    <div>
                      <span className="block text-sm font-bold text-[#023976]">
                        Detail Wilayah Administratif (Opsional)
                      </span>
                      <span className="block text-xs text-[#525D73]">
                        {wilayah
                          ? `Terpilih: ${wilayah}${kecamatan ? `, Kec. ${kecamatan}` : ''}`
                          : 'Terisi otomatis dari titik peta atau dapat Anda lewati'}
                      </span>
                    </div>
                    {adminOpen ? (
                      <ChevronUp className="w-4 h-4 text-[#023976] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#023976] shrink-0" />
                    )}
                  </button>

                  {adminOpen && (
                    <div className="p-4 pt-2 border-t border-[#DFD8C8] grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white">
                      <div>
                        <label htmlFor="f-wilayah" className="block text-xs font-semibold text-[#182135] mb-1">
                          Kabupaten / Kota (Opsional)
                        </label>
                        <select
                          id="f-wilayah"
                          disabled={lockedWilayah}
                          value={wilayah}
                          onChange={(e) => setWilayah(e.target.value as Wilayah | '')}
                          className={`${inputBase} disabled:bg-[#EFEBE1]`}
                        >
                          <option value="">Otomatis dari pin peta / Pilih wilayah…</option>
                          {WILAYAH_LIST.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="f-kecamatan" className="block text-xs font-semibold text-[#182135] mb-1">
                          Kecamatan (Opsional)
                        </label>
                        <input
                          id="f-kecamatan"
                          type="text"
                          value={kecamatan}
                          onChange={(e) => setKecamatan(e.target.value)}
                          placeholder="Contoh: Tarakan Tengah"
                          className={inputBase}
                        />
                      </div>

                      <div>
                        <label htmlFor="f-desa" className="block text-xs font-semibold text-[#182135] mb-1">
                          Desa / Kelurahan (Opsional)
                        </label>
                        <input
                          id="f-desa"
                          type="text"
                          value={desa}
                          onChange={(e) => setDesa(e.target.value)}
                          placeholder="Contoh: Karang Anyar"
                          className={inputBase}
                        />
                      </div>

                      <div>
                        <label htmlFor="f-alamat" className="block text-xs font-semibold text-[#182135] mb-1">
                          Patokan / Nama Lokasi (Opsional)
                        </label>
                        <input
                          id="f-alamat"
                          type="text"
                          value={alamat}
                          onChange={(e) => setAlamat(e.target.value)}
                          placeholder="Nama jalan, fasilitas umum, atau rumah ibadah"
                          className={inputBase}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-6">
                {/* Summary Preview */}
                <div className="rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] p-4 sm:p-5 space-y-1.5 text-sm">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#048797] mb-2">
                    Ringkasan Kejadian
                  </p>
                  <p className="m-0">
                    <strong className="text-[#023976]">Kategori &amp; Tanggal:</strong> {kategori} &middot; {kejadian}
                  </p>
                  <p className="m-0">
                    <strong className="text-[#023976]">Judul:</strong> {judul}
                  </p>
                  <p className="m-0">
                    <strong className="text-[#023976]">Lokasi:</strong>{' '}
                    {[alamat, desa, kecamatan, wilayah].filter(Boolean).join(', ') ||
                      (lat && lng
                        ? `Koordinat (${lat}, ${lng})`
                        : 'Akan diarahkan otomatis ke posko terdekat')}
                  </p>
                </div>

                {/* Upload Berkas/Foto Bukti */}
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#023976] mb-1">
                      Unggah Berkas / Foto Bukti (Opsional)
                    </h3>
                    <p className="text-xs text-[#525D73] m-0">
                      Foto lokasi, tangkapan layar, atau dokumen pendukung (JPG, PNG, PDF; maks. 5 berkas, 10 MB/file).
                    </p>
                  </div>

                  <label
                    htmlFor="f-file"
                    className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#C9C0AA] bg-[#F8F7F4] px-6 py-7 text-center cursor-pointer transition hover:border-[#023976] hover:bg-[#EFEBE1]/60"
                  >
                    <UploadCloud className="w-9 h-9 text-[#023976] mb-2" />
                    <span className="font-semibold text-[#023976] text-sm">
                      Klik untuk memilih foto atau dokumen bukti
                    </span>
                    <span className="text-xs text-[#525D73] mt-1">
                      JPG, PNG, PDF &middot; {files.length}/5 berkas terpilih
                    </span>
                    <input
                      id="f-file"
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,application/pdf"
                      onChange={handleFilesChange}
                      className="sr-only"
                    />
                  </label>

                  {files.length > 0 && (
                    <ul className="space-y-2">
                      {files.map((f, idx) => (
                        <li
                          key={`${f.name}-${idx}`}
                          className="flex items-center gap-3 rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-4 py-2.5"
                        >
                          <FileText className="w-4 h-4 text-[#023976] shrink-0" />
                          <span className="flex-1 text-sm font-medium text-[#182135] truncate">
                            {f.name}{' '}
                            <span className="text-[#525D73] font-mono-num text-xs">
                              ({(f.size / 1048576).toFixed(2)} MB)
                            </span>
                          </span>
                          <button
                            type="button"
                            onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label={`Hapus ${f.name}`}
                            className="p-1.5 rounded-lg text-[#525D73] hover:text-[#C62828] hover:bg-[#FDE3E1] transition cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Identitas & Perlindungan UU PDP */}
                {!internal && (
                  <div className="pt-5 border-t border-[#DFD8C8] space-y-4">
                    <div className="flex items-start gap-3 rounded-xl bg-[#E5EFFB]/70 border border-[#C4D9F2] p-4">
                      <Lock className="w-5 h-5 text-[#023976] shrink-0 mt-0.5" />
                      <div className="text-xs text-[#182135] leading-relaxed">
                        <strong className="block text-[#023976] mb-0.5">
                          Perlindungan Identitas &amp; Enkripsi UU PDP (UU No. 27 Tahun 2022)
                        </strong>
                        Nama pelapor dan nomor WhatsApp dienkripsi secara privat, hanya dapat dibuka
                        oleh Tim Verifikator Kemenag/FKUB berwenang, dan tidak pernah dipublikasikan.
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="f-nama" className="block text-sm font-semibold text-[#182135] mb-1.5">
                          Nama Lengkap / Inisial Pelapor
                        </label>
                        <input
                          id="f-nama"
                          type="text"
                          value={nama}
                          onChange={(e) => setNama(e.target.value)}
                          placeholder="Dilindungi privasi (hanya untuk petugas)"
                          className={`${inputBase} ${errors.nama ? '!border-[#C62828]' : ''}`}
                        />
                        {errors.nama && (
                          <p className="text-xs font-semibold text-[#C62828] mt-1">{errors.nama}</p>
                        )}
                      </div>

                      <div>
                        <label htmlFor="f-kontak" className="block text-sm font-semibold text-[#182135] mb-1.5">
                          Nomor WhatsApp (Terenkripsi)
                        </label>
                        <input
                          id="f-kontak"
                          type="tel"
                          value={kontak}
                          onChange={(e) => setKontak(e.target.value)}
                          placeholder="Contoh: 0812-xxxx-xxxx"
                          className={`${inputBase} font-mono-num ${errors.kontak ? '!border-[#C62828]' : ''}`}
                        />
                        {errors.kontak && (
                          <p className="text-xs font-semibold text-[#C62828] mt-1">{errors.kontak}</p>
                        )}
                      </div>
                    </div>

                    <label className="flex items-start gap-3 rounded-xl border border-[#DFD8C8] bg-[#FAF8F4] p-4 cursor-pointer">
                      <input
                        id="f-setuju"
                        type="checkbox"
                        checked={setuju}
                        onChange={(e) => setSetuju(e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-[#C9C0AA] text-[#023976]"
                      />
                      <span className="text-sm text-[#182135] leading-relaxed">
                        Saya menyatakan informasi yang disampaikan adalah benar dan menyetujui pemrosesan
                        data secara rahasia sesuai ketentuan UU Perlindungan Data Pribadi untuk
                        ditindaklanjuti secara damai.
                      </span>
                    </label>
                    {errors.setuju && (
                      <p className="text-xs font-semibold text-[#C62828] m-0">{errors.setuju}</p>
                    )}
                  </div>
                )}

                {internal && user && (
                  <div className="flex items-center gap-3 rounded-xl bg-[#DDF3E2]/60 border border-[#B4DFBF] p-4 text-xs text-[#182135]">
                    <ShieldCheck className="w-5 h-5 text-[#188830] shrink-0" />
                    <span>
                      Dicatat sebagai laporan resmi petugas: <strong>{user.nama}</strong> ({user.instansi}).
                    </span>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between gap-4 mt-6">
        <button
          type="button"
          onClick={handleBack}
          disabled={step === 1 || submitting}
          className="btn-3d btn-3d-ivory"
        >
          <ChevronLeft className="w-4 h-4" />
          Kembali
        </button>

        {step === 1 ? (
          <button type="button" onClick={handleNext} className="btn-3d btn-3d-navy">
            Lanjutkan ke Bukti &amp; Identitas
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="btn-3d btn-3d-gold"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Mengirim berkas…' : 'Kirim Laporan Resmi'}
          </button>
        )}
      </div>
    </div>
  );
}
