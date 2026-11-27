import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { KATEGORI_LIST, STATUS_LIST, WILAYAH_LIST } from '../data/bersatuData';
import type {
  EwsLevel,
  Kategori,
  ReportRecord,
  ReportStatus,
  TimelineEntry,
  Urgensi,
  Wilayah,
} from '../types/bersatu';

export const SHEETS_SCOPES = ['https://www.googleapis.com/auth/spreadsheets'] as const;

export const DEFAULT_SPREADSHEET_ID = '1Wb3pGPp4AH_fCDAx3hI1Qi0aXEZb1fpy297IgC_Chwo';
export const DEFAULT_SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${DEFAULT_SPREADSHEET_ID}/edit`;

const LINK_CONFIG_KEY = 'bersatu_gsheet_link_v1';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SHEETS_SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({ prompt: 'select_account' });

// Access token is cached strictly in memory (never in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export interface LinkedSpreadsheetConfig {
  spreadsheetId: string;
  spreadsheetTitle: string;
  spreadsheetUrl: string;
  sheetName: string;
  availableSheets: string[];
  sheetIdMap?: Record<string, number>;
  lastSyncedAt?: string;
}

export interface SheetsAuthState {
  user: User | null;
  hasToken: boolean;
}

const SHEET_HEADERS = [
  'No',
  'ID Laporan',
  'Waktu Masuk',
  'Kategori',
  'Urgensi',
  'Judul Persoalan',
  'Kronologi',
  'Tanggal Kejadian',
  'Wilayah',
  'Kecamatan',
  'Desa/Kelurahan',
  'Alamat',
  'Latitude',
  'Longitude',
  'Pelapor',
  'Kontak',
  'Kode Pelacakan',
  'Status',
  'Level EWS',
  'Petugas Penanggung Jawab',
  'Pernyataan Resmi / Pesan Pelapor',
  'Jumlah Lampiran',
  'Timeline JSON',
] as const;

const COLUMN_WIDTHS = [
  48, // No
  148, // ID Laporan
  155, // Waktu Masuk
  170, // Kategori
  96, // Urgensi
  260, // Judul Persoalan
  360, // Kronologi
  130, // Tanggal Kejadian
  175, // Wilayah
  140, // Kecamatan
  140, // Desa/Kelurahan
  230, // Alamat
  105, // Latitude
  105, // Longitude
  165, // Pelapor
  145, // Kontak
  125, // Kode Pelacakan
  145, // Status
  115, // Level EWS
  205, // Petugas Penanggung Jawab
  280, // Pernyataan Resmi / Pesan Pelapor
  120, // Jumlah Lampiran
  240, // Timeline JSON
] as const;

export function subscribeSheetsAuth(
  callback: (state: SheetsAuthState) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (user && cachedAccessToken) {
      callback({ user, hasToken: true });
    } else {
      if (!user || !isSigningIn) {
        cachedAccessToken = null;
      }
      callback({ user, hasToken: Boolean(user && cachedAccessToken) });
    }
  });
}

export async function googleSignInForSheets(): Promise<{
  user: User;
  accessToken: string;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Token akses Google Sheets tidak diperoleh dari proses masuk.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function googleSignOutForSheets(): Promise<void> {
  cachedAccessToken = null;
  await signOut(auth);
}

export function getSheetsAccessToken(): string | null {
  return cachedAccessToken;
}

export function getLinkedSpreadsheetConfig(): LinkedSpreadsheetConfig | null {
  try {
    const raw = localStorage.getItem(LINK_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LinkedSpreadsheetConfig;
    if (!parsed.spreadsheetId || !parsed.sheetName) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLinkedSpreadsheetConfig(
  cfg: LinkedSpreadsheetConfig | null
): void {
  try {
    if (cfg) {
      localStorage.setItem(LINK_CONFIG_KEY, JSON.stringify(cfg));
    } else {
      localStorage.removeItem(LINK_CONFIG_KEY);
    }
  } catch {
    // ignore storage quota
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) return trimmed;
  return null;
}

function formatSheetRange(sheetName: string, cells = ''): string {
  const escaped = sheetName.replace(/'/g, "''");
  const base = `'${escaped}'`;
  return cells ? `${base}!${cells}` : base;
}

async function sheetsFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getSheetsAccessToken();
  if (!token) {
    throw new Error('AUTH_REQUIRED|Silakan masuk dengan akun Google terlebih dahulu.');
  }
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new Error('AUTH_REQUIRED|Sesi Google telah berakhir. Silakan masuk ulang.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (data as { error?: { message?: string } })?.error?.message ||
      `Permintaan Google Sheets gagal (${res.status}).`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchSpreadsheetMetadata(
  spreadsheetId: string
): Promise<LinkedSpreadsheetConfig> {
  const data = await sheetsFetch<{
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: { properties?: { title?: string; sheetId?: number } }[];
  }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets(properties(sheetId,title))`
  );

  const sheetTitles: string[] = [];
  const sheetIdMap: Record<string, number> = {};

  for (const s of data.sheets || []) {
    const title = s.properties?.title || '';
    if (!title) continue;
    sheetTitles.push(title);
    if (typeof s.properties?.sheetId === 'number') {
      sheetIdMap[title] = s.properties.sheetId;
    }
  }

  if (sheetTitles.length === 0) {
    throw new Error('Spreadsheet tidak memiliki tab lembar kerja.');
  }

  const preferred =
    sheetTitles.find((t) => t.toLowerCase() === 'laporan') || sheetTitles[0];

  const cfg: LinkedSpreadsheetConfig = {
    spreadsheetId: data.spreadsheetId,
    spreadsheetTitle: data.properties?.title || 'Google Spreadsheet',
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    sheetName: preferred,
    availableSheets: sheetTitles,
    sheetIdMap,
  };
  saveLinkedSpreadsheetConfig(cfg);
  return cfg;
}

function formatSheetTimestamp(raw: string): string {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function reportToRow(index: number, r: ReportRecord): (string | number)[] {
  return [
    index + 1,
    r.id,
    formatSheetTimestamp(r.waktu),
    r.kategori,
    r.urgensi,
    r.judul,
    r.deskripsi,
    r.kejadian,
    r.wilayah,
    r.kecamatan,
    r.desa,
    r.alamat,
    r.lat,
    r.lng,
    r.pelapor,
    r.kontak,
    r.token,
    r.status,
    r.ews || 'Belum Dinilai',
    r.pj || '-',
    r.pesan || '-',
    r.lampiran?.length || 0,
    JSON.stringify(r.timeline || []),
  ];
}

function rgb(hex: string): { red: number; green: number; blue: number } {
  const clean = hex.replace('#', '');
  return {
    red: parseInt(clean.slice(0, 2), 16) / 255,
    green: parseInt(clean.slice(2, 4), 16) / 255,
    blue: parseInt(clean.slice(4, 6), 16) / 255,
  };
}

function buildTableFormattingRequests(
  sheetId: number,
  sortedReports: ReportRecord[]
): Record<string, unknown>[] {
  const totalCols = SHEET_HEADERS.length;
  const totalRows = Math.max(2, sortedReports.length + 1);
  const requests: Record<string, unknown>[] = [];

  // 1. Freeze header row + No & ID Laporan columns
  requests.push({
    updateSheetProperties: {
      properties: {
        sheetId,
        gridProperties: {
          frozenRowCount: 1,
          frozenColumnCount: 2,
        },
      },
      fields: 'gridProperties.frozenRowCount,gridProperties.frozenColumnCount',
    },
  });

  // 2. Enable interactive Google Sheets filter across the table
  requests.push({
    setBasicFilter: {
      filter: {
        range: {
          sheetId,
          startRowIndex: 0,
          endRowIndex: totalRows,
          startColumnIndex: 0,
          endColumnIndex: totalCols,
        },
      },
    },
  });

  // 3. Header Row (Row 1) styling: BERSATU Navy background, crisp bold white text
  requests.push({
    repeatCell: {
      range: {
        sheetId,
        startRowIndex: 0,
        endRowIndex: 1,
        startColumnIndex: 0,
        endColumnIndex: totalCols,
      },
      cell: {
        userEnteredFormat: {
          backgroundColor: rgb('#023976'),
          horizontalAlignment: 'CENTER',
          verticalAlignment: 'MIDDLE',
          wrapStrategy: 'WRAP',
          padding: { top: 6, bottom: 6, left: 8, right: 8 },
          textFormat: {
            foregroundColor: rgb('#FFFFFF'),
            fontSize: 10,
            bold: true,
          },
        },
      },
      fields:
        'userEnteredFormat(backgroundColor,horizontalAlignment,verticalAlignment,wrapStrategy,padding,textFormat)',
    },
  });

  // Header height 42px
  requests.push({
    updateDimensionProperties: {
      range: {
        sheetId,
        dimension: 'ROWS',
        startIndex: 0,
        endIndex: 1,
      },
      properties: { pixelSize: 42 },
      fields: 'pixelSize',
    },
  });

  // 4. Base styling for data rows
  if (sortedReports.length > 0) {
    requests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: 1,
          endRowIndex: totalRows,
          startColumnIndex: 0,
          endColumnIndex: totalCols,
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: rgb('#FFFFFF'),
            horizontalAlignment: 'LEFT',
            verticalAlignment: 'TOP',
            wrapStrategy: 'WRAP',
            padding: { top: 6, bottom: 6, left: 8, right: 8 },
            textFormat: {
              foregroundColor: rgb('#182135'),
              fontSize: 10,
              bold: false,
            },
          },
        },
        fields:
          'userEnteredFormat(backgroundColor,horizontalAlignment,verticalAlignment,wrapStrategy,padding,textFormat)',
      },
    });

    // Centered columns
    const centeredCols = [0, 1, 4, 7, 16, 17, 18, 21];
    for (const colIdx of centeredCols) {
      requests.push({
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: 1,
            endRowIndex: totalRows,
            startColumnIndex: colIdx,
            endColumnIndex: colIdx + 1,
          },
          cell: {
            userEnteredFormat: {
              horizontalAlignment: 'CENTER',
            },
          },
          fields: 'userEnteredFormat.horizontalAlignment',
        },
      });
    }

    // Bold ID Laporan & Judul Persoalan
    for (const colIdx of [1, 5]) {
      requests.push({
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: 1,
            endRowIndex: totalRows,
            startColumnIndex: colIdx,
            endColumnIndex: colIdx + 1,
          },
          cell: {
            userEnteredFormat: {
              textFormat: {
                foregroundColor: rgb('#023976'),
                bold: true,
              },
            },
          },
          fields: 'userEnteredFormat.textFormat(foregroundColor,bold)',
        },
      });
    }

    // Muted style for Timeline JSON column
    requests.push({
      repeatCell: {
        range: {
          sheetId,
          startRowIndex: 1,
          endRowIndex: totalRows,
          startColumnIndex: 22,
          endColumnIndex: 23,
        },
        cell: {
          userEnteredFormat: {
            textFormat: {
              foregroundColor: rgb('#64748B'),
              fontSize: 8,
            },
          },
        },
        fields: 'userEnteredFormat.textFormat(foregroundColor,fontSize)',
      },
    });

    // Alternating zebra row fills + status/EWS/urgensi semantic colors
    sortedReports.forEach((r, idx) => {
      const rowIndex = idx + 1;
      if (idx % 2 === 1) {
        requests.push({
          repeatCell: {
            range: {
              sheetId,
              startRowIndex: rowIndex,
              endRowIndex: rowIndex + 1,
              startColumnIndex: 0,
              endColumnIndex: totalCols,
            },
            cell: {
              userEnteredFormat: {
                backgroundColor: rgb('#F8F7F4'),
              },
            },
            fields: 'userEnteredFormat.backgroundColor',
          },
        });
      }

      // Urgensi (col 4)
      const urgStyle =
        r.urgensi === 'Tinggi'
          ? { bg: '#FDE3E1', fg: '#C62828' }
          : r.urgensi === 'Sedang'
          ? { bg: '#FFEFC2', fg: '#8A5700' }
          : { bg: '#DDF3E2', fg: '#188830' };
      requests.push({
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: rowIndex,
            endRowIndex: rowIndex + 1,
            startColumnIndex: 4,
            endColumnIndex: 5,
          },
          cell: {
            userEnteredFormat: {
              backgroundColor: rgb(urgStyle.bg),
              textFormat: { foregroundColor: rgb(urgStyle.fg), bold: true },
            },
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat(foregroundColor,bold))',
        },
      });

      // Status (col 17)
      const statusStyle =
        r.status === 'Selesai'
          ? { bg: '#DDF3E2', fg: '#188830' }
          : r.status === 'Baru'
          ? { bg: '#FEF3C7', fg: '#92400E' }
          : { bg: '#E5EFFB', fg: '#023976' };
      requests.push({
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: rowIndex,
            endRowIndex: rowIndex + 1,
            startColumnIndex: 17,
            endColumnIndex: 18,
          },
          cell: {
            userEnteredFormat: {
              backgroundColor: rgb(statusStyle.bg),
              textFormat: { foregroundColor: rgb(statusStyle.fg), bold: true },
            },
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat(foregroundColor,bold))',
        },
      });

      // Level EWS (col 18)
      const ewsStyle =
        r.ews === 'Hijau'
          ? { bg: '#DDF3E2', fg: '#188830' }
          : r.ews === 'Kuning'
          ? { bg: '#FFEFC2', fg: '#8A5700' }
          : r.ews === 'Merah'
          ? { bg: '#FDE3E1', fg: '#C62828' }
          : { bg: '#F1F5F9', fg: '#525D73' };
      requests.push({
        repeatCell: {
          range: {
            sheetId,
            startRowIndex: rowIndex,
            endRowIndex: rowIndex + 1,
            startColumnIndex: 18,
            endColumnIndex: 19,
          },
          cell: {
            userEnteredFormat: {
              backgroundColor: rgb(ewsStyle.bg),
              textFormat: { foregroundColor: rgb(ewsStyle.fg), bold: true },
            },
          },
          fields: 'userEnteredFormat(backgroundColor,textFormat(foregroundColor,bold))',
        },
      });
    });
  }

  // 5. Crisp table grid borders
  requests.push({
    updateBorders: {
      range: {
        sheetId,
        startRowIndex: 0,
        endRowIndex: totalRows,
        startColumnIndex: 0,
        endColumnIndex: totalCols,
      },
      top: { style: 'SOLID', width: 1, color: rgb('#023976') },
      bottom: { style: 'SOLID', width: 1, color: rgb('#023976') },
      left: { style: 'SOLID', width: 1, color: rgb('#CBD5E1') },
      right: { style: 'SOLID', width: 1, color: rgb('#CBD5E1') },
      innerHorizontal: { style: 'SOLID', width: 1, color: rgb('#E2E8F0') },
      innerVertical: { style: 'SOLID', width: 1, color: rgb('#E2E8F0') },
    },
  });

  // Gold accent border directly below the header row
  requests.push({
    updateBorders: {
      range: {
        sheetId,
        startRowIndex: 0,
        endRowIndex: 1,
        startColumnIndex: 0,
        endColumnIndex: totalCols,
      },
      bottom: { style: 'SOLID_MEDIUM', width: 2, color: rgb('#F0AF10') },
    },
  });

  // 6. Clean column widths
  COLUMN_WIDTHS.forEach((pixelSize, colIdx) => {
    requests.push({
      updateDimensionProperties: {
        range: {
          sheetId,
          dimension: 'COLUMNS',
          startIndex: colIdx,
          endIndex: colIdx + 1,
        },
        properties: { pixelSize },
        fields: 'pixelSize',
      },
    });
  });

  return requests;
}

export async function writeReportsToSheet(
  cfg: LinkedSpreadsheetConfig,
  reports: ReportRecord[]
): Promise<LinkedSpreadsheetConfig> {
  let workingCfg = cfg;
  let sheetId = workingCfg.sheetIdMap?.[workingCfg.sheetName];
  if (typeof sheetId !== 'number') {
    const refreshed = await fetchSpreadsheetMetadata(workingCfg.spreadsheetId);
    workingCfg = {
      ...refreshed,
      sheetName: refreshed.availableSheets.includes(workingCfg.sheetName)
        ? workingCfg.sheetName
        : refreshed.sheetName,
    };
    sheetId = workingCfg.sheetIdMap?.[workingCfg.sheetName];
  }

  const sortedReports = [...reports].sort((a, b) =>
    String(b.waktu || '').localeCompare(String(a.waktu || ''))
  );

  const clearRange = encodeURIComponent(formatSheetRange(workingCfg.sheetName, 'A1:Z5000'));
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      workingCfg.spreadsheetId
    )}/values/${clearRange}:clear`,
    { method: 'POST', body: JSON.stringify({}) }
  );

  const values: (string | number)[][] = [
    [...SHEET_HEADERS],
    ...sortedReports.map((r, idx) => reportToRow(idx, r)),
  ];

  const writeRange = encodeURIComponent(formatSheetRange(workingCfg.sheetName, 'A1'));
  await sheetsFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      workingCfg.spreadsheetId
    )}/values/${writeRange}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      body: JSON.stringify({
        range: formatSheetRange(workingCfg.sheetName, 'A1'),
        majorDimension: 'ROWS',
        values,
      }),
    }
  );

  if (typeof sheetId === 'number') {
    const requests = buildTableFormattingRequests(sheetId, sortedReports);
    await sheetsFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        workingCfg.spreadsheetId
      )}:batchUpdate`,
      {
        method: 'POST',
        body: JSON.stringify({ requests }),
      }
    );
  }

  const updatedCfg: LinkedSpreadsheetConfig = {
    ...workingCfg,
    lastSyncedAt: new Date().toISOString(),
  };
  saveLinkedSpreadsheetConfig(updatedCfg);
  return updatedCfg;
}

function normalizeWilayah(raw: string): Wilayah {
  const found = WILAYAH_LIST.find((w) => w.toLowerCase() === raw.trim().toLowerCase());
  return found || 'Kota Tarakan';
}

function normalizeKategori(raw: string): Kategori {
  const found = KATEGORI_LIST.find((k) => k.toLowerCase() === raw.trim().toLowerCase());
  return found || 'Lainnya';
}

function normalizeStatus(raw: string): ReportStatus {
  const found = STATUS_LIST.find((s) => s.toLowerCase() === raw.trim().toLowerCase());
  return found || 'Baru';
}

function normalizeEws(raw: string): EwsLevel {
  const v = raw.trim().toLowerCase();
  if (v === 'hijau') return 'Hijau';
  if (v === 'kuning') return 'Kuning';
  if (v === 'merah') return 'Merah';
  return '';
}

function normalizeUrgensi(raw: string): Urgensi {
  const v = raw.trim().toLowerCase();
  if (v === 'rendah') return 'Rendah';
  if (v === 'tinggi') return 'Tinggi';
  return 'Sedang';
}

export async function readReportsFromSheet(
  cfg: LinkedSpreadsheetConfig
): Promise<ReportRecord[]> {
  const readRange = encodeURIComponent(formatSheetRange(cfg.sheetName, 'A1:W5000'));
  const data = await sheetsFetch<{ values?: string[][] }>(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      cfg.spreadsheetId
    )}/values/${readRange}`
  );

  const rows = data.values || [];
  if (rows.length <= 1) return [];

  // Support both tables with leading "No" column (23 cols) and legacy 22-col tables
  const hasNoColumn = String(rows[0]?.[0] || '').trim().toLowerCase() === 'no';
  const offset = hasNoColumn ? 1 : 0;

  const parsed: ReportRecord[] = [];
  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    const id = String(row[0 + offset] || '').trim();
    if (!id) continue;

    let timeline: TimelineEntry[] = [];
    const timelineRaw = row[21 + offset];
    if (timelineRaw) {
      try {
        const tl = JSON.parse(String(timelineRaw));
        if (Array.isArray(tl)) timeline = tl;
      } catch {
        timeline = [];
      }
    }

    const rawPj = String(row[18 + offset] || '').trim();
    const rawPesan = String(row[19 + offset] || '').trim();

    parsed.push({
      id,
      waktu: String(row[1 + offset] || new Date().toISOString()),
      kategori: normalizeKategori(String(row[2 + offset] || '')),
      urgensi: normalizeUrgensi(String(row[3 + offset] || '')),
      judul: String(row[4 + offset] || 'Laporan Tanpa Judul'),
      deskripsi: String(row[5 + offset] || ''),
      kejadian: String(row[6 + offset] || ''),
      wilayah: normalizeWilayah(String(row[7 + offset] || '')),
      kecamatan: String(row[8 + offset] || ''),
      desa: String(row[9 + offset] || ''),
      alamat: String(row[10 + offset] || ''),
      lat: String(row[11 + offset] || ''),
      lng: String(row[12 + offset] || ''),
      pelapor: String(row[13 + offset] || 'Pelapor Terlindungi'),
      kontak: String(row[14 + offset] || '-'),
      token: String(row[15 + offset] || 'BST00000'),
      status: normalizeStatus(String(row[16 + offset] || '')),
      ews: normalizeEws(String(row[17 + offset] || '')),
      pj: rawPj === '-' ? '' : rawPj,
      pesan: rawPesan === '-' ? '' : rawPesan,
      lampiran: [],
      timeline,
    });
  }

  return parsed;
}
