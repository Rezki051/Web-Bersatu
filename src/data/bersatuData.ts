import type {
  EwsLevel,
  GalleryItem,
  Kategori,
  MediaItem,
  ReportRecord,
  ReportStatus,
  SpatialFacility,
  UserRecord,
  Wilayah,
} from '../types/bersatu';

export const HERO_IMAGE = '/src/assets/images/hero_nusantara_harmony_1794817161861.jpg';
export const LOGO_IMAGE = '/src/assets/images/bersatu-logo.webp';

export const WILAYAH_LIST: Wilayah[] = [
  'Kota Tarakan',
  'Kabupaten Bulungan',
  'Kabupaten Malinau',
  'Kabupaten Nunukan',
  'Kabupaten Tana Tidung',
];

export const WILAYAH_META: Record<
  Wilayah,
  {
    kode: string;
    ibukota: string;
    koordinator: string;
    statusSiaga: string;
    jumlahPenyuluh: number;
    poskoLokasi: string;
    lat: number;
    lng: number;
  }
> = {
  'Kota Tarakan': {
    kode: 'TRK',
    ibukota: 'Tarakan',
    koordinator: 'Posko Kemenag & FKUB Kota Tarakan',
    statusSiaga: 'Siaga Aktif 24 Jam',
    jumlahPenyuluh: 42,
    poskoLokasi: 'Jl. Jenderal Sudirman, Tarakan Tengah',
    lat: 3.3274,
    lng: 117.5785,
  },
  'Kabupaten Bulungan': {
    kode: 'BLG',
    ibukota: 'Tanjung Selor',
    koordinator: 'Posko Kanwil & Kemenag Kab. Bulungan',
    statusSiaga: 'Siaga Induk Provinsi',
    jumlahPenyuluh: 38,
    poskoLokasi: 'Kompleks Perkantoran Tanjung Selor',
    lat: 2.8427,
    lng: 117.3676,
  },
  'Kabupaten Malinau': {
    kode: 'MLN',
    ibukota: 'Malinau Kota',
    koordinator: 'Posko Kemenag & FKUB Kab. Malinau',
    statusSiaga: 'Siaga Pedalaman & Adat',
    jumlahPenyuluh: 31,
    poskoLokasi: 'Pusat Pemerintahan Kab. Malinau',
    lat: 3.5844,
    lng: 116.6383,
  },
  'Kabupaten Nunukan': {
    kode: 'NNK',
    ibukota: 'Nunukan',
    koordinator: 'Posko Perbatasan & Kemenag Kab. Nunukan',
    statusSiaga: 'Siaga Perbatasan NKRI',
    jumlahPenyuluh: 36,
    poskoLokasi: 'Nunukan & Pulau Sebatik',
    lat: 4.1357,
    lng: 117.6656,
  },
  'Kabupaten Tana Tidung': {
    kode: 'KTT',
    ibukota: 'Tideng Pale',
    koordinator: 'Posko Kemenag & FKUB Kab. Tana Tidung',
    statusSiaga: 'Siaga Aktif',
    jumlahPenyuluh: 22,
    poskoLokasi: 'Tideng Pale, Kec. Sesayap',
    lat: 3.5519,
    lng: 116.9242,
  },
};

export const SPATIAL_FACILITIES: SpatialFacility[] = [
  {
    id: 'posko-trk',
    tipe: 'posko',
    nama: 'Posko FKUB & Kemenag Kota Tarakan',
    wilayah: 'Kota Tarakan',
    alamat: 'Jl. Jenderal Sudirman No. 18, Tarakan Tengah',
    keterangan: 'Sekretariat bersama mediasi & penyuluh agama Kota Tarakan',
    lat: 3.3145,
    lng: 117.5912,
  },
  {
    id: 'posko-blg',
    tipe: 'posko',
    nama: 'Posko Induk Kanwil Kemenag Kaltara & FKUB Bulungan',
    wilayah: 'Kabupaten Bulungan',
    alamat: 'Jl. Agathis, Tanjung Selor',
    keterangan: 'Pusat komando EWS Provinsi Kalimantan Utara',
    lat: 2.8389,
    lng: 117.3642,
  },
  {
    id: 'posko-mln',
    tipe: 'posko',
    nama: 'Posko FKUB & Kemenag Kab. Malinau',
    wilayah: 'Kabupaten Malinau',
    alamat: 'Jl. Raja Pandita, Malinau Kota',
    keterangan: 'Koordinator penyuluh lintas iman & lembaga adat',
    lat: 3.591,
    lng: 116.6415,
  },
  {
    id: 'posko-nnk',
    tipe: 'posko',
    nama: 'Posko Perbatasan Kemenag & FKUB Nunukan',
    wilayah: 'Kabupaten Nunukan',
    alamat: 'Jl. Tien Soeharto, Nunukan Timur',
    keterangan: 'Posko respon cepat kawasan perbatasan Nunukan-Sebatik',
    lat: 4.1385,
    lng: 117.662,
  },
  {
    id: 'posko-ktt',
    tipe: 'posko',
    nama: 'Posko FKUB & Kemenag Tana Tidung',
    wilayah: 'Kabupaten Tana Tidung',
    alamat: 'Jl. Perintis, Tideng Pale, Sesayap',
    keterangan: 'Posko penyuluh kerukunan Kabupaten Tana Tidung',
    lat: 3.5535,
    lng: 116.9195,
  },
  {
    id: 'ri-trk-1',
    tipe: 'rumah-ibadah',
    nama: 'Masjid Agung Al-Maarif & Kawasan Ibadah Tarakan',
    wilayah: 'Kota Tarakan',
    alamat: 'Karang Anyar, Tarakan Barat',
    keterangan: 'Simpul dialog takmir masjid dan pengurus gereja sekitar',
    lat: 3.3188,
    lng: 117.5815,
  },
  {
    id: 'ri-blg-1',
    tipe: 'rumah-ibadah',
    nama: 'Kompleks Rumah Ibadah Agung Tanjung Selor',
    wilayah: 'Kabupaten Bulungan',
    alamat: 'Tanjung Selor Hilir, Bulungan',
    keterangan: 'Zona kerukunan lintas rumah ibadah Tanjung Selor',
    lat: 2.8482,
    lng: 117.3728,
  },
  {
    id: 'ri-mln-1',
    tipe: 'rumah-ibadah',
    nama: 'Gereja Kemah Injil & Masjid Raya Malinau Kota',
    wilayah: 'Kabupaten Malinau',
    alamat: 'Malinau Kota',
    keterangan: 'Titik kegiatan sosial bersama pemuda lintas iman',
    lat: 3.5812,
    lng: 116.6345,
  },
  {
    id: 'ri-nnk-1',
    tipe: 'rumah-ibadah',
    nama: 'Masjid Al-Mujahidin & Gereja Toraja Nunukan',
    wilayah: 'Kabupaten Nunukan',
    alamat: 'Nunukan Tengah',
    keterangan: 'Simpul kerukunan warga perbatasan',
    lat: 4.1312,
    lng: 117.6574,
  },
  {
    id: 'ri-ktt-1',
    tipe: 'rumah-ibadah',
    nama: 'Masjid Agung At-Taqwa Tideng Pale',
    wilayah: 'Kabupaten Tana Tidung',
    alamat: 'Tideng Pale, Kec. Sesayap',
    keterangan: 'Pusat kegiatan keagamaan & bakti sosial warga',
    lat: 3.5578,
    lng: 116.9102,
  },
];

export interface EwsMatrixRow {
  ews: Exclude<EwsLevel, ''>;
  levelLabel: string;
  bobot: string;
  sla: string;
  kriteria: string;
  disposisi: string;
}

export const EWS_MATRIX_GUIDE: EwsMatrixRow[] = [
  {
    ews: 'Hijau',
    levelLabel: 'Kondusif / Rendah',
    bobot: 'Rendah (Level 1)',
    sla: 'Pemantauan Berkala (<= 72 jam)',
    kriteria:
      'Situasi harmonis; dinamika administratif ringan atau koordinasi jadwal kegiatan yang diselesaikan damai di tingkat RT/Desa.',
    disposisi: 'Penyuluh Agama Kecamatan, Pengurus Rumah Ibadah & Tokoh RT/Desa',
  },
  {
    ews: 'Kuning',
    levelLabel: 'Waspada / Sedang',
    bobot: 'Sedang (Level 2)',
    sla: 'SLA < 24 jam',
    kriteria:
      'Terdapat potensi kesalahpahaman sosial, sengketa pemanfaatan ruang publik, atau rumor yang membutuhkan fasilitasi dialog terstruktur.',
    disposisi: 'Kemenag Kab/Kota, Pokja Mediasi FKUB & Camat/Lurah',
  },
  {
    ews: 'Merah',
    levelLabel: 'Darurat / Tinggi',
    bobot: 'Tinggi (Level 3)',
    sla: 'SLA < 2 jam (Tanggap Darurat)',
    kriteria:
      'Ancaman konflik terbuka, provokasi masif/pesan berantai sensitif di wilayah perbatasan, atau ketegangan yang memerlukan kehadiran lintas otoritas segera.',
    disposisi: 'Kanwil Kemenag Kaltara, FKUB Provinsi, Forkopimda & Kepolisian',
  },
];

export const KATEGORI_LIST: Kategori[] = [
  'Kerukunan',
  'Rumah Ibadah',
  'Dialog Lintas Agama',
  'Edukasi',
  'Sosial',
  'Lainnya',
];

export const STATUS_LIST: ReportStatus[] = [
  'Baru',
  'Diverifikasi',
  'Didisposisi',
  'Dalam Penanganan',
  'Selesai',
];

export const PUSAT_ROLES = ['Super Admin Kanwil', 'Administrator Sistem'];

export const INTERFAITH_UNITY_IMAGE = '/assets/aistudio/IMG_3380_d1dcb2ac.JPG';

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'tokoh-lintas-agama-kaltara',
    title: 'Sinergi Tokoh Lintas Agama Kaltara',
    subtitle: 'Kebersamaan majelis agama menyatukan tekad merawat damai',
    location: 'Kalimantan Utara',
    image: INTERFAITH_UNITY_IMAGE,
    featured: true,
    description:
      'Potret kebersamaan para tokoh lintas agama di Kalimantan Utara yang saling menyatukan tangan sebagai simbol persaudaraan, moderasi beragama, serta komitmen menjaga kerukunan masyarakat di Beranda NKRI.',
  },
  {
    id: 'istiqlal',
    title: 'Masjid Istiqlal, Jakarta',
    subtitle: 'Berhadapan dengan Katedral, dirancang arsitek Kristen',
    location: 'DKI Jakarta',
    image: '/src/assets/images/masjid_istiqlal_jakarta_1794817161535.jpg',
    description:
      'Simbol persaudaraan lintas iman Nusantara: Masjid Istiqlal berdiri megah berdampingan dengan Gereja Katedral Jakarta, dirancang oleh arsitek Frederich Silaban dan terhubung oleh Terowongan Silaturahmi.',
  },
  {
    id: 'katedral',
    title: 'Katedral Jakarta',
    subtitle: 'Tetangga seberang jalan Masjid Istiqlal',
    location: 'DKI Jakarta',
    image: '/src/assets/images/katedral_jakarta_1794817161767.jpg',
    description:
      'Gereja Katedral Santa Maria Diangkat ke Surga yang kerap berbagi lahan parkir dengan jemaah Masjid Istiqlal pada hari raya keagamaan sebagai teladan nyata toleransi.',
  },
  {
    id: 'ibnu-batutah',
    title: 'Masjid Agung Ibnu Batutah',
    subtitle: 'Puja Mandala, Nusa Dua',
    location: 'Bali',
    image: '/src/assets/images/masjid_ibnu_batutah_1794817162722.jpg',
    description:
      'Salah satu dari lima rumah ibadah yang berdiri berdampingan dalam satu kompleks Puja Mandala, melambangkan kerukunan umat beragama di Indonesia.',
  },
  {
    id: 'buddha-guna',
    title: 'Vihara Buddha Guna',
    subtitle: 'Satu kompleks dengan masjid, gereja, dan pura',
    location: 'Bali',
    image: '/src/assets/images/vihara_buddha_guna_1794817162956.jpg',
    description:
      'Berdiri harmonis bersama masjid, gereja Katolik, gereja Protestan, dan pura dalam satu lingkungan ibadah bersama.',
  },
  {
    id: 'pantai-amal',
    title: 'Pantai Amal, Tarakan',
    subtitle: 'Pemandangan Kalimantan Utara',
    location: 'Kota Tarakan, Kalimantan Utara',
    image: '/src/assets/images/pantai_amal_tarakan_1794817163054.jpg',
    description:
      'Pesona pesisir Kota Tarakan tempat masyarakat beragam suku dan agama berinteraksi dalam damai di beranda utara Nusantara.',
  },
  {
    id: 'masjid-tarakan',
    title: 'Masjid Agung Tarakan',
    subtitle: 'Rumah ibadah di Kota Tarakan',
    location: 'Kota Tarakan, Kalimantan Utara',
    image: '/src/assets/images/masjid_agung_tarakan_1794817163816.jpg',
    description:
      'Pusat kegiatan keagamaan dan syiar damai di Kota Tarakan yang aktif mendukung agenda dialog antarumat beragama.',
  },
  {
    id: 'setulang',
    title: 'Kampung Setulang, Malinau',
    subtitle: 'Budaya Dayak yang terus dirawat',
    location: 'Kabupaten Malinau, Kalimantan Utara',
    image: '/src/assets/images/kampung_setulang_malinau_1794817163749.jpg',
    wide: true,
    description:
      'Desa adat masyarakat Dayak Kenyah yang memadukan pelestarian hutan adat Tane Olen dengan nilai gotong royong dan kerukunan warga.',
  },
];

export const MEDIA_ITEMS: MediaItem[] = [
  {
    id: 'med-1',
    jenis: 'Artikel',
    kategori: 'Edukasi',
    judul: 'Merawat Kerukunan Lintas Etnis & Agama di Bumi Benuanta',
    ringkasan:
      'Menengok kearifan lokal masyarakat Kalimantan Utara dalam memelihara toleransi antar-pemeluk agama di wilayah perbatasan.',
    konten:
      'Provinsi Kalimantan Utara dikenal sebagai beranda depan NKRI yang dihuni beragam etnis dan pemeluk agama. Melalui musyawarah tokoh adat, penyuluh agama, dan Forum Kerukunan Umat Beragama (FKUB), setiap dinamika sosial diselesaikan dengan pendekatan dialogis dan kekeluargaan sebelum berkembang menjadi gesekan terbuka.',
    tanggal: '24 Mei 2026',
    durasiAtauHalaman: '4 menit baca',
    url: 'https://kemenag.go.id',
  },
  {
    id: 'med-2',
    jenis: 'Video',
    kategori: 'Dialog Lintas Agama',
    judul: 'Liputan Khusus: Dialog Lintas Agama & FKUB Perbatasan Kaltara',
    ringkasan:
      'Dokumentasi video temu tokoh enam majelis agama se-Kaltara dalam membangun kesepahaman dan deteksi dini berbasis masyarakat.',
    konten:
      'Dalam liputan dialog lintas agama ini, pimpinan majelis agama se-Kalimantan Utara menegaskan komitmen bersama untuk menjaga ruang publik dan rumah ibadah agar tetap sejuk, inklusif, serta sigap meredam pesan hoaks di wilayah perbatasan.',
    tanggal: '18 Mei 2026',
    durasiAtauHalaman: '06:42 Video',
  },
  {
    id: 'med-3',
    jenis: 'Buku Saku',
    kategori: 'Moderasi Beragama',
    judul: 'Buku Saku Moderasi Beragama & Panduan Dialog Damai Kaltara',
    ringkasan:
      'Panduan praktis masyarakat, pemuda lintas iman, dan penyuluh agama tentang empat pilar moderasi serta etika bermedia sosial.',
    konten:
      'Bab 1: Empat Indikator Moderasi Beragama (Komitmen Kebangsaan, Toleransi, Anti-Kekerasan, dan Akomodatif terhadap Budaya Lokal).\n\nBab 2: Langkah Tabayyun & Cek Fakta sebelum meneruskan pesan berantai sensitif di grup warga.\n\nBab 3: Tata Cara Menyampaikan Laporan Deteksi Dini secara Faktual dan Damai melalui Portal BERSATU.',
    tanggal: '14 Mei 2026',
    durasiAtauHalaman: '24 Halaman PDF',
  },
  {
    id: 'med-4',
    jenis: 'Infografis',
    kategori: 'Panduan',
    judul: 'Alur EWS BERSATU: Deteksi Cepat Potensi Konflik Sosial',
    ringkasan:
      'Langkah mudah melapor dan merespons peringatan dini secara terukur dari tingkat kelurahan/desa hingga kabupaten dan provinsi.',
    konten:
      'Masyarakat cukup menyampaikan fakta kejadian secara ringkas tanpa perlu menentukan tingkat urgensi teknis. Tim verifikator Kemenag dan FKUB melakukan asesmen objektif, menugaskan pendamping mediasi di lapangan, dan memperbarui perkembangan status secara transparan.',
    tanggal: '10 Mei 2026',
    durasiAtauHalaman: 'Infografis Ringkas',
  },
  {
    id: 'med-5',
    jenis: 'Artikel',
    kategori: 'Moderasi Beragama',
    judul: 'Empat Pilar Moderasi Beragama dalam Kehidupan Bertetangga',
    ringkasan:
      'Komitmen kebangsaan, toleransi, anti-kekerasan, dan penerimaan terhadap tradisi lokal sebagai fondasi damai Kaltara.',
    konten:
      'Moderasi beragama berarti cara pandang, sikap, dan praktik beragama yang seimbang: teguh pada ajaran keyakinan sendiri sekaligus menghormati hak beribadah dan martabat sesama warga negara dalam bingkai kebangsaan.',
    tanggal: '02 Mei 2026',
    durasiAtauHalaman: '5 menit baca',
  },
];

// Simple deterministic hash matching demo users
export function simpleHash(pw: string): string {
  let h = 2166136261;
  const s = 'SALT_KALTARA_' + pw;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'BSTH_' + (h >>> 0).toString(16).padStart(8, '0');
}

export const INITIAL_USERS: UserRecord[] = [
  {
    un: 'admin',
    passwordHash: simpleHash('AdminBersatu2026!'),
    nama: 'Super Administrator Kanwil',
    role: 'Super Admin Kanwil',
    instansi: 'Kanwil Kemenag Kaltara',
    wilayah: 'Semua Wilayah',
    aktif: 'Ya',
    masuk: '2026-05-25T08:15:00.000Z',
  },
  {
    un: 'tarakan.fkub',
    passwordHash: simpleHash('Tarakan2026!'),
    nama: 'H. Ahmad Fauzan, M.Ag',
    role: 'Admin Kabupaten/Kota',
    instansi: 'Kemenag Kota Tarakan',
    wilayah: 'Kota Tarakan',
    aktif: 'Ya',
    masuk: '2026-05-24T14:20:00.000Z',
  },
  {
    un: 'bulungan.penyuluh',
    passwordHash: simpleHash('Bulungan2026!'),
    nama: 'Pdt. Daniel Simanjuntak',
    role: 'Tokoh Agama/FKUB',
    instansi: 'FKUB Kabupaten Bulungan',
    wilayah: 'Kabupaten Bulungan',
    aktif: 'Ya',
    masuk: '2026-05-23T10:05:00.000Z',
  },
  {
    un: 'nunukan.batas',
    passwordHash: simpleHash('Nunukan2026!'),
    nama: 'Siti Rahmah, S.Pd.I',
    role: 'Penyuluh Agama',
    instansi: 'Kemenag Kabupaten Nunukan',
    wilayah: 'Kabupaten Nunukan',
    aktif: 'Ya',
    masuk: '2026-05-22T09:40:00.000Z',
  },
];

export const INITIAL_REPORTS: ReportRecord[] = [
  {
    id: 'BST-TRK-882910',
    waktu: '2026-05-24T09:15:00.000Z',
    kategori: 'Rumah Ibadah',
    urgensi: 'Rendah',
    judul: 'Koordinasi Akses Jalan & Parkir Kegiatan Keagamaan Bersama di Karang Anyar',
    deskripsi:
      'Warga sekitar rumah ibadah berdekatan menjadwalkan kegiatan besar di akhir pekan yang sama. Diperlukan penataan bersama jalur parkir dan relawan pengamanan lintas pemuda agar lalu lintas tetap tertib.',
    kejadian: '2026-05-24',
    wilayah: 'Kota Tarakan',
    kecamatan: 'Tarakan Barat',
    desa: 'Karang Anyar',
    alamat: 'Jl. Jenderal Sudirman, Karang Anyar',
    lat: '3.319800',
    lng: '117.584200',
    pelapor: 'Hendra Wijaya',
    kontak: '0812-5401-8812',
    token: 'TRK8921A',
    status: 'Selesai',
    ews: 'Hijau',
    pj: 'Tim Penyuluh Agama & FKUB Kota Tarakan',
    pesan:
      'Pernyataan Resmi Tim Verifikator & FKUB: Penyuluh Agama Kota Tarakan bersama pengurus masjid, gereja, dan ketua RT telah duduk bersama dalam dialog kekeluargaan dan menyepakati pembagian kantong parkir serta relawan pengamanan lintas pemuda.',
    lampiran: [],
    timeline: [
      {
        ke: 'Laporan Diterima',
        ews: '',
        waktu: '2026-05-24T09:15:00.000Z',
        oleh: 'Masyarakat (Publik)',
        catatan: 'Laporan masuk secara aman ke sistem BERSATU.',
      },
      {
        ke: 'Verifikasi & Asesmen',
        ews: 'Hijau',
        waktu: '2026-05-24T10:10:00.000Z',
        oleh: 'Tim Verifikator Kemenag Kota Tarakan',
        catatan: 'Ditetapkan Level Hijau (Kondusif/Rendah) — bersifat koordinatif preventif.',
      },
      {
        ke: 'Tindak Lanjut Lapangan',
        ews: 'Hijau',
        waktu: '2026-05-24T13:30:00.000Z',
        oleh: 'Penyuluh Agama & Pokja FKUB Tarakan',
        catatan: 'Pertemuan dialog kekeluargaan antara pengurus rumah ibadah dan tokoh RT setempat.',
      },
      {
        ke: 'Selesai & Kesepahaman',
        ews: 'Hijau',
        waktu: '2026-05-24T16:40:00.000Z',
        oleh: 'Tim Verifikator Kemenag & FKUB Kota Tarakan',
        catatan: 'Berita acara kesepakatan jalur parkir bersama ditandatangani dengan suasana rukun.',
      },
    ],
  },
  {
    id: 'BST-TRK-260511',
    waktu: '2026-05-24T09:15:00.000Z',
    kategori: 'Rumah Ibadah',
    urgensi: 'Rendah',
    judul: 'Penjadwalan Parkir & Relawan Pemuda Lintas Iman Karang Anyar',
    deskripsi:
      'Warga sekitar rumah ibadah berdekatan menjadwalkan kegiatan besar di akhir pekan yang sama. Diperlukan penataan bersama jalur parkir dan relawan pengamanan lintas pemuda agar lalu lintas tetap tertib.',
    kejadian: '2026-05-24',
    wilayah: 'Kota Tarakan',
    kecamatan: 'Tarakan Barat',
    desa: 'Karang Anyar',
    alamat: 'Jl. Jenderal Sudirman, Karang Anyar',
    lat: '3.321200',
    lng: '117.586100',
    pelapor: 'Hendra Wijaya',
    kontak: '0812-5401-8812',
    token: 'TRK8921A',
    status: 'Selesai',
    ews: 'Hijau',
    pj: 'Tim Penyuluh & FKUB Kota Tarakan',
    pesan:
      'Koordinasi bersama pengurus masjid, gereja, dan RT setempat telah menyepakati pembagian kantong parkir bersama dalam dialog kekeluargaan.',
    lampiran: [],
    timeline: [
      {
        ke: 'Laporan Diterima',
        ews: '',
        waktu: '2026-05-24T09:15:00.000Z',
        oleh: 'Masyarakat (Publik)',
        catatan: 'Laporan masuk ke sistem.',
      },
      {
        ke: 'Diverifikasi',
        ews: 'Hijau',
        waktu: '2026-05-24T10:10:00.000Z',
        oleh: 'H. Ahmad Fauzan, M.Ag (Admin Kabupaten/Kota)',
        catatan: 'Situasi kondusif dan bersifat koordinatif preventif.',
      },
      {
        ke: 'Selesai',
        ews: 'Hijau',
        waktu: '2026-05-24T16:40:00.000Z',
        oleh: 'H. Ahmad Fauzan, M.Ag (Admin Kabupaten/Kota)',
        catatan: 'Kesepakatan jadwal dan relawan lintas komunitas berjalan lancar.',
      },
    ],
  },
  {
    id: 'BST-BLG-260518',
    waktu: '2026-05-25T07:45:00.000Z',
    kategori: 'Dialog Lintas Agama',
    urgensi: 'Sedang',
    judul: 'Perbedaan Pemahaman Terkait Pemanfaatan Balai Pertemuan Warga Tanjung Selor',
    deskripsi:
      'Muncul diskusi hangat di tingkat RT mengenai prioritas jadwal penggunaan balai warga untuk kegiatan keagamaan dan sosial kemasyarakatan. Tokoh masyarakat mengusulkan fasilitasi FKUB.',
    kejadian: '2026-05-25T07:00',
    wilayah: 'Kabupaten Bulungan',
    kecamatan: 'Tanjung Selor',
    desa: 'Tanjung Selor Hilir',
    alamat: 'Jl. Skip II, Tanjung Selor Hilir',
    lat: '2.845100',
    lng: '117.369400',
    pelapor: '[Internal] Pdt. Daniel Simanjuntak',
    kontak: '[Internal] FKUB Kabupaten Bulungan',
    token: 'BLG4412K',
    status: 'Dalam Penanganan',
    ews: 'Kuning',
    pj: 'Pokja Mediasi FKUB Bulungan',
    pesan:
      'Tim FKUB dan penyuluh agama telah menjadwalkan dialog terbuka bersama pengurus RT dan perwakilan warga besok pagi.',
    lampiran: [],
    timeline: [
      {
        ke: 'Laporan Dibuat',
        ews: '',
        waktu: '2026-05-25T07:45:00.000Z',
        oleh: 'Pdt. Daniel Simanjuntak',
        catatan: 'Laporan deteksi dini internal petugas.',
      },
      {
        ke: 'Dalam Penanganan',
        ews: 'Kuning',
        waktu: '2026-05-25T11:20:00.000Z',
        oleh: 'Super Administrator Kanwil (Super Admin Kanwil)',
        catatan: 'Ditetapkan status Waspada untuk memastikan mediasi berjalan tuntas.',
      },
    ],
  },
  {
    id: 'BST-NNK-260521',
    waktu: '2026-05-25T13:10:00.000Z',
    kategori: 'Kerukunan',
    urgensi: 'Tinggi',
    judul: 'Beredarnya Pesan Berantai Provokatif di Grup Komunitas Perbatasan Sebatik',
    deskripsi:
      'Ditemukan pesan berantai tanpa sumber resmi yang memicu keresahan terkait jadwal kegiatan warga di wilayah perbatasan. Diperlukan klarifikasi cepat tokoh agama dan aparat terkait.',
    kejadian: '2026-05-25T12:30',
    wilayah: 'Kabupaten Nunukan',
    kecamatan: 'Sebatik Timur',
    desa: 'Sungai Nyamuk',
    alamat: 'Kawasan Sungai Nyamuk, Pulau Sebatik',
    lat: '4.142200',
    lng: '117.878800',
    pelapor: 'Muhammad Yusuf',
    kontak: '0813-4789-2201',
    token: 'NNK7739M',
    status: 'Didisposisi',
    ews: 'Merah',
    pj: 'Kanwil Kemenag, FKUB Nunukan & Forkopimcam Sebatik',
    pesan:
      'Laporan berstatus prioritas tinggi. Tim terpadu FKUB dan aparat kecamatan telah turun melakukan klarifikasi kepada tokoh setempat.',
    lampiran: [],
    timeline: [
      {
        ke: 'Laporan Dibuat',
        ews: '',
        waktu: '2026-05-25T13:10:00.000Z',
        oleh: 'Masyarakat (Publik)',
        catatan: 'Laporan warga diterima sistem.',
      },
      {
        ke: 'Didisposisi',
        ews: 'Merah',
        waktu: '2026-05-25T13:45:00.000Z',
        oleh: 'Super Administrator Kanwil (Super Admin Kanwil)',
        catatan: 'Eskalasi cepat koordinasi pimpinan daerah dan penyuluh perbatasan.',
      },
    ],
  },
  {
    id: 'BST-MLN-260522',
    waktu: '2026-05-26T08:05:00.000Z',
    kategori: 'Edukasi',
    urgensi: 'Rendah',
    judul: 'Permohonan Pendampingan Sosialisasi Moderasi Beragama Pemuda Lintas Iman',
    deskripsi:
      'Karang Taruna Desa Setulang dan pemuda lintas agama menginisiasi kemah bakti kerukunan dan memohon dukungan narasumber dari Kemenag dan FKUB Malinau.',
    kejadian: '2026-05-26T08:00',
    wilayah: 'Kabupaten Malinau',
    kecamatan: 'Malinau Selatan Hilir',
    desa: 'Setulang',
    alamat: 'Balai Adat Desa Setulang',
    lat: '3.489200',
    lng: '116.512500',
    pelapor: 'Yuliana Lawai',
    kontak: '0852-4610-3391',
    token: 'MLN5504R',
    status: 'Baru',
    ews: '',
    pj: '',
    pesan: 'Laporan telah diterima oleh sistem dan sedang menunggu verifikasi.',
    lampiran: [],
    timeline: [
      {
        ke: 'Laporan Dibuat',
        ews: '',
        waktu: '2026-05-26T08:05:00.000Z',
        oleh: 'Masyarakat (Publik)',
        catatan: 'Laporan masuk ke sistem.',
      },
    ],
  },
  {
    id: 'BST-KTT-260523',
    waktu: '2026-05-26T10:20:00.000Z',
    kategori: 'Sosial',
    urgensi: 'Sedang',
    judul: 'Penyelarasan Bakti Sosial & Kerja Bakti Pembersihan Lingkungan Rumah Ibadah',
    deskripsi:
      'Pengurus rumah ibadah di Tideng Pale melaporkan rencana kerja bakti lintas warga untuk perbaikan drainase menjelang musim hujan.',
    kejadian: '2026-05-26T09:30',
    wilayah: 'Kabupaten Tana Tidung',
    kecamatan: 'Sesayap',
    desa: 'Tideng Pale',
    alamat: 'Jl. Perintis, Tideng Pale',
    lat: '3.556200',
    lng: '116.912800',
    pelapor: 'Syahrial',
    kontak: '0811-5902-411',
    token: 'KTT6190P',
    status: 'Diverifikasi',
    ews: 'Hijau',
    pj: 'Kemenag Kab. Tana Tidung',
    pesan: 'Kegiatan telah terverifikasi kondusif dan didukung penyuluh agama kecamatan.',
    lampiran: [],
    timeline: [
      {
        ke: 'Laporan Dibuat',
        ews: '',
        waktu: '2026-05-26T10:20:00.000Z',
        oleh: 'Masyarakat (Publik)',
        catatan: 'Laporan masuk ke sistem.',
      },
      {
        ke: 'Diverifikasi',
        ews: 'Hijau',
        waktu: '2026-05-26T11:00:00.000Z',
        oleh: 'Super Administrator Kanwil (Super Admin Kanwil)',
        catatan: 'Terverifikasi positif dan harmonis.',
      },
    ],
  },
];
