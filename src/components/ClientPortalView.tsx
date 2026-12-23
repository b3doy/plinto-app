import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  FileText,
  MapPin,
  MessageSquarePlus,
  Plus,
  X,
} from 'lucide-react';
import type { PhaseKey, Project, ProjectPhase, RevisionEntry } from '../types';
import { formatDateID, getPhaseStatusMeta } from '../utils/formatters';

interface ClientPortalViewProps {
  project: Project;
  phases: ProjectPhase[];
  revisions: RevisionEntry[];
  clientViewMode: boolean;
  onApprovePhase: (phase: ProjectPhase, approverName: string) => Promise<void>;
  onAddRevision: (payload: {
    phaseKey: PhaseKey;
    title: string;
    description: string;
    requestedBy: 'klien' | 'studio';
    requesterName: string;
  }) => Promise<void>;
  onToggleRevisionResolved: (revision: RevisionEntry) => Promise<void>;
}

export const ClientPortalView: React.FC<ClientPortalViewProps> = ({
  project,
  phases,
  revisions,
  clientViewMode,
  onApprovePhase,
  onAddRevision,
  onToggleRevisionResolved,
}) => {
  const sortedPhases = useMemo(
    () => [...phases].sort((a, b) => a.order - b.order),
    [phases]
  );

  const [selectedPhaseKey, setSelectedPhaseKey] = useState<PhaseKey>(
    phases.find((p) => p.status === 'waiting_approval')?.key ?? project.activePhaseKey
  );
  const [showRevisionModal, setShowRevisionModal] = useState(false);
  const [revTitle, setRevTitle] = useState('');
  const [revDescription, setRevDescription] = useState('');
  const [revRequester, setRevRequester] = useState(
    clientViewMode ? project.clientName.split('&')[0].trim() : 'Ar. Dimas Prakoso'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [approvalSuccessText, setApprovalSuccessText] = useState<string | null>(null);

  const selectedPhase = useMemo(
    () => sortedPhases.find((p) => p.key === selectedPhaseKey) ?? sortedPhases[0],
    [sortedPhases, selectedPhaseKey]
  );

  const phaseRevisions = useMemo(
    () =>
      revisions
        .filter((r) => r.phaseKey === selectedPhase?.key)
        .sort((a, b) => b.revisionNumber - a.revisionNumber),
    [revisions, selectedPhase]
  );

  const usedRevisions = phaseRevisions.length;
  const revisionLimit = selectedPhase?.revisionLimit ?? 3;
  const quotaExceeded = usedRevisions >= revisionLimit;
  const completedCount = sortedPhases.filter((p) => p.status === 'approved').length;

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/?portal=${project.shareToken}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Fallback ignored gracefully in restricted iframe contexts
    }
    setCopiedShareLink(true);
    setTimeout(() => setCopiedShareLink(false), 2400);
  };

  const handleOpenRevisionForm = () => {
    setRevRequester(
      clientViewMode ? project.clientName.split('&')[0].trim() : 'Ar. Dimas Prakoso'
    );
    setRevTitle('');
    setRevDescription('');
    setShowRevisionModal(true);
  };

  const handleSubmitRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPhase || !revTitle.trim()) return;
    setIsSubmitting(true);
    try {
      await onAddRevision({
        phaseKey: selectedPhase.key,
        title: revTitle.trim(),
        description: revDescription.trim(),
        requestedBy: clientViewMode ? 'klien' : 'studio',
        requesterName: revRequester.trim() || project.clientName,
      });
      setShowRevisionModal(false);
      setRevTitle('');
      setRevDescription('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApproveClick = async () => {
    if (!selectedPhase) return;
    setIsSubmitting(true);
    try {
      await onApprovePhase(selectedPhase, project.clientName.split('&')[0].trim());
      setApprovalSuccessText(`Tahap ${selectedPhase.shortTitle} telah disetujui.`);
      setTimeout(() => setApprovalSuccessText(null), 3500);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!selectedPhase) return null;

  const statusMeta = getPhaseStatusMeta(selectedPhase.status);

  return (
    <div className="space-y-8">
      {/* Page Intro & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#5A626A]">
            {clientViewMode ? 'Tampilan Klien · Read & Approval' : 'Modul 01 · Client Portal & Revision Tracker'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#14171A] text-balance">
            {project.name}
          </h1>
          <p className="mt-1.5 text-sm text-[#5A626A] flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              {project.location}
            </span>
            <span aria-hidden="true">·</span>
            <span>{project.floors} Lantai</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">LT {project.landAreaM2} m² / LB {project.buildingAreaM2} m²</span>
          </p>
        </div>

        {!clientViewMode && (
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="flex items-center justify-center gap-2 min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            {copiedShareLink ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" />
                <span>Tautan Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>Salin Tautan Klien</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Hero Split: Architectural Visual + Concise Project Brief */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border border-[#E3E6E9] bg-white rounded-xl overflow-hidden items-stretch">
        <div className="lg:col-span-7 relative min-h-[220px] sm:min-h-[280px] bg-[#E8ECEA]">
          {!imageError ? (
            <img
              src={project.heroImage}
              alt={`Perspektif arsitektur ${project.name}`}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[220px] w-full flex-col items-center justify-center bg-gradient-to-br from-[#1B4332]/10 via-[#E8ECEA] to-[#DCE2DF] p-6 text-center">
              <FileText className="w-8 h-8 text-[#1B4332]/70" />
              <p className="mt-2 text-sm font-medium text-[#14171A]">{project.name}</p>
              <p className="text-xs text-[#5A626A] mt-0.5">{project.location}</p>
            </div>
          )}
        </div>
        <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div>
            <p className="text-xs text-[#5A626A]">Ringkasan Konsep</p>
            <p className="mt-2 text-sm leading-relaxed text-[#14171A]">
              {project.architectSummary}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-4 pt-5 border-t border-[#E3E6E9]">
            <div>
              <p className="text-xs text-[#5A626A]">Klien</p>
              <p className="mt-0.5 text-sm font-medium text-[#14171A] leading-snug">
                {project.clientName}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A626A]">Tahap Selesai</p>
              <p className="mt-0.5 text-sm font-semibold font-mono tabular-nums text-[#14171A]">
                {completedCount} / {sortedPhases.length} Tahap
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A626A]">Kontraktor</p>
              <p className="mt-0.5 text-sm font-medium text-[#14171A] leading-snug">
                {project.contractorName}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5A626A]">Target Selesai</p>
              <p className="mt-0.5 text-sm font-medium font-mono tabular-nums text-[#14171A]">
                {formatDateID(project.targetCompletionDate)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Stage Architectural Timeline */}
      <section aria-label="Tahapan proyek">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-base font-semibold text-[#14171A]">Tahapan Proyek</h2>
          <span className="text-xs text-[#5A626A]">Pilih tahap untuk melihat dokumen & revisi</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {sortedPhases.map((phase) => {
            const isSelected = phase.key === selectedPhase.key;
            const pMeta = getPhaseStatusMeta(phase.status);
            const revCount = revisions.filter((r) => r.phaseKey === phase.key).length;
            return (
              <button
                key={phase.id}
                type="button"
                onClick={() => setSelectedPhaseKey(phase.key)}
                className={`group flex flex-col justify-between min-h-[96px] rounded-xl border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]/40 ${
                  isSelected
                    ? 'border-[#1B4332] bg-[#1B4332]/[0.04]'
                    : 'border-[#E3E6E9] bg-white hover:border-[#C5CAD0]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-[#5A626A] tabular-nums">
                    0{phase.order}
                  </span>
                  <span className={`h-2 w-2 rounded-full ${pMeta.dotClass}`} aria-hidden="true" />
                </div>
                <div className="mt-3">
                  <p
                    className={`text-sm font-semibold leading-tight ${
                      isSelected ? 'text-[#1B4332]' : 'text-[#14171A]'
                    }`}
                  >
                    {phase.shortTitle}
                  </p>
                  <p className={`mt-1 text-[11px] leading-tight ${pMeta.textClass}`}>
                    {pMeta.label}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#5A626A] tabular-nums">
                    Rev {revCount}/{phase.revisionLimit}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Phase Detail & Revision Log */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Phase Summary & Deliverables */}
        <div className="lg:col-span-5 rounded-xl border border-[#E3E6E9] bg-white p-6 space-y-6">
          <div>
            <p className="text-xs text-[#5A626A] font-mono tabular-nums">
              Tahap 0{selectedPhase.order} · {statusMeta.label}
            </p>
            <h3 className="mt-1 text-xl font-bold text-[#14171A]">{selectedPhase.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5A626A]">
              {selectedPhase.description}
            </p>
          </div>

          <div className="pt-5 border-t border-[#E3E6E9]">
            <p className="text-xs font-medium text-[#5A626A] mb-3">Keluaran Dokumen (Deliverables)</p>
            <ul className="space-y-2">
              {selectedPhase.deliverables.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#14171A]">
                  <ChevronRight className="w-4 h-4 text-[#1B4332] mt-0.5 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-5 border-t border-[#E3E6E9]">
            <p className="text-xs font-medium text-[#5A626A]">Catatan Arsitek</p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#14171A]">
              {selectedPhase.architectNotes}
            </p>
            <p className="mt-2.5 text-xs text-[#5A626A] font-mono tabular-nums">
              Jadwal: {formatDateID(selectedPhase.startDate)} – {formatDateID(selectedPhase.targetDate)}
            </p>
            {selectedPhase.approvedAt && (
              <p className="mt-1 text-xs text-emerald-800">
                Disetujui oleh {selectedPhase.approvedBy} pada {formatDateID(selectedPhase.approvedAt)}
              </p>
            )}
          </div>

          {approvalSuccessText && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
              {approvalSuccessText}
            </div>
          )}

          {/* Primary Decision Actions */}
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            {selectedPhase.status !== 'approved' && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleApproveClick}
                className="flex-1 flex items-center justify-center gap-2 min-h-[44px] rounded-lg bg-[#1B4332] px-4 text-sm font-medium text-white hover:bg-[#143225] transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Approve Tahap</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleOpenRevisionForm}
              className={`flex-1 flex items-center justify-center gap-2 min-h-[44px] rounded-lg border px-4 text-sm font-medium transition-colors whitespace-nowrap ${
                selectedPhase.status === 'approved'
                  ? 'border-[#E3E6E9] bg-white text-[#14171A] hover:bg-[#F6F7F8]'
                  : 'border-[#1B4332]/30 bg-white text-[#1B4332] hover:bg-[#1B4332]/[0.04]'
              }`}
            >
              <MessageSquarePlus className="w-4 h-4 shrink-0" />
              <span>{clientViewMode ? 'Ajukan Revisi' : 'Catat Revisi'}</span>
            </button>
          </div>
        </div>

        {/* Revision Log & Quota Counter */}
        <div className="lg:col-span-7 rounded-xl border border-[#E3E6E9] bg-white p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E3E6E9]">
            <div>
              <h3 className="text-base font-semibold text-[#14171A]">Log Revisi & Kuota</h3>
              <p className="mt-0.5 text-xs text-[#5A626A]">
                Setiap tahap mencakup maksimal {revisionLimit}x revisi dalam kontrak desain.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className={`font-mono text-lg font-semibold tabular-nums ${quotaExceeded ? 'text-red-800' : 'text-[#14171A]'}`}>
                {usedRevisions} / {revisionLimit}
              </p>
              <p className="text-[11px] text-[#5A626A]">
                {quotaExceeded ? 'Kuota terpakai penuh' : `${revisionLimit - usedRevisions} sisa kuota revisi`}
              </p>
            </div>
          </div>

          {/* Simple Quota Progress Bar */}
          <div className="mt-4 h-1.5 w-full rounded-full bg-[#E3E6E9] overflow-hidden">
            <div
              className={`h-full transition-all duration-200 ${quotaExceeded ? 'bg-red-700' : 'bg-[#1B4332]'}`}
              style={{ width: `${Math.min(100, (usedRevisions / revisionLimit) * 100)}%` }}
            />
          </div>

          {/* List of Revisions */}
          {phaseRevisions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#14171A]">Belum ada catatan revisi pada tahap ini</p>
              <p className="mt-1 text-xs text-[#5A626A]">
                Semua perubahan desain akan dicatat beserta nomor urut revisi dan status penyelesaian.
              </p>
              <button
                type="button"
                onClick={handleOpenRevisionForm}
                className="mt-4 inline-flex items-center gap-1.5 min-h-[40px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Catatan Revisi</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#E3E6E9]">
              {phaseRevisions.map((rev) => (
                <article key={rev.id} className="py-4 first:pt-2 last:pb-0">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-[#5A626A] font-mono tabular-nums">
                        R-{rev.revisionNumber} · {formatDateID(rev.createdAt)} ·{' '}
                        {rev.requestedBy === 'klien' ? 'Permintaan Klien' : 'Catatan Studio'}
                      </p>
                      <h4 className="mt-1 text-sm font-semibold text-[#14171A]">{rev.title}</h4>
                      <p className="mt-1 text-sm text-[#5A626A] leading-relaxed">
                        {rev.description}
                      </p>
                      <p className="mt-2 text-xs text-[#5A626A]">
                        Diajukan oleh {rev.requesterName}
                        {rev.syncStatus === 'pending_sync' ? ' · Tersimpan offline' : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 pt-1">
                      {!clientViewMode ? (
                        <button
                          type="button"
                          onClick={() => onToggleRevisionResolved(rev)}
                          className={`min-h-[34px] rounded-lg border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                            rev.resolved
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-[#E3E6E9] bg-white text-[#14171A] hover:bg-[#F6F7F8]'
                          }`}
                        >
                          {rev.resolved ? 'Selesai' : 'Tandai Selesai'}
                        </button>
                      ) : (
                        <span
                          className={`text-xs font-medium ${
                            rev.resolved ? 'text-emerald-800' : 'text-amber-800'
                          }`}
                        >
                          {rev.resolved ? 'Selesai' : 'Diproses Studio'}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Modal Ajukan / Catat Revisi */}
      {showRevisionModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-[#E3E6E9] bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-[#14171A]">
                  {clientViewMode ? 'Ajukan Permintaan Revisi' : 'Catat Revisi Baru'}
                </h3>
                <p className="mt-0.5 text-xs text-[#5A626A]">
                  Tahap {selectedPhase.title} · Revisi ke-{usedRevisions + 1} dari kuota {revisionLimit}x
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowRevisionModal(false)}
                aria-label="Tutup form"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A626A] hover:bg-[#F6F7F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {quotaExceeded && (
              <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                Kuota revisi standar ({revisionLimit}x) untuk tahap ini telah terpenuhi. Revisi tambahan dapat dicatat dan dikenakan penyesuaian biaya sesuai SPK.
              </div>
            )}

            <form onSubmit={handleSubmitRevision} className="mt-4 space-y-4">
              <div>
                <label htmlFor="rev-requester" className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Nama Pengaju
                </label>
                <input
                  id="rev-requester"
                  type="text"
                  required
                  value={revRequester}
                  onChange={(e) => setRevRequester(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm text-[#14171A] focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/15"
                />
              </div>

              <div>
                <label htmlFor="rev-title" className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Ringkasan Poin Revisi
                </label>
                <input
                  id="rev-title"
                  type="text"
                  required
                  placeholder="Contoh: Geser posisi jendela tangga ke sisi utara"
                  value={revTitle}
                  onChange={(e) => setRevTitle(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm text-[#14171A] placeholder:text-[#8A929A] focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/15"
                />
              </div>

              <div>
                <label htmlFor="rev-desc" className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Detail Catatan & Acuan Ruang
                </label>
                <textarea
                  id="rev-desc"
                  rows={3}
                  required
                  placeholder="Jelaskan perubahan ukuran, material, atau referensi gambar..."
                  value={revDescription}
                  onChange={(e) => setRevDescription(e.target.value)}
                  className="w-full rounded-lg border border-[#E3E6E9] bg-white px-3 py-2.5 text-sm text-[#14171A] placeholder:text-[#8A929A] focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/15"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRevisionModal(false)}
                  className="min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[42px] rounded-lg bg-[#1B4332] px-5 text-sm font-medium text-white hover:bg-[#143225] disabled:opacity-60"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Revisi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
