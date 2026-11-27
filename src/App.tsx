/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { PrivatePortal } from './components/PrivatePortal';
import { PublicPortal } from './components/PublicPortal';
import { getSessionUser, restoreSessionAsync } from './services/bersatuStore';
import type { AppRoute, PrivatePage, PublicPage, PublicUser } from './types/bersatu';

interface ToastItem {
  id: number;
  msg: string;
  type: 'ok' | 'err';
}

export default function App() {
  const [user, setUser] = useState<PublicUser | null>(() => getSessionUser());
  const [route, setRoute] = useState<AppRoute>(() =>
    getSessionUser() ? 'p-dashboard' : 'beranda'
  );
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  useEffect(() => {
    restoreSessionAsync().then((restored) => {
      if (restored) {
        setUser(restored);
        setRoute((cur) => (cur === 'beranda' || cur === 'masuk' ? 'p-dashboard' : cur));
      }
    });
  }, []);

  const pushToast = useCallback((msg: string, type: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, msg, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 6000);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setToasts([]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const isPrivateRoute = route.startsWith('p-');

  const handlePublicNavigate = (target: PublicPage | 'p-dashboard') => {
    if (target === 'p-dashboard') {
      if (user) setRoute('p-dashboard');
      else setRoute('masuk');
      return;
    }
    if (target === 'masuk' && user) {
      setRoute('p-dashboard');
      return;
    }
    setRoute(target);
  };

  const handlePrivateNavigate = (target: PrivatePage, reportId?: string) => {
    if (!user) {
      setRoute('masuk');
      return;
    }
    if (reportId) setSelectedReportId(reportId);
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {isPrivateRoute && user ? (
        <PrivatePortal
          user={user}
          page={route as PrivatePage}
          selectedReportId={selectedReportId}
          onNavigate={handlePrivateNavigate}
          onLoggedOut={() => {
            setUser(null);
            setSelectedReportId(null);
            setRoute('beranda');
          }}
          onToast={pushToast}
        />
      ) : (
        <PublicPortal
          page={(isPrivateRoute ? 'masuk' : route) as PublicPage}
          onNavigate={handlePublicNavigate}
          onLoggedIn={(loggedUser) => {
            setUser(loggedUser);
            setRoute('p-dashboard');
          }}
          onToast={pushToast}
        />
      )}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={`pointer-events-auto flex items-center gap-3 rounded-xl px-4 py-3 border shadow-xl ${
                t.type === 'err'
                  ? 'bg-[#FDE3E1] text-[#C62828] border-[#C62828]/30'
                  : 'bg-[#023976] text-white border-white/15'
              }`}
            >
              {t.type === 'err' ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#FFD354] shrink-0" />
              )}
              <span className="text-sm font-medium flex-1">{t.msg}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                aria-label="Tutup notifikasi"
                className="p-1 rounded-lg opacity-75 hover:opacity-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </>
  );
}
