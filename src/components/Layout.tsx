import React from 'react';
import {
  ClipboardCheck,
  Eye,
  EyeOff,
  FileSpreadsheet,
  HardHat,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  WifiOff,
} from 'lucide-react';
import type { Project, StudioProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

export type AppModule = 'portal' | 'rab' | 'sitevisit';

interface LayoutProps {
  activeModule: AppModule;
  onSelectModule: (module: AppModule) => void;
  project: Project;
  studio: StudioProfile;
  clientViewMode: boolean;
  onToggleClientView: () => void;
  isOnline: boolean;
  pendingSyncCount: number;
  onManualSync: () => void;
  onResetDemo: () => void;
  openDefectsCount: number;
  dueMilestonesCount: number;
  unresolvedRevisionsCount: number;
  authUserEmail?: string | null;
  authEmailVerified?: boolean;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onResendVerification?: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppModule;
  label: string;
  mobileLabel: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'portal',
    label: 'Client Portal & Revisi',
    mobileLabel: 'Portal',
    description: 'Tahapan & kuota revisi',
    icon: ClipboardCheck,
  },
  {
    id: 'rab',
    label: 'RAB & Termin',
    mobileLabel: 'RAB',
    description: 'BoQ, termin & invoice',
    icon: FileSpreadsheet,
  },
  {
    id: 'sitevisit',
    label: 'Site Visit',
    mobileLabel: 'Lapangan',
    description: 'Inspeksi & defect list',
    icon: HardHat,
  },
];

export const Layout: React.FC<LayoutProps> = ({
  activeModule,
  onSelectModule,
  project,
  studio,
  clientViewMode,
  onToggleClientView,
  isOnline,
  pendingSyncCount,
  onManualSync,
  onResetDemo,
  openDefectsCount,
  dueMilestonesCount,
  unresolvedRevisionsCount,
  authUserEmail,
  authEmailVerified,
  onOpenAuth,
  onSignOut,
  onResendVerification,
  children,
}) => {
  const getCount = (id: AppModule) => {
    if (id === 'portal') return unresolvedRevisionsCount;
    if (id === 'rab') return dueMilestonesCount;
    return openDefectsCount;
  };

  if (clientViewMode) {
    return (
      <div className="min-h-screen bg-[#F6F7F8] text-[#14171A] flex flex-col">
        {/* Clean Shareable Client Portal Top Bar */}
        <header className="no-print sticky top-0 z-30 border-b border-[#E3E6E9] bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 h-14">
            <span className="font-display text-lg font-bold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0">
              Plinto
            </span>
            <span className="hidden sm:inline text-sm text-[#5A626A] truncate">
              Portal Klien · {project.name}
            </span>
            <button
              type="button"
              onClick={onToggleClientView}
              className="flex items-center gap-2 min-h-[38px] rounded-lg border border-[#E3E6E9] bg-white px-3.5 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors whitespace-nowrap shrink-0"
            >
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
              <span>Kembali ke Mode Studio</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>

        <footer className="no-print border-t border-[#E3E6E9] bg-white">
          <div className="mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 max-w-6xl px-4 sm:px-6 py-5 text-xs text-[#5A626A]">
            <span>{studio.name} · {studio.city}</span>
            <span>{studio.email} · {studio.phone}</span>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#14171A] flex flex-col lg:flex-row">
      {/* Desktop Sidebar (248px) */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-[252px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[#E3E6E9] bg-white">
        <div className="flex flex-col h-full">
          {/* Brand */}
          <div className="flex items-center gap-3 px-6 h-16 border-b border-[#E3E6E9]">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#1B4332] shrink-0">
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-white" fill="none" aria-hidden="true">
                <path d="M4 19h16v2H4v-2z" fill="currentColor" />
                <path
                  d="M6 4h7.5a4.5 4.5 0 0 1 0 9H9v4H6V4zm3 3v3h4.5a1.5 1.5 0 0 0 0-3H9z"
                  fill="currentColor"
                />
              </svg>
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-[#14171A] whitespace-nowrap">
              Plinto
            </span>
          </div>

          {/* Active Project Context */}
          <div className="px-6 py-5 border-b border-[#E3E6E9]">
            <p className="text-[11px] font-medium text-[#5A626A]">Proyek Aktif</p>
            <p className="mt-1 text-sm font-semibold text-[#14171A] leading-snug">
              {project.name}
            </p>
            <p className="mt-1 text-xs text-[#5A626A] font-mono tabular-nums">
              {project.code} · {project.buildingAreaM2} m²
            </p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Navigasi utama">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeModule === item.id;
              const count = getCount(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectModule(item.id)}
                  className={`w-full flex items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/40 ${
                    isActive
                      ? 'bg-[#1B4332]/[0.07] text-[#1B4332]'
                      : 'text-[#5A626A] hover:bg-[#F6F7F8] hover:text-[#14171A]'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] mt-0.5 shrink-0 ${
                      isActive ? 'text-[#1B4332]' : 'text-[#5A626A]'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm truncate ${
                          isActive ? 'font-semibold text-[#1B4332]' : 'font-medium text-[#14171A]'
                        }`}
                      >
                        {item.label}
                      </span>
                      {count > 0 && (
                        <span className="font-mono text-[11px] font-medium text-[#5A626A] tabular-nums shrink-0">
                          {count}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5A626A] truncate mt-0.5">{item.description}</p>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Bottom Sidebar Actions */}
          <div className="px-4 py-4 border-t border-[#E3E6E9] space-y-2.5">
            <button
              type="button"
              onClick={onToggleClientView}
              className="w-full flex items-center justify-center gap-2 min-h-[40px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Buka Mode Klien</span>
            </button>

            <PWAInstallButton />

            {authUserEmail ? (
              <div className="pt-2 border-t border-[#E3E6E9] space-y-2">
                <p className="text-[11px] text-[#1B4332] font-medium truncate" title={authUserEmail}>
                  {authUserEmail}
                </p>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A626A]">
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1 text-[#5A626A] hover:text-[#14171A] transition-colors"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Keluar</span>
                  </button>
                  <button
                    type="button"
                    onClick={onResetDemo}
                    title="Kembalikan data contoh awal"
                    className="inline-flex items-center gap-1 text-[#5A626A] hover:text-[#14171A] transition-colors shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-2 border-t border-[#E3E6E9] space-y-2">
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="w-full flex items-center justify-center gap-2 min-h-[38px] rounded-lg border border-[#1B4332]/25 bg-[#1B4332]/[0.04] px-3 text-xs font-medium text-[#1B4332] hover:bg-[#1B4332]/10 transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Masuk / Akses PIN</span>
                </button>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#5A626A]">
                  <span className="truncate">Mode Demo Lokal</span>
                  <button
                    type="button"
                    onClick={onResetDemo}
                    title="Kembalikan data contoh awal"
                    className="inline-flex items-center gap-1 text-[#5A626A] hover:text-[#14171A] transition-colors shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Compact Header (h-14 = 56px) */}
        <header className="no-print lg:hidden sticky top-0 z-30 flex items-center justify-between gap-3 h-14 px-4 border-b border-[#E3E6E9] bg-white/95 backdrop-blur-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1B4332] shrink-0">
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-white" fill="none" aria-hidden="true">
                <path d="M4 19h16v2H4v-2z" fill="currentColor" />
                <path
                  d="M6 4h7.5a4.5 4.5 0 0 1 0 9H9v4H6V4zm3 3v3h4.5a1.5 1.5 0 0 0 0-3H9z"
                  fill="currentColor"
                />
              </svg>
            </div>
            <span className="font-display text-base font-bold tracking-tight text-[#14171A] whitespace-nowrap shrink-0">
              Plinto
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton compact />
            {!authUserEmail ? (
              <button
                type="button"
                onClick={onOpenAuth}
                aria-label="Masuk atau Akses PIN"
                className="flex items-center justify-center min-h-[38px] min-w-[38px] rounded-lg border border-[#E3E6E9] bg-white text-[#1B4332] hover:bg-[#F6F7F8]"
              >
                <LogIn className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Keluar akun"
                className="flex items-center justify-center min-h-[38px] min-w-[38px] rounded-lg border border-[#E3E6E9] bg-white text-[#5A626A] hover:bg-[#F6F7F8]"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleClientView}
              className="flex items-center gap-1.5 min-h-[38px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8] whitespace-nowrap shrink-0"
            >
              <Eye className="w-3.5 h-3.5 shrink-0" />
              <span>Klien</span>
            </button>
          </div>
        </header>

        {/* Desktop Minimal Top Bar */}
        <header className="no-print hidden lg:flex items-center justify-between gap-8 h-16 px-8 border-b border-[#E3E6E9] bg-white">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[#5A626A] whitespace-nowrap">{studio.name}</span>
            <span className="text-[#C5CAD0]" aria-hidden="true">/</span>
            <span className="font-medium text-[#14171A] truncate">{project.name}</span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            {pendingSyncCount > 0 && isOnline && (
              <button
                type="button"
                onClick={onManualSync}
                className="flex items-center gap-1.5 text-xs font-medium text-amber-800 hover:text-amber-900 whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Sinkronkan {pendingSyncCount} data</span>
              </button>
            )}
            <span className="text-xs text-[#5A626A] font-mono tabular-nums whitespace-nowrap">
              {project.code}{project.accessPin ? ` · PIN ${project.accessPin}` : ''}
            </span>
          </div>
        </header>

        {/* Unverified Email Notice (only shown if logged in via Email/Password and not yet verified) */}
        {authUserEmail && authEmailVerified === false && (
          <div className="no-print border-b border-amber-200 bg-amber-50 px-4 lg:px-8 py-2.5">
            <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <span>
                Email <strong>{authUserEmail}</strong> belum terverifikasi. Perubahan tetap disimpan lokal di perangkat hingga email diverifikasi untuk sinkronisasi cloud.
              </span>
              {onResendVerification && (
                <button
                  type="button"
                  onClick={onResendVerification}
                  className="font-semibold underline underline-offset-2 whitespace-nowrap"
                >
                  Kirim ulang verifikasi
                </button>
              )}
            </div>
          </div>
        )}

        {/* Real Offline Banner (only rendered when actually offline or items waiting sync) */}
        {(!isOnline || pendingSyncCount > 0) && (
          <div className="no-print border-b border-amber-200 bg-amber-50 px-4 lg:px-8 py-2.5">
            <div className="mx-auto max-w-6xl flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                {!isOnline ? (
                  <>
                    <WifiOff className="w-4 h-4 shrink-0" />
                    <span>
                      <strong>Mode Offline Aktif</strong> — Perubahan disimpan aman di IndexedDB perangkat dan akan disinkronkan otomatis saat kembali online.
                    </span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 shrink-0" />
                    <span>
                      <strong>{pendingSyncCount} catatan lapangan</strong> menunggu sinkronisasi ke cloud.
                    </span>
                  </>
                )}
              </div>
              {isOnline && pendingSyncCount > 0 && (
                <button
                  type="button"
                  onClick={onManualSync}
                  className="font-semibold underline underline-offset-2 hover:text-amber-950 whitespace-nowrap"
                >
                  Sinkronkan sekarang
                </button>
              )}
            </div>
          </div>
        )}

        {/* Viewport Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (h-16 = 64px; Header 56 + Bottom 64 = 120px ~14% on 844px mobile) */}
      <nav
        aria-label="Navigasi bawah"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[#E3E6E9] bg-white/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-3 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            const count = getCount(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectModule(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors focus-visible:outline-none ${
                  isActive ? 'text-[#1B4332]' : 'text-[#5A626A]'
                }`}
              >
                <div className="relative flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                  {count > 0 && (
                    <span className="absolute -top-1 -right-3 font-mono text-[10px] font-semibold text-[#1B4332] tabular-nums">
                      {count}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
