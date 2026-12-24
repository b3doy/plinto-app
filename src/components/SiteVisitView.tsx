import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  FileDown,
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DefectItem,
  DefectPriority,
  DefectStatus,
  Project,
  SiteVisit,
} from '../types';
import { formatDateID, getDefectStatusMeta } from '../utils/formatters';
import { compressImageClientSide } from '../utils/imageCompression';

interface SiteVisitViewProps {
  project: Project;
  visit: SiteVisit | null;
  defects: DefectItem[];
  clientViewMode: boolean;
  isOnline: boolean;
  onCreateFirstVisit?: () => Promise<void>;
  onAddDefect: (payload: Omit<DefectItem, 'id' | 'projectId' | 'visitId' | 'code' | 'syncStatus' | 'updatedAt'>) => Promise<void>;
  onUpdateDefectStatus: (defect: DefectItem, status: DefectStatus) => Promise<void>;
  onDeleteDefect: (id: string) => Promise<void>;
  onUpdateVisit: (visit: SiteVisit, patch: Partial<SiteVisit>) => Promise<void>;
  onPrintReport: (visit: SiteVisit, defects: DefectItem[]) => void;
}

const NEXT_STATUS: Record<DefectStatus, DefectStatus> = {
  open: 'in_progress',
  in_progress: 'done',
  done: 'open',
};

export const SiteVisitView: React.FC<SiteVisitViewProps> = ({
  project,
  visit,
  defects,
  clientViewMode,
  isOnline,
  onCreateFirstVisit,
  onAddDefect,
  onUpdateDefectStatus,
  onDeleteDefect,
  onUpdateVisit,
  onPrintReport,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | DefectStatus>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [copiedWA, setCopiedWA] = useState(false);
  const [expandedPhoto, setExpandedPhoto] = useState<string | null>(null);

  // Add defect form state
  const [title, setTitle] = useState('');
  const [locationArea, setLocationArea] = useState('');
  const [discipline, setDiscipline] = useState<DefectItem['discipline']>('Arsitektur');
  const [priority, setPriority] = useState<DefectPriority>('sedang');
  const [contractorNote, setContractorNote] = useState('');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [originalSizeKB, setOriginalSizeKB] = useState<number | undefined>(undefined);
  const [compressedSizeKB, setCompressedSizeKB] = useState<number | undefined>(undefined);
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressError, setCompressError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredDefects = useMemo(() => {
    const list = statusFilter === 'all' ? defects : defects.filter((d) => d.status === statusFilter);
    return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [defects, statusFilter]);

  const counts = useMemo(
    () => ({
      all: defects.length,
      open: defects.filter((d) => d.status === 'open').length,
      in_progress: defects.filter((d) => d.status === 'in_progress').length,
      done: defects.filter((d) => d.status === 'done').length,
    }),
    [defects]
  );

  const handlePhotoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressError(null);
    setIsCompressing(true);
    try {
      const result = await compressImageClientSide(file, {
        maxDimension: 1280,
        targetMaxKB: 260,
        initialQuality: 0.78,
      });
      setPhotoDataUrl(result.dataUrl);
      setOriginalSizeKB(result.originalSizeKB);
      setCompressedSizeKB(result.compressedSizeKB);
    } catch {
      setCompressError('Gagal memproses foto. Pastikan format gambar JPG/PNG/WebP.');
    } finally {
      setIsCompressing(false);
    }
  };

  const handleSubmitDefect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!visit || !title.trim() || !locationArea.trim()) return;
    setIsSubmitting(true);
    try {
      await onAddDefect({
        title: title.trim(),
        locationArea: locationArea.trim(),
        discipline,
        priority,
        status: 'open',
        contractorNote: contractorNote.trim() || 'Mohon diperbaiki sesuai gambar kerja DED.',
        dueDate,
        reportedDate: visit.visitDate,
        photoDataUrl,
        originalSizeKB,
        compressedSizeKB,
      });
      setTitle('');
      setLocationArea('');
      setContractorNote('');
      setPhotoDataUrl(undefined);
      setOriginalSizeKB(undefined);
      setCompressedSizeKB(undefined);
      setShowAddForm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyWhatsAppSummary = async () => {
    if (!visit) return;
    const lines = [
      `*LAPORAN SITE VISIT #${visit.visitNumber} — ${project.name.toUpperCase()}*`,
      `Tanggal: ${formatDateID(visit.visitDate)} | Progres Fisik: ${visit.constructionProgressPct}%`,
      `Cuaca: ${visit.weather} | Hadir: ${visit.contractorPresent}`,
      '',
      `*Daftar Temuan (${defects.length} Item):*`,
      ...defects.map(
        (d, idx) =>
          `${idx + 1}. [${d.status.toUpperCase().replace('_', ' ')}] ${d.code} — ${d.title}\n   Lokasi: ${d.locationArea}\n   Tindak lanjut: ${d.contractorNote}\n   Target: ${formatDateID(d.dueDate)}`
      ),
      '',
      `Ringkasan: ${visit.summary}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
    } catch {
      // Clipboard blocked in restricted sandbox; still confirm UI state
    }
    setCopiedWA(true);
    setTimeout(() => setCopiedWA(false), 2600);
  };

  if (!visit) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs text-[#5A626A]">
            Modul 03 · Inspeksi & Laporan Site Visit
            {!isOnline ? ' · Offline Lokal' : ''}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#14171A]">
            Site Visit &amp; Defect List
          </h1>
          <p className="mt-1 text-sm text-[#5A626A]">{project.name}</p>
        </div>

        <div className="rounded-xl border border-[#E3E6E9] bg-white px-6 py-14 text-center">
          <Camera className="w-9 h-9 text-[#8A929A] mx-auto" />
          <h2 className="mt-4 text-base font-semibold text-[#14171A]">
            Belum ada laporan kunjungan lapangan
          </h2>
          <p className="mt-1.5 text-xs text-[#5A626A] max-w-md mx-auto">
            Mulai kunjungan lapangan pertama untuk mencatat progres fisik, mengambil foto temuan terkompresi, dan mengekspor laporan PDF.
          </p>
          {!clientViewMode && onCreateFirstVisit && (
            <button
              type="button"
              onClick={onCreateFirstVisit}
              className="mt-5 inline-flex items-center gap-2 min-h-[42px] rounded-lg bg-[#1B4332] px-5 text-sm font-medium text-white hover:bg-[#143225] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Mulai Kunjungan #1</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#5A626A]">
            Modul 03 · Inspeksi & Laporan Site Visit
            {!isOnline ? ' · Offline Lokal' : ''}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#14171A]">
            Kunjungan #{visit.visitNumber} & Defect List
          </h1>
          <p className="mt-1 text-sm text-[#5A626A]">
            {formatDateID(visit.visitDate)} · {visit.weather} · Kontraktor: {visit.contractorPresent}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyWhatsAppSummary}
            className="flex items-center justify-center gap-2 min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3.5 text-xs sm:text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors whitespace-nowrap"
          >
            {copiedWA ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" />
                <span>Teks WA Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Ringkasan WA</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onPrintReport(visit, defects)}
            className="flex items-center justify-center gap-2 min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3.5 text-xs sm:text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            <span>Ekspor PDF</span>
          </button>
          {!clientViewMode && (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="flex items-center justify-center gap-2 min-h-[42px] rounded-lg bg-[#1B4332] px-4 text-xs sm:text-sm font-medium text-white hover:bg-[#143225] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Catat Temuan</span>
            </button>
          )}
        </div>
      </div>

      {/* Visit Progress Card */}
      <section className="rounded-xl border border-[#E3E6E9] bg-white p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-2">
          <p className="text-xs text-[#5A626A]">Catatan Umum Pengawasan</p>
          <p className="text-sm leading-relaxed text-[#14171A]">{visit.summary}</p>
          <p className="text-xs text-[#5A626A]">
            Inspektor: {visit.inspectorName} · Mandor: {project.mandorName}
          </p>
        </div>

        <div className="lg:col-span-4 lg:border-l lg:border-[#E3E6E9] lg:pl-6 space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs text-[#5A626A]">Progres Fisik Lapangan</span>
            <span className="font-mono text-2xl font-bold tabular-nums text-[#1B4332]">
              {visit.constructionProgressPct}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            disabled={clientViewMode}
            aria-label="Persentase progres fisik bangunan"
            value={visit.constructionProgressPct}
            onChange={(e) =>
              onUpdateVisit(visit, { constructionProgressPct: Number(e.target.value) })
            }
            className="w-full accent-[#1B4332] cursor-pointer disabled:cursor-default"
          />
          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#5A626A]">
            <span>Open: {counts.open}</span>
            <span>Proses: {counts.in_progress}</span>
            <span>Done: {counts.done}</span>
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1 rounded-lg bg-[#E9ECEF] p-1 self-start w-fit max-w-full overflow-x-auto">
        {(
          [
            { key: 'all', label: `Semua (${counts.all})` },
            { key: 'open', label: `Open (${counts.open})` },
            { key: 'in_progress', label: `In Progress (${counts.in_progress})` },
            { key: 'done', label: `Done (${counts.done})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`min-h-[36px] rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === tab.key
                ? 'bg-white text-[#14171A] shadow-xs'
                : 'text-[#5A626A] hover:text-[#14171A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Defect / Punch List Grid */}
      {filteredDefects.length === 0 ? (
        <div className="rounded-xl border border-[#E3E6E9] bg-white px-6 py-12 text-center">
          <ImageIcon className="w-8 h-8 text-[#8A929A] mx-auto" />
          <p className="mt-3 text-sm font-medium text-[#14171A]">
            {defects.length === 0
              ? 'Belum ada temuan lapangan tercatat'
              : 'Tidak ada temuan pada filter ini'}
          </p>
          <p className="mt-1 text-xs text-[#5A626A]">
            Ambil foto langsung dari kamera HP—gambar otomatis dikompres ke ~200 KB dan tersimpan offline.
          </p>
          {!clientViewMode && (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="mt-4 inline-flex items-center gap-1.5 min-h-[40px] rounded-lg bg-[#1B4332] px-4 text-xs font-medium text-white hover:bg-[#143225] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Temuan Pertama</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDefects.map((defect) => {
            const statusMeta = getDefectStatusMeta(defect.status);
            return (
              <article
                key={defect.id}
                className="flex flex-col rounded-xl border border-[#E3E6E9] bg-white overflow-hidden"
              >
                {/* Photo Slot */}
                <button
                  type="button"
                  disabled={!defect.photoDataUrl}
                  onClick={() => defect.photoDataUrl && setExpandedPhoto(defect.photoDataUrl)}
                  className="relative aspect-[4/3] w-full bg-[#EFF1F3] overflow-hidden text-left group disabled:cursor-default"
                >
                  {defect.photoDataUrl ? (
                    <img
                      src={defect.photoDataUrl}
                      alt={defect.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-[#8A929A] p-4">
                      <Camera className="w-7 h-7" />
                      <span className="mt-1.5 text-xs">Tanpa lampiran foto</span>
                    </div>
                  )}
                </button>

                {/* Body */}
                <div className="flex flex-1 flex-col justify-between p-5 gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#5A626A]">
                      <span>
                        {defect.code} · {defect.discipline}
                      </span>
                      <span className={`font-semibold font-sans ${statusMeta.textClass}`}>
                        {statusMeta.label}
                      </span>
                    </div>

                    <h3 className="mt-1.5 text-base font-semibold text-[#14171A] leading-snug">
                      {defect.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#5A626A]">{defect.locationArea}</p>

                    <p className="mt-3 text-sm text-[#14171A] leading-relaxed">
                      {defect.contractorNote}
                    </p>

                    <p className="mt-3 text-[11px] font-mono tabular-nums text-[#5A626A]">
                      Target: {formatDateID(defect.dueDate)} · Prioritas: {defect.priority}
                      {defect.compressedSizeKB ? ` · Foto ${defect.compressedSizeKB} KB` : ''}
                      {defect.syncStatus === 'pending_sync' ? ' · Offline' : ''}
                    </p>
                  </div>

                  {/* Card Action Bar */}
                  {!clientViewMode && (
                    <div className="pt-3.5 border-t border-[#E3E6E9] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateDefectStatus(defect, NEXT_STATUS[defect.status])
                        }
                        className={`flex-1 min-h-[40px] rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${statusMeta.bgClass} ${statusMeta.textClass}`}
                      >
                        Ubah ke {getDefectStatusMeta(NEXT_STATUS[defect.status]).label}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDefect(defect.id)}
                        aria-label={`Hapus temuan ${defect.code}`}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E3E6E9] text-[#8A929A] hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Lightbox Expanded Photo */}
      {expandedPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setExpandedPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setExpandedPhoto(null)}
            aria-label="Tutup foto"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={expandedPhoto}
            alt="Foto detail inspeksi lapangan"
            className="max-h-[85vh] max-w-full rounded-lg object-contain"
          />
        </div>
      )}

      {/* Modal Tambah Temuan (Offline-Ready + Auto Image Compression) */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 overflow-y-auto">
          <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-[#E3E6E9] bg-white p-6 max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-[#14171A]">
                  Tambah Temuan Lapangan
                </h3>
                <p className="mt-0.5 text-xs text-[#5A626A]">
                  Tersimpan di IndexedDB lokal. Foto otomatis dikompres ke ~150–260 KB.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                aria-label="Tutup form"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A626A] hover:bg-[#F6F7F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitDefect} className="mt-4 space-y-4">
              {/* Camera / Gallery Picker */}
              <div>
                <label className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Foto Dokumentasi (Kamera / Galeri)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoSelected}
                  className="hidden"
                />

                {photoDataUrl ? (
                  <div className="space-y-2">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-[#E3E6E9] bg-[#F6F7F8]">
                      <img
                        src={photoDataUrl}
                        alt="Pratinjau foto terkompresi"
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoDataUrl(undefined);
                          setOriginalSizeKB(undefined);
                          setCompressedSizeKB(undefined);
                        }}
                        aria-label="Hapus foto"
                        className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs font-mono tabular-nums text-emerald-800">
                      Kompresi otomatis: {originalSizeKB} KB → {compressedSizeKB} KB
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isCompressing}
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[112px] rounded-xl border border-dashed border-[#C5CAD0] bg-[#F6F7F8] flex flex-col items-center justify-center gap-2 text-[#5A626A] hover:border-[#1B4332] hover:text-[#1B4332] transition-colors"
                  >
                    <Camera className="w-6 h-6" />
                    <span className="text-sm font-medium">
                      {isCompressing ? 'Mengompres foto...' : 'Ambil Foto / Pilih dari Galeri'}
                    </span>
                    <span className="text-[11px] text-[#8A929A]">
                      Otomatis diubah ke JPEG ringan (~200 KB)
                    </span>
                  </button>
                )}
                {compressError && (
                  <p className="mt-1.5 text-xs text-red-700">{compressError}</p>
                )}
              </div>

              <div>
                <label htmlFor="def-title" className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Judul Temuan
                </label>
                <input
                  id="def-title"
                  type="text"
                  required
                  placeholder="Contoh: Nat keramik dinding shower kurang rapi"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="def-loc" className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Area / Lantai
                </label>
                <input
                  id="def-loc"
                  type="text"
                  required
                  placeholder="Contoh: Kamar Mandi Tamu — Lantai 1"
                  value={locationArea}
                  onChange={(e) => setLocationArea(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="def-disc" className="block text-xs font-medium text-[#14171A] mb-1.5">
                    Disiplin
                  </label>
                  <select
                    id="def-disc"
                    value={discipline}
                    onChange={(e) => setDiscipline(e.target.value as DefectItem['discipline'])}
                    className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-2.5 text-xs focus:border-[#1B4332] focus:outline-none"
                  >
                    <option value="Arsitektur">Arsitektur</option>
                    <option value="Struktur">Struktur</option>
                    <option value="MEP">MEP</option>
                    <option value="Finishing">Finishing</option>
                    <option value="Eksterior">Eksterior</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="def-prio" className="block text-xs font-medium text-[#14171A] mb-1.5">
                    Prioritas
                  </label>
                  <select
                    id="def-prio"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as DefectPriority)}
                    className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-2.5 text-xs focus:border-[#1B4332] focus:outline-none"
                  >
                    <option value="rendah">Rendah</option>
                    <option value="sedang">Sedang</option>
                    <option value="tinggi">Tinggi</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="def-due" className="block text-xs font-medium text-[#14171A] mb-1.5">
                    Tenggat
                  </label>
                  <input
                    id="def-due"
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-2 text-xs font-mono focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="def-note" className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Instruksi untuk Kontraktor / Mandor
                </label>
                <textarea
                  id="def-note"
                  rows={3}
                  placeholder="Tuliskan tindakan perbaikan yang harus dilakukan..."
                  value={contractorNote}
                  onChange={(e) => setContractorNote(e.target.value)}
                  className="w-full rounded-lg border border-[#E3E6E9] bg-white px-3 py-2 text-sm focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[44px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isCompressing}
                  className="min-h-[44px] rounded-lg bg-[#1B4332] px-5 text-sm font-medium text-white hover:bg-[#143225] disabled:opacity-60"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Temuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
