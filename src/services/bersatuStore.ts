import {
  INITIAL_REPORTS,
  INITIAL_USERS,
  MEDIA_ITEMS,
  PUSAT_ROLES,
  WILAYAH_LIST,
  WILAYAH_META,
  simpleHash,
} from '../data/bersatuData';
import type {
  AttachmentMeta,
  DashboardData,
  EwsLevel,
  Kategori,
  MediaItem,
  NotifItem,
  PublicTimelineStep,
  PublicUser,
  ReportFilter,
  ReportRecord,
  ReportStatus,
  StatusLookupResult,
  Urgensi,
  UserRecord,
  UserRole,
  Wilayah,
} from '../types/bersatu';

const REPORTS_KEY = 'bersatu_reports_v2';
const USERS_KEY = 'bersatu_users_v1';
const SESSION_KEY = 'bersatu_session_user_v1';

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function getReportsDb(): ReportRecord[] {
  const existing = readStorage<ReportRecord[] | null>(REPORTS_KEY, null);
  if (existing && Array.isArray(existing) && existing.length > 0) return existing;
  writeStorage(REPORTS_KEY, INITIAL_REPORTS);
  return [...INITIAL_REPORTS];
}

function saveReportsDb(list: ReportRecord[]): void {
  writeStorage(REPORTS_KEY, list);
}

function getUsersDb(): UserRecord[] {
  const existing = readStorage<UserRecord[] | null>(USERS_KEY, null);
  if (existing && Array.isArray(existing) && existing.length > 0) return existing;
  writeStorage(USERS_KEY, INITIAL_USERS);
  return [...INITIAL_USERS];
}

function saveUsersDb(list: UserRecord[]): void {
  writeStorage(USERS_KEY, list);
}

export function isPusatRole(role: string): boolean {
  return PUSAT_ROLES.includes(role);
}

export function isRoleAllowed(user: PublicUser, targetWilayah: Wilayah): boolean {
  if (isPusatRole(user.role)) return true;
  return user.wilayah === targetWilayah;
}

export function getAllReportsSnapshot(user: PublicUser): ReportRecord[] {
  const reports = getReportsDb();
  return reports.filter((r) => isRoleAllowed(user, r.wilayah));
}

export function mergeReportsFromSheet(
  user: PublicUser,
  incoming: ReportRecord[]
): { added: number; updated: number; total: number } {
  const current = getReportsDb();
  const next = [...current];
  let added = 0;
  let updated = 0;

  for (const row of incoming) {
    if (!row.id || !isRoleAllowed(user, row.wilayah)) continue;
    const idx = next.findIndex((r) => r.id === row.id);
    if (idx === -1) {
      next.push(row);
      added++;
    } else {
      const existing = next[idx];
      if (
        existing.status !== row.status ||
        existing.ews !== row.ews ||
        existing.pj !== row.pj ||
        existing.pesan !== row.pesan ||
        existing.judul !== row.judul
      ) {
        next[idx] = {
          ...existing,
          ...row,
          lampiran: existing.lampiran,
          timeline: row.timeline.length > 0 ? row.timeline : existing.timeline,
        };
        updated++;
      }
    }
  }

  saveReportsDb(next);
  return { added, updated, total: next.length };
}

export function getSessionUser(): PublicUser | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PublicUser;
    const users = getUsersDb();
    const match = users.find((u) => u.un === parsed.un && u.aktif === 'Ya');
    if (!match) return null;
    return {
      un: match.un,
      nama: match.nama,
      role: match.role,
      instansi: match.instansi,
      wilayah: match.wilayah,
    };
  } catch {
    return null;
  }
}

export async function restoreSessionAsync(): Promise<PublicUser | null> {
  return getSessionUser();
}

export async function loginUserAsync(username: string, password: string): Promise<PublicUser> {
  const u = username.trim().toLowerCase();
  const hash = simpleHash(password);
  const users = getUsersDb();
  const idx = users.findIndex((item) => item.un.toLowerCase() === u && item.passwordHash === hash);

  if (idx === -1) {
    throw new Error('Username atau password tidak sesuai.');
  }
  const found = users[idx];
  if (found.aktif !== 'Ya') {
    throw new Error('Akun Anda dinonaktifkan. Hubungi administrator.');
  }

  users[idx] = { ...found, masuk: new Date().toISOString() };
  saveUsersDb(users);

  const pub: PublicUser = {
    un: found.un,
    nama: found.nama,
    role: found.role,
    instansi: found.instansi,
    wilayah: found.wilayah,
  };
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(pub));
  } catch {
    // ignore
  }
  return pub;
}

export async function logoutUserAsync(): Promise<void> {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

function genReportId(wilayah: Wilayah): string {
  const codeMap: Record<Wilayah, string> = {
    'Kota Tarakan': 'TRK',
    'Kabupaten Bulungan': 'BLG',
    'Kabupaten Malinau': 'MLN',
    'Kabupaten Nunukan': 'NNK',
    'Kabupaten Tana Tidung': 'KTT',
  };
  const code = codeMap[wilayah] || 'KLT';
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `BST-${code}-${rand}`;
}

function genTrackingToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let t = '';
  for (let i = 0; i < 8; i++) t += chars.charAt(Math.floor(Math.random() * chars.length));
  return t;
}

export function detectNearestWilayah(latStr: string, lngStr: string): Wilayah {
  const lat = parseFloat(latStr);
  const lng = parseFloat(lngStr);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return 'Kota Tarakan';
  let best: Wilayah = 'Kota Tarakan';
  let bestDist = Infinity;
  for (const w of WILAYAH_LIST) {
    const meta = WILAYAH_META[w];
    const d = Math.hypot(lat - meta.lat, lng - meta.lng);
    if (d < bestDist) {
      bestDist = d;
      best = w;
    }
  }
  return best;
}

export interface SubmitReportInput {
  kategori: Kategori;
  urgensi?: Urgensi;
  judul: string;
  deskripsi: string;
  kejadian: string;
  wilayah?: Wilayah | '';
  kecamatan: string;
  desa: string;
  alamat: string;
  lat: string;
  lng: string;
  nama: string;
  kontak: string;
  lampiran: AttachmentMeta[];
}

export async function submitReportAsync(
  input: SubmitReportInput,
  user: PublicUser | null
): Promise<{ id: string; token: string }> {
  const resolvedWilayah: Wilayah =
    input.wilayah && WILAYAH_LIST.includes(input.wilayah as Wilayah)
      ? (input.wilayah as Wilayah)
      : detectNearestWilayah(input.lat, input.lng);

  const reports = getReportsDb();
  const id = genReportId(resolvedWilayah);
  const token = genTrackingToken();
  const now = new Date().toISOString();

  const record: ReportRecord = {
    id,
    waktu: now,
    kategori: input.kategori,
    urgensi: input.urgensi || 'Sedang',
    judul: input.judul.trim(),
    deskripsi: input.deskripsi.trim(),
    kejadian: input.kejadian,
    wilayah: resolvedWilayah,
    kecamatan: input.kecamatan.trim(),
    desa: input.desa.trim(),
    alamat: input.alamat.trim(),
    lat: input.lat.trim(),
    lng: input.lng.trim(),
    pelapor: user ? `[Internal] ${user.nama}` : input.nama.trim() || 'Pelapor Terlindungi',
    kontak: user ? `[Internal] ${user.instansi}` : input.kontak.trim() || '-',
    token,
    status: 'Baru',
    ews: '',
    pj: '',
    pesan: 'Laporan telah diterima sistem secara terenkripsi dan menunggu asesmen Tim Verifikator Kemenag/FKUB.',
    lampiran: input.lampiran,
    timeline: [
      {
        ke: 'Laporan Diterima',
        ews: '',
        waktu: now,
        oleh: user ? user.nama : 'Masyarakat (Publik)',
        catatan: 'Laporan masuk ke portal BERSATU dengan perlindungan data UU PDP.',
      },
    ],
  };

  reports.push(record);
  saveReportsDb(reports);
  return { id, token };
}

export async function checkReportStatusAsync(
  id: string,
  token: string
): Promise<StatusLookupResult> {
  const cleanId = id.trim().toUpperCase();
  const cleanTok = token.trim().toUpperCase();
  const reports = getReportsDb();
  const found = reports.find(
    (r) => r.id.trim().toUpperCase() === cleanId && r.token.trim().toUpperCase() === cleanTok
  );

  if (!found) {
    throw new Error('Kombinasi ID laporan dan kode pelacakan tidak ditemukan.');
  }

  const stageMap: Record<ReportStatus, number> = {
    Baru: 0,
    Diverifikasi: 1,
    Didisposisi: 2,
    'Dalam Penanganan': 2,
    Selesai: 3,
  };

  const timelinePublic: PublicTimelineStep[] = (found.timeline || []).map((t) => ({
    ke: t.ke,
    waktu: t.waktu,
    catatan: t.catatan,
    petugas: t.oleh.includes('Publik') ? 'Sistem Portal BERSATU' : t.oleh,
  }));

  return {
    id: found.id,
    status: found.status,
    tahap: stageMap[found.status] ?? 1,
    waktu: found.waktu,
    pesan: found.pesan || 'Laporan dalam proses pantauan petugas.',
    pj: found.pj || `Tim Verifikator & FKUB ${found.wilayah}`,
    dokumentasiDialog:
      found.status === 'Selesai'
        ? 'Dokumentasi dialog kekeluargaan dan berita acara kesepahaman bersama telah diarsipkan oleh Penyuluh Agama & FKUB setempat.'
        : undefined,
    timelinePublic,
    wilayah: found.wilayah,
    judul: found.judul,
  };
}

export function getPublicMedia(): MediaItem[] {
  return MEDIA_ITEMS;
}

export async function getDashboardStatsAsync(
  user: PublicUser,
  filter: ReportFilter = {}
): Promise<DashboardData> {
  const reports = getReportsDb();
  const kpi = { total: 0, Hijau: 0, Kuning: 0, Merah: 0, belum: 0 };
  const wil: Record<string, { total: number; Hijau: number; Kuning: number; Merah: number }> = {};
  const kat: Record<string, number> = {};
  const terbaru: ReportRecord[] = [];

  for (let i = reports.length - 1; i >= 0; i--) {
    const r = reports[i];
    if (!isRoleAllowed(user, r.wilayah)) continue;
    if (filter.wilayah && r.wilayah !== filter.wilayah) continue;
    if (filter.kategori && r.kategori !== filter.kategori) continue;
    if (filter.ews && (filter.ews === '-' ? r.ews !== '' : r.ews !== filter.ews)) continue;

    kpi.total++;
    if (r.ews === 'Hijau') kpi.Hijau++;
    else if (r.ews === 'Kuning') kpi.Kuning++;
    else if (r.ews === 'Merah') kpi.Merah++;
    else kpi.belum++;

    if (!wil[r.wilayah]) wil[r.wilayah] = { total: 0, Hijau: 0, Kuning: 0, Merah: 0 };
    wil[r.wilayah].total++;
    if (r.ews === 'Hijau' || r.ews === 'Kuning' || r.ews === 'Merah') {
      wil[r.wilayah][r.ews]++;
    }

    kat[r.kategori] = (kat[r.kategori] || 0) + 1;

    if (terbaru.length < 5) {
      terbaru.push(r);
    }
  }

  return {
    kpi,
    wil,
    kat,
    terbaru,
    updated: new Date().toISOString(),
  };
}

export async function listReportsAsync(
  user: PublicUser,
  filter: ReportFilter = {},
  page = 1,
  size = 15,
  sort: keyof ReportRecord = 'waktu',
  dir: 'asc' | 'desc' = 'desc'
): Promise<{ rows: ReportRecord[]; total: number; page: number; size: number }> {
  const reports = getReportsDb();
  const q = (filter.q || '').trim().toLowerCase();

  const filtered = reports.filter((r) => {
    if (!isRoleAllowed(user, r.wilayah)) return false;
    if (
      q &&
      !r.id.toLowerCase().includes(q) &&
      !r.judul.toLowerCase().includes(q) &&
      !r.wilayah.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (filter.wilayah && r.wilayah !== filter.wilayah) return false;
    if (filter.kategori && r.kategori !== filter.kategori) return false;
    if (filter.ews && (filter.ews === '-' ? r.ews !== '' : r.ews !== filter.ews)) return false;
    if (filter.status && r.status !== filter.status) return false;
    return true;
  });

  filtered.sort((a, b) => {
    const va = String(a[sort] ?? '');
    const vb = String(b[sort] ?? '');
    if (dir === 'asc') return va.localeCompare(vb);
    return vb.localeCompare(va);
  });

  const start = (page - 1) * size;
  return {
    rows: filtered.slice(start, start + size),
    total: filtered.length,
    page,
    size,
  };
}

export async function getReportByIdAsync(user: PublicUser, id: string): Promise<ReportRecord> {
  const reports = getReportsDb();
  const found = reports.find((r) => r.id === id);
  if (!found) throw new Error('Laporan tidak ditemukan.');
  if (!isRoleAllowed(user, found.wilayah)) throw new Error('Akses ditolak untuk wilayah ini.');
  return found;
}

export async function updateReportByIdAsync(
  user: PublicUser,
  id: string,
  payload: {
    status: ReportStatus;
    ews: EwsLevel;
    pj: string;
    pesan: string;
    catatan: string;
  }
): Promise<ReportRecord> {
  const reports = getReportsDb();
  const idx = reports.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error('Laporan tidak ditemukan.');
  const target = reports[idx];
  if (!isRoleAllowed(user, target.wilayah)) throw new Error('Akses ditolak.');

  const updated: ReportRecord = {
    ...target,
    status: payload.status,
    ews: payload.ews,
    pj: payload.pj,
    pesan: payload.pesan,
    timeline: [
      ...target.timeline,
      {
        ke: payload.status,
        ews: payload.ews,
        waktu: new Date().toISOString(),
        oleh: `${user.nama} (${user.role})`,
        catatan: payload.catatan.trim() || 'Status diperbarui.',
      },
    ],
  };

  reports[idx] = updated;
  saveReportsDb(reports);
  return updated;
}

export async function downloadAttachmentAsync(
  _reportId: string,
  _index: number,
  att: AttachmentMeta
): Promise<string | null> {
  return att.dataUrl || null;
}

export interface MapPoint {
  id: string;
  lat: number;
  lng: number;
  judul: string;
  wilayah: Wilayah;
  kategori: Kategori;
  ews: EwsLevel;
  status: ReportStatus;
  waktu: string;
}

export async function getMapPointsAsync(
  user: PublicUser,
  filter: ReportFilter = {}
): Promise<MapPoint[]> {
  const reports = getReportsDb();
  return reports
    .filter((r) => {
      if (!r.lat || !r.lng) return false;
      if (!isRoleAllowed(user, r.wilayah)) return false;
      if (filter.wilayah && r.wilayah !== filter.wilayah) return false;
      if (filter.ews && (filter.ews === '-' ? r.ews !== '' : r.ews !== filter.ews)) return false;
      if (filter.status && r.status !== filter.status) return false;
      return true;
    })
    .map((r) => ({
      id: r.id,
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lng),
      judul: r.judul,
      wilayah: r.wilayah,
      kategori: r.kategori,
      ews: r.ews,
      status: r.status,
      waktu: r.waktu,
    }))
    .filter((p) => !Number.isNaN(p.lat) && !Number.isNaN(p.lng));
}

export async function getNotificationsAsync(
  user: PublicUser
): Promise<{ items: NotifItem[]; baru: number }> {
  const reports = getReportsDb();
  const items: NotifItem[] = [];
  let baru = 0;

  for (let i = reports.length - 1; i >= 0; i--) {
    const r = reports[i];
    if (!isRoleAllowed(user, r.wilayah)) continue;
    if (r.status === 'Baru' || r.ews === 'Merah') {
      if (r.status === 'Baru') baru++;
      if (items.length < 15) {
        items.push({
          id: r.id,
          teks: `[${r.wilayah}] ${r.judul}`,
          prioritas: r.ews === 'Merah' ? 'DARURAT' : r.status === 'Baru' ? 'BARU' : 'INFO',
          waktu: r.waktu,
          baru: r.status === 'Baru',
        });
      }
    }
  }
  return { items, baru };
}

export async function listUsersAsync(
  user: PublicUser
): Promise<Omit<UserRecord, 'passwordHash'>[]> {
  if (!isPusatRole(user.role)) throw new Error('Hak akses ditolak.');
  return getUsersDb().map(({ passwordHash: _pw, ...rest }) => rest);
}

export async function saveUserRecordAsync(
  user: PublicUser,
  payload: {
    un: string;
    nama: string;
    role: UserRole;
    instansi: string;
    wilayah: Wilayah | 'Semua Wilayah';
  }
): Promise<{ temp?: string; success: boolean }> {
  if (!isPusatRole(user.role)) throw new Error('Hak akses ditolak.');
  const un = payload.un.trim().toLowerCase();
  if (!un || !payload.nama.trim()) throw new Error('Username dan nama lengkap wajib diisi.');

  const users = getUsersDb();
  const idx = users.findIndex((u) => u.un.toLowerCase() === un);
  if (idx >= 0) {
    users[idx] = {
      ...users[idx],
      nama: payload.nama.trim(),
      role: payload.role,
      instansi: payload.instansi.trim(),
      wilayah: payload.wilayah,
    };
    saveUsersDb(users);
    return { success: true };
  } else {
    const temp = 'Bst' + Math.floor(100000 + Math.random() * 900000) + '!';
    users.push({
      un,
      passwordHash: simpleHash(temp),
      nama: payload.nama.trim(),
      role: payload.role,
      instansi: payload.instansi.trim(),
      wilayah: payload.wilayah,
      aktif: 'Ya',
      masuk: '',
    });
    saveUsersDb(users);
    return { temp, success: true };
  }
}

export async function toggleUserActiveAsync(user: PublicUser, targetUn: string): Promise<boolean> {
  if (!isPusatRole(user.role)) throw new Error('Hak akses ditolak.');
  if (targetUn === user.un) throw new Error('Tidak dapat menonaktifkan akun yang sedang digunakan.');
  const users = getUsersDb();
  const idx = users.findIndex((u) => u.un === targetUn);
  if (idx === -1) throw new Error('User tidak ditemukan.');
  users[idx] = {
    ...users[idx],
    aktif: users[idx].aktif === 'Ya' ? 'Tidak' : 'Ya',
  };
  saveUsersDb(users);
  return true;
}

export function formatTanggal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
}
