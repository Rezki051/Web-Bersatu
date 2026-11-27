import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Table2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  formatTanggal,
  getAllReportsSnapshot,
  mergeReportsFromSheet,
} from '../services/bersatuStore';
import {
  DEFAULT_SPREADSHEET_ID,
  DEFAULT_SPREADSHEET_URL,
  extractSpreadsheetId,
  fetchSpreadsheetMetadata,
  getLinkedSpreadsheetConfig,
  googleSignInForSheets,
  googleSignOutForSheets,
  readReportsFromSheet,
  saveLinkedSpreadsheetConfig,
  subscribeSheetsAuth,
  writeReportsToSheet,
  type LinkedSpreadsheetConfig,
  type SheetsAuthState,
} from '../services/googleSheetsSync';
import type { PublicUser } from '../types/bersatu';

interface GoogleSheetsModalProps {
  open: boolean;
  onClose: () => void;
  user: PublicUser;
  onDataChanged: () => void;
  onToast: (msg: string, type?: 'ok' | 'err') => void;
}

export function GoogleSheetsModal({
  open,
  onClose,
  user,
  onDataChanged,
  onToast,
}: GoogleSheetsModalProps) {
  const [authState, setAuthState] = useState<SheetsAuthState>({
    user: null,
    hasToken: false,
  });
  const [linkedConfig, setLinkedConfig] = useState<LinkedSpreadsheetConfig | null>(() =>
    getLinkedSpreadsheetConfig()
  );
  const [sheetUrlInput, setSheetUrlInput] = useState(DEFAULT_SPREADSHEET_URL);
  const [skipAutoConnect, setSkipAutoConnect] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [confirmSync, setConfirmSync] = useState<{
    config: LinkedSpreadsheetConfig;
    count: number;
  } | null>(null);

  useEffect(() => {
    const unsub = subscribeSheetsAuth((next) => {
      setAuthState(next);
    });
    return unsub;
  }, []);

  // Automatically resolve metadata for the preconfigured spreadsheet when signed in
  useEffect(() => {
    if (!open || !authState.hasToken || linkedConfig || skipAutoConnect) return;
    let active = true;
    setActionBusy(true);
    fetchSpreadsheetMetadata(DEFAULT_SPREADSHEET_ID)
      .then((cfg) => {
        if (!active) return;
        setLinkedConfig(cfg);
      })
      .catch(() => {
        // user can manually link if needed
      })
      .finally(() => {
        if (active) setActionBusy(false);
      });
    return () => {
      active = false;
    };
  }, [open, authState.hasToken, linkedConfig, skipAutoConnect]);

  if (!open) return null;

  const currentReports = getAllReportsSnapshot(user);

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    try {
      const res = await googleSignInForSheets();
      onToast(`Terhubung ke Google Sheets sebagai ${res.user.email || res.user.displayName}.`);
      const targetId = linkedConfig?.spreadsheetId || DEFAULT_SPREADSHEET_ID;
      try {
        const freshMeta = await fetchSpreadsheetMetadata(targetId);
        const preservedTab =
          linkedConfig && freshMeta.availableSheets.includes(linkedConfig.sheetName)
            ? linkedConfig.sheetName
            : freshMeta.sheetName;
        const updated: LinkedSpreadsheetConfig = {
          ...freshMeta,
          sheetName: preservedTab,
          lastSyncedAt: linkedConfig?.lastSyncedAt,
        };
        saveLinkedSpreadsheetConfig(updated);
        setLinkedConfig(updated);
      } catch {
        // user can inspect/link another URL if they don't have access to the default sheet
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      if (!msg.includes('popup-closed-by-user')) {
        onToast(msg, 'err');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleLogout = async () => {
    try {
      await googleSignOutForSheets();
      onToast('Sesi Google Sheets diputuskan.');
    } catch {
      onToast('Gagal keluar dari sesi Google.', 'err');
    }
  };

  const handleLinkExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    const spreadsheetId = extractSpreadsheetId(sheetUrlInput);
    if (!spreadsheetId) {
      onToast('Masukkan URL atau ID Google Sheet yang valid.', 'err');
      return;
    }
    setActionBusy(true);
    try {
      const cfg = await fetchSpreadsheetMetadata(spreadsheetId);
      setSkipAutoConnect(false);
      setLinkedConfig(cfg);
      onToast(`Terhubung ke "${cfg.spreadsheetTitle}" (tab: ${cfg.sheetName}).`);
    } catch (err) {
      onToast(
        err instanceof Error ? err.message.replace(/^AUTH_REQUIRED\|/, '') : 'Gagal membaca Google Sheet.',
        'err'
      );
    } finally {
      setActionBusy(false);
    }
  };

  const executeConfirmedWrite = async () => {
    if (!confirmSync) return;
    setActionBusy(true);
    try {
      const latestReports = getAllReportsSnapshot(user);
      const synced = await writeReportsToSheet(confirmSync.config, latestReports);
      setLinkedConfig(synced);
      onToast(
        `${latestReports.length} laporan berhasil dipindahkan dan dirapikan dalam tabel "${synced.spreadsheetTitle}" (${synced.sheetName}).`
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message.replace(/^AUTH_REQUIRED\|/, '') : 'Gagal menyimpan ke Google Sheet.',
        'err'
      );
    } finally {
      setActionBusy(false);
      setConfirmSync(null);
    }
  };

  const handleLoadFromSheet = async () => {
    if (!linkedConfig) return;
    setActionBusy(true);
    try {
      const rows = await readReportsFromSheet(linkedConfig);
      const summary = mergeReportsFromSheet(user, rows);
      onDataChanged();
      onToast(
        `Berhasil memuat data dari Google Sheet: ${summary.added} laporan baru, ${summary.updated} diperbarui.`
      );
    } catch (err) {
      onToast(
        err instanceof Error ? err.message.replace(/^AUTH_REQUIRED\|/, '') : 'Gagal membaca isi Google Sheet.',
        'err'
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleTabChange = (nextTab: string) => {
    if (!linkedConfig) return;
    const updated: LinkedSpreadsheetConfig = {
      ...linkedConfig,
      sheetName: nextTab,
    };
    saveLinkedSpreadsheetConfig(updated);
    setLinkedConfig(updated);
    onToast(`Tab target diubah ke "${nextTab}".`);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-[#011834]/75 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={() => !actionBusy && !authBusy && onClose()}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="gs-modal-title"
          className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#DFD8C8] space-y-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#DDF3E2] text-[#188830] flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3
                  id="gs-modal-title"
                  className="font-display text-lg font-bold text-[#023976] m-0"
                >
                  Koneksi Google Sheet
                </h3>
                <p className="text-xs text-[#525D73] mt-1 mb-0">
                  Pindahkan semua laporan ke tabel Google Sheet Anda dengan susunan dan format rapi.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={actionBusy || authBusy}
              onClick={onClose}
              aria-label="Tutup pengaturan Google Sheet"
              className="p-1.5 rounded-lg text-[#525D73] hover:bg-[#EFEBE1] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {authState.hasToken && authState.user && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] px-3.5 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-[#188830] shrink-0" />
                <span className="text-xs font-semibold text-[#182135] truncate">
                  {authState.user.email || authState.user.displayName}
                </span>
              </div>
              <button
                type="button"
                onClick={handleGoogleLogout}
                title="Putuskan koneksi Google"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#525D73] hover:text-[#C62828] cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          )}

          {!authState.hasToken ? (
            <div className="rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] p-4 space-y-3.5">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#023976] m-0">
                  {linkedConfig
                    ? `Target: "${linkedConfig.spreadsheetTitle}"`
                    : 'Target Google Sheet Sudah Disiapkan'}
                </p>
                <p className="text-xs text-[#525D73] m-0 leading-relaxed">
                  Masuk dengan akun Google Anda untuk memindahkan{' '}
                  <strong>{currentReports.length} laporan</strong> dan menata tabel secara rapi ke{' '}
                  <a
                    href={linkedConfig?.spreadsheetUrl || DEFAULT_SPREADSHEET_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#048797] hover:underline"
                  >
                    Google Sheet tujuan
                  </a>
                  .
                </p>
              </div>

              {/* Official Sign in with Google button */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={authBusy}
                className="inline-flex items-center gap-3 rounded-lg bg-white hover:bg-[#F7F8F8] active:bg-[#EEEEEE] text-[#1F1F1F] border border-[#747775] px-4 py-2.5 text-sm font-medium shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  className="w-5 h-5 block shrink-0"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{authBusy ? 'Menghubungkan…' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : linkedConfig ? (
            <div className="rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#023976] truncate">
                      {linkedConfig.spreadsheetTitle}
                    </span>
                    <a
                      href={linkedConfig.spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#048797] hover:underline"
                    >
                      Buka Sheet
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <p className="text-xs text-[#525D73] m-0">
                    {linkedConfig.lastSyncedAt
                      ? `Terakhir disimpan: ${formatTanggal(linkedConfig.lastSyncedAt)}`
                      : `Siap memindahkan ${currentReports.length} laporan dan membuat tabel rapi.`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="gs-modal-tab" className="text-xs font-bold text-[#525D73]">
                    Tab:
                  </label>
                  <select
                    id="gs-modal-tab"
                    value={linkedConfig.sheetName}
                    onChange={(e) => handleTabChange(e.target.value)}
                    className="rounded-lg border border-[#DFD8C8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#023976]"
                  >
                    {linkedConfig.availableSheets.map((tab) => (
                      <option key={tab} value={tab}>
                        {tab}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-lg bg-white border border-[#DFD8C8] px-3 py-2 text-[11px] text-[#525D73] flex items-center gap-2">
                <Table2 className="w-4 h-4 text-[#023976] shrink-0" />
                <span>
                  Tabel otomatis diformat rapi: header biru navy, garis tabel, filter kolom, baris beku, dan warna level EWS.
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() =>
                    setConfirmSync({
                      config: linkedConfig,
                      count: currentReports.length,
                    })
                  }
                  className="btn-3d btn-3d-navy !min-h-[38px] !px-4 !text-xs"
                >
                  <UploadCloud className="w-4 h-4" />
                  {actionBusy
                    ? 'Memproses…'
                    : `Pindahkan & Format Tabel (${currentReports.length} Laporan)`}
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleLoadFromSheet}
                  className="btn-3d btn-3d-ivory !min-h-[38px] !px-4 !text-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Muat dari Sheet
                </button>

                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={() => {
                    const prevUrl = linkedConfig.spreadsheetUrl || DEFAULT_SPREADSHEET_URL;
                    setSkipAutoConnect(true);
                    saveLinkedSpreadsheetConfig(null);
                    setLinkedConfig(null);
                    setSheetUrlInput(prevUrl);
                    onToast('Tautan spreadsheet dilepas. Silakan tempel link baru.');
                  }}
                  className="text-xs font-semibold text-[#525D73] hover:text-[#023976] px-2 py-1 cursor-pointer"
                >
                  Ganti Link
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleLinkExisting} className="space-y-3">
              <label
                htmlFor="gs-link-input"
                className="block text-xs font-bold text-[#023976]"
              >
                Tautan atau ID Google Sheet Anda
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="gs-link-input"
                  type="text"
                  value={sheetUrlInput}
                  onChange={(e) => setSheetUrlInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="flex-1 rounded-xl border border-[#DFD8C8] bg-[#F8F7F4] px-3.5 py-2.5 text-xs sm:text-sm focus:bg-white focus:border-[#023976] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={actionBusy}
                  className="btn-3d btn-3d-navy !min-h-[42px] !px-4 !text-xs shrink-0"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  {actionBusy ? 'Menghubungkan…' : 'Hubungkan'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Explicit Confirmation Modal before mutating user's Google Sheet */}
      {confirmSync && (
        <div
          className="fixed inset-0 z-[70] bg-[#011834]/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !actionBusy && setConfirmSync(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="gs-confirm-title"
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-[#DFD8C8] space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E5EFFB] text-[#023976] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3
                  id="gs-confirm-title"
                  className="font-display text-lg font-bold text-[#023976] m-0"
                >
                  Pindahkan Data &amp; Buat Tabel Rapi?
                </h3>
                <p className="text-xs text-[#525D73] mt-1 mb-0">
                  Konfirmasi diperlukan sebelum aplikasi menulis dan memformat Google Sheet Anda.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#F8F7F4] border border-[#DFD8C8] p-3.5 text-xs text-[#182135] space-y-1.5 leading-relaxed">
              <p className="m-0">
                <strong>Spreadsheet:</strong> {confirmSync.config.spreadsheetTitle}
              </p>
              <p className="m-0">
                <strong>Tab target:</strong> {confirmSync.config.sheetName}
              </p>
              <p className="m-0">
                <strong>Tindakan:</strong> Menulis {confirmSync.count} laporan terkini ke tab tersebut dan menata tabel rapi (header navy beku, filter kolom, garis tabel, lebar kolom proporsional, serta warna status/EWS).
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => setConfirmSync(null)}
                className="btn-3d btn-3d-ivory !min-h-[38px] !text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={executeConfirmedWrite}
                className="btn-3d btn-3d-navy !min-h-[38px] !text-xs"
              >
                {actionBusy ? 'Memindahkan…' : 'Konfirmasi & Pindahkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
