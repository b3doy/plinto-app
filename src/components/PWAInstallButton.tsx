import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-lg border border-[#1B4332] bg-[#1B4332] text-white font-medium transition-colors hover:bg-[#143225] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/40 whitespace-nowrap shrink-0 ${
          compact ? 'min-h-[40px] px-3 text-xs' : 'w-full min-h-[44px] px-4 py-2 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'Pasang' : 'Pasang Aplikasi'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-lg border border-[#E3E6E9] bg-white text-[#14171A] font-medium transition-colors hover:bg-[#F6F7F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/40 whitespace-nowrap shrink-0 ${
            compact ? 'min-h-[40px] px-3 text-xs' : 'w-full min-h-[44px] px-4 py-2 text-sm'
          }`}
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{compact ? 'Pasang' : 'Pasang di iPhone'}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
            <div className="w-full max-w-sm rounded-xl border border-[#E3E6E9] bg-white p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#14171A]">
                    Pasang Plinto di iPhone / iPad
                  </h3>
                  <p className="mt-1 text-xs text-[#5A626A]">
                    Gunakan offline di lokasi proyek tanpa sinyal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Tutup panduan"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A626A] hover:bg-[#F6F7F8] hover:text-[#14171A]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-[#14171A]">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#5A626A] mt-0.5">01.</span>
                  <span>
                    Ketuk tombol <strong className="inline-flex items-center gap-1"><Share className="w-3.5 h-3.5" /> Bagikan</strong> di bilah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#5A626A] mt-0.5">02.</span>
                  <span>
                    Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs text-[#5A626A] mt-0.5">03.</span>
                  <span>Ketuk <strong>Tambah</strong> di pojok kanan atas.</span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-lg bg-[#1B4332] px-4 text-sm font-medium text-white hover:bg-[#143225] transition-colors"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
