export type Wilayah =
  | 'Kota Tarakan'
  | 'Kabupaten Bulungan'
  | 'Kabupaten Malinau'
  | 'Kabupaten Nunukan'
  | 'Kabupaten Tana Tidung';

export type Kategori =
  | 'Kerukunan'
  | 'Rumah Ibadah'
  | 'Dialog Lintas Agama'
  | 'Edukasi'
  | 'Sosial'
  | 'Lainnya';

export type Urgensi = 'Rendah' | 'Sedang' | 'Tinggi';

export type EwsLevel = '' | 'Hijau' | 'Kuning' | 'Merah';

export type ReportStatus =
  | 'Baru'
  | 'Diverifikasi'
  | 'Didisposisi'
  | 'Dalam Penanganan'
  | 'Selesai';

export type UserRole =
  | 'Super Admin Kanwil'
  | 'Administrator Sistem'
  | 'Admin Kabupaten/Kota'
  | 'Penyuluh Agama'
  | 'Tokoh Agama/FKUB';

export interface UserRecord {
  un: string;
  passwordHash: string;
  nama: string;
  role: UserRole;
  instansi: string;
  wilayah: Wilayah | 'Semua Wilayah';
  aktif: 'Ya' | 'Tidak';
  masuk: string;
}

export interface PublicUser {
  un: string;
  nama: string;
  role: UserRole;
  instansi: string;
  wilayah: Wilayah | 'Semua Wilayah';
}

export interface AttachmentMeta {
  id: string;
  n: string;
  m: string;
  size?: number;
  dataUrl?: string;
}

export interface TimelineEntry {
  ke: string;
  ews: EwsLevel;
  waktu: string;
  oleh: string;
  catatan: string;
}

export interface ReportRecord {
  id: string;
  waktu: string;
  kategori: Kategori;
  urgensi: Urgensi;
  judul: string;
  deskripsi: string;
  kejadian: string;
  wilayah: Wilayah;
  kecamatan: string;
  desa: string;
  alamat: string;
  lat: string;
  lng: string;
  pelapor: string;
  kontak: string;
  token: string;
  status: ReportStatus;
  ews: EwsLevel;
  pj: string;
  pesan: string;
  lampiran: AttachmentMeta[];
  timeline: TimelineEntry[];
}

export interface MediaItem {
  id: string;
  jenis: 'Artikel' | 'Video' | 'Buku Saku' | 'Infografis';
  kategori: string;
  judul: string;
  ringkasan: string;
  konten: string;
  tanggal: string;
  durasiAtauHalaman?: string;
  url?: string;
}

export interface SpatialFacility {
  id: string;
  tipe: 'posko' | 'rumah-ibadah';
  nama: string;
  wilayah: Wilayah;
  alamat: string;
  keterangan: string;
  lat: number;
  lng: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  subtitle: string;
  location: string;
  image: string;
  featured?: boolean;
  wide?: boolean;
  description: string;
}

export type PublicPage =
  | 'beranda'
  | 'tentang'
  | 'media'
  | 'status'
  | 'kontak'
  | 'lapor'
  | 'masuk';

export type PrivatePage =
  | 'p-dashboard'
  | 'p-lapor'
  | 'p-peta'
  | 'p-laporan'
  | 'p-detail'
  | 'p-notif'
  | 'p-pengguna'
  | 'p-bantuan';

export type AppRoute = PublicPage | PrivatePage;

export interface ReportFilter {
  q?: string;
  wilayah?: string;
  kategori?: string;
  ews?: string;
  status?: string;
}

export interface DashboardData {
  kpi: {
    total: number;
    Hijau: number;
    Kuning: number;
    Merah: number;
    belum: number;
  };
  wil: Record<string, { total: number; Hijau: number; Kuning: number; Merah: number }>;
  kat: Record<string, number>;
  terbaru: ReportRecord[];
  updated: string;
}

export interface PublicTimelineStep {
  ke: string;
  waktu: string;
  catatan: string;
  petugas: string;
}

export interface StatusLookupResult {
  id: string;
  status: ReportStatus;
  tahap: number;
  waktu: string;
  pesan: string;
  pj?: string;
  dokumentasiDialog?: string;
  timelinePublic?: PublicTimelineStep[];
  wilayah: Wilayah;
  judul: string;
}

export interface NotifItem {
  id: string;
  teks: string;
  prioritas: 'DARURAT' | 'BARU' | 'INFO';
  waktu: string;
  baru: boolean;
}
