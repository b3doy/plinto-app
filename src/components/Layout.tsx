import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ClipboardCheck,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderPlus,
  HardHat,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Trash2,
  WifiOff,
} from 'lucide-react';
import type { Project, StudioProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

export type AppModule = 'portal' | 'rab' | 'sitevisit';

interface LayoutProps {
  activeModule: AppModule;
  onSelectModule: (module: AppModule) => void;
  projects: Project[];
  project: Project | null;
  onSelectProject: (projectId: string) => void;
  onCreateProject: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (project: Project) => void;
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
  projects,
  project,
  onSelectProject,
  onCreateProject,
  onEditProject,
  onDeleteProject,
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
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [mobileSwitcherOpen, setMobileSwitcherOpen] = useState(false);
  const sidebarSwitcherRef = useRef<HTMLDivElement>(null);
  const mobileSwitcherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        sidebarSwitcherRef.current &&
        !sidebarSwitcherRef.current.contains(e.target as Node)
      ) {
        setSwitcherOpen(false);
      }
      if (
        mobileSwitcherRef.current &&
        !mobileSwitcherRef.current.contains(e.target as Node)
      ) {
        setMobileSwitcherOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getCount = (id: AppModule) => {
    if (!project) return 0;
    if (id === 'portal') return unresolvedRevisionsCount;
    if (id === 'rab') return dueMilestonesCount;
    return openDefectsCount;
  };

  if (clientViewMode) {
    return (
      <div className="min-h-screen bg-[#F6F7F8] text-[#14171A] flex flex-col">
        <header className="no-print sticky top-0 z-30 border-b border-[#E3E6E9] bg-white/95 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 h-14">
            <span className="font-display text-lg font-bold tracking-tight text-[#1B4332] whitespace-nowrap shrink-0">
              Plinto
            </span>
            <span className="hidden sm:inline text-sm text-[#5A626A] truncate">
              Portal Klien{project ? ` · ${project.name}` : ''}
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

  const renderProjectMenuItems = (closeFn: () => void) => (
    <div className="rounded-xl border border-[#E3E6E9] bg-white shadow-lg overflow-hidden">
      <div className="max-h-60 overflow-y-auto divide-y divide-[#E3E6E9]">
        {projects.length === 0 ? (
          <p className="px-3.5 py-3 text-xs text-[#5A626A]">Belum ada proyek.</p>
        ) : (
          projects.map((p) => {
            const isSelected = project?.id === p.id;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-1 px-3 py-2.5 transition-colors ${
                  isSelected ? 'bg-[#1B4332]/[0.06]' : 'hover:bg-[#F6F7F8]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectProject(p.id);
                    closeFn();
                  }}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="flex items-center gap-1.5">
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#1B4332] shrink-0" />}
                    <span
                      className={`text-xs truncate ${
                        isSelected ? 'font-semibold text-[#1B4332]' : 'font-medium text-[#14171A]'
                      }`}
                    >
                      {p.name}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#5A626A] truncate">
                    {p.code} · {p.buildingAreaM2} m²
                  </p>
                </button>
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeFn();
                      onEditProject(p);
                    }}
                    title="Edit info proyek"
                    aria-label={`Edit ${p.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-[#5A626A] hover:bg-[#1B4332]/10 hover:text-[#1B4332]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeFn();
                      onDeleteProject(p);
                    }}
                    title="Hapus proyek"
                    aria-label={`Hapus ${p.name}`}
                    className="flex h-7 w-7 items-center justify-center rounded-md text-[#8A929A] hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="border-t border-[#E3E6E9] p-1.5 bg-[#F6F7F8]">
        <button
          type="button"
          onClick={() => {
            closeFn();
            onCreateProject();
          }}
          className="w-full flex items-center justify-center gap-1.5 min-h-[36px] rounded-lg bg-[#1B4332] px-3 text-xs font-medium text-white hover:bg-[#143225] transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>Proyek Baru</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#14171A] flex flex-col lg:flex-row">
      {/* Desktop Sidebar (256px) */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-[256px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen border-r border-[#E3E6E9] bg-white">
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

          {/* Active Project Switcher */}
          <div ref={sidebarSwitcherRef} className="relative px-4 py-4 border-b border-[#E3E6E9]">
            <p className="px-1 text-[11px] font-medium text-[#5A626A] mb-1.5">
              Proyek Aktif ({projects.length})
            </p>
            {project ? (
              <button
                type="button"
                onClick={() => setSwitcherOpen((prev) => !prev)}
                className="w-full flex items-center justify-between gap-2 rounded-lg border border-[#E3E6E9] bg-[#F6F7F8]/70 hover:bg-[#F6F7F8] px-3 py-2 text-left transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#14171A] truncate">
                    {project.name}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5A626A] font-mono tabular-nums truncate">
                    {project.code} · {project.buildingAreaM2} m²
                  </p>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#5A626A] shrink-0 transition-transform ${
                    switcherOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateProject}
                className="w-full flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg bg-[#1B4332] px-3 text-xs font-medium text-white hover:bg-[#143225] transition-colors"
              >
                <FolderPlus className="w-3.5 h-3.5 shrink-0" />
                <span>Buat Proyek Pertama</span>
              </button>
            )}

            {switcherOpen && (
              <div className="absolute left-4 right-4 top-[calc(100%-6px)] z-40">
                {renderProjectMenuItems(() => setSwitcherOpen(false))}
              </div>
            )}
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
                  disabled={!project}
                  onClick={() => onSelectModule(item.id)}
                  className={`w-full flex items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/40 disabled:opacity-45 disabled:cursor-not-allowed ${
                    isActive && project
                      ? 'bg-[#1B4332]/[0.07] text-[#1B4332]'
                      : 'text-[#5A626A] hover:bg-[#F6F7F8] hover:text-[#14171A]'
                  }`}
                >
                  <Icon
                    className={`w-[18px] h-[18px] mt-0.5 shrink-0 ${
                      isActive && project ? 'text-[#1B4332]' : 'text-[#5A626A]'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm truncate ${
                          isActive && project
                            ? 'font-semibold text-[#1B4332]'
                            : 'font-medium text-[#14171A]'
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
            {project && (
              <button
                type="button"
                onClick={onToggleClientView}
                className="w-full flex items-center justify-center gap-2 min-h-[40px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors whitespace-nowrap"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>Buka Mode Klien</span>
              </button>
            )}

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
        <header className="no-print lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 h-14 px-4 border-b border-[#E3E6E9] bg-white/95 backdrop-blur-sm">
          <div className="flex items-center gap-2 min-w-0">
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
            {project && (
              <button
                type="button"
                onClick={onToggleClientView}
                className="flex items-center gap-1.5 min-h-[38px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8] whitespace-nowrap shrink-0"
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>Klien</span>
              </button>
            )}
          </div>
        </header>

        {/* Mobile Project Switcher Strip (scrolls cleanly, does not add sticky height) */}
        {project && (
          <div
            ref={mobileSwitcherRef}
            className="no-print lg:hidden relative border-b border-[#E3E6E9] bg-white px-4 py-2"
          >
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileSwitcherOpen((prev) => !prev)}
                className="flex-1 min-w-0 flex items-center justify-between gap-2 min-h-[38px] rounded-lg border border-[#E3E6E9] bg-[#F6F7F8]/70 px-3 text-left"
              >
                <span className="text-xs font-semibold text-[#14171A] truncate">
                  {project.name}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#5A626A] shrink-0 transition-transform ${
                    mobileSwitcherOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={onCreateProject}
                aria-label="Buat proyek baru"
                className="flex h-[38px] w-[38px] items-center justify-center rounded-lg bg-[#1B4332] text-white shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
            {mobileSwitcherOpen && (
              <div className="absolute left-4 right-4 top-full mt-1 z-40">
                {renderProjectMenuItems(() => setMobileSwitcherOpen(false))}
              </div>
            )}
          </div>
        )}

        {/* Desktop Minimal Top Bar */}
        <header className="no-print hidden lg:flex items-center justify-between gap-6 h-16 px-8 border-b border-[#E3E6E9] bg-white">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[#5A626A] whitespace-nowrap">{studio.name}</span>
            {project && (
              <>
                <span className="text-[#C5CAD0]" aria-hidden="true">/</span>
                <span className="font-medium text-[#14171A] truncate">{project.name}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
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
            {project && (
              <>
                <span className="text-xs text-[#5A626A] font-mono tabular-nums whitespace-nowrap">
                  {project.code}{project.accessPin ? ` · PIN ${project.accessPin}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onEditProject(project)}
                  className="inline-flex items-center gap-1.5 min-h-[34px] rounded-lg border border-[#E3E6E9] bg-white px-2.5 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8] whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5 shrink-0" />
                  <span>Edit Proyek</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onCreateProject}
              className="inline-flex items-center gap-1.5 min-h-[34px] rounded-lg bg-[#1B4332] px-3 text-xs font-medium text-white hover:bg-[#143225] whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>Proyek Baru</span>
            </button>
          </div>
        </header>

        {/* Unverified Email Notice */}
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

        {/* Real Offline Banner */}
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

      {/* Mobile Bottom Navigation Bar */}
      {project && (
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
      )}
    </div>
  );
};
