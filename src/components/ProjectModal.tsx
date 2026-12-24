import React, { useEffect, useState } from 'react';
import { Check, Copy, Trash2, X } from 'lucide-react';
import { generateAccessPin, generateProjectCode } from '../data/projectTemplates';
import type { Project } from '../types';
import { formatNumberID, parseNumberID } from '../utils/formatters';

export interface ProjectFormValues {
  name: string;
  clientName: string;
  location: string;
  buildingAreaM2: number;
  designFeeTotal: number;
  revisionLimit: number;
  loadStandardTemplate: boolean;
  code: string;
  accessPin: string;
}

interface ProjectModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialProject?: Project | null;
  existingCodes: string[];
  onClose: () => void;
  onSubmit: (values: ProjectFormValues) => Promise<void>;
  onRequestDelete?: (project: Project) => void;
}

export const ProjectModal: React.FC<ProjectModalProps> = ({
  isOpen,
  mode,
  initialProject,
  existingCodes,
  onClose,
  onSubmit,
  onRequestDelete,
}) => {
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [buildingArea, setBuildingArea] = useState('180');
  const [designFee, setDesignFee] = useState('90000000');
  const [revisionLimit, setRevisionLimit] = useState('3');
  const [loadStandardTemplate, setLoadStandardTemplate] = useState(true);
  const [code, setCode] = useState('');
  const [accessPin, setAccessPin] = useState('');
  const [copiedPin, setCopiedPin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setCopiedPin(false);
    if (mode === 'edit' && initialProject) {
      setName(initialProject.name);
      setClientName(initialProject.clientName);
      setLocation(initialProject.location);
      setBuildingArea(String(initialProject.buildingAreaM2));
      setDesignFee(String(initialProject.designFeeTotal));
      setRevisionLimit('3');
      setLoadStandardTemplate(false);
      setCode(initialProject.code);
      setAccessPin(initialProject.accessPin ?? generateAccessPin());
    } else {
      setName('');
      setClientName('');
      setLocation('');
      setBuildingArea('180');
      setDesignFee('90000000');
      setRevisionLimit('3');
      setLoadStandardTemplate(true);
      setCode(generateProjectCode(existingCodes));
      setAccessPin(generateAccessPin());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode, initialProject?.id]);

  if (!isOpen) return null;

  const handleCopyCredentials = async () => {
    const text = `Portal Klien Plinto\nProyek: ${name || initialProject?.name || ''}\nKode Proyek: ${code}\nPIN Akses: ${accessPin}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore clipboard restriction in sandboxed iframe
    }
    setCopiedPin(true);
    setTimeout(() => setCopiedPin(false), 2200);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !clientName.trim()) return;
    setIsSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        clientName: clientName.trim(),
        location: location.trim() || 'Jakarta Selatan',
        buildingAreaM2: Math.max(1, Number(buildingArea) || 100),
        designFeeTotal: Math.max(0, parseNumberID(designFee)),
        revisionLimit: Math.max(1, Math.min(10, Number(revisionLimit) || 3)),
        loadStandardTemplate,
        code,
        accessPin,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 overflow-y-auto">
      <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-[#E3E6E9] bg-white p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-[#14171A]">
              {mode === 'create' ? 'Buat Proyek Baru' : 'Edit Info Proyek'}
            </h3>
            <p className="mt-0.5 text-xs text-[#5A626A]">
              {mode === 'create'
                ? 'Kode proyek dan PIN 6 digit untuk Portal Klien dibuat otomatis.'
                : 'Perbarui informasi dasar atau salin Kode & PIN akses untuk klien.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form proyek"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A626A] hover:bg-[#F6F7F8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auto-Generated Client Access Code & PIN Box */}
        <div className="mt-4 rounded-lg border border-[#E3E6E9] bg-[#F6F7F8] p-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-[#5A626A]">Akses Portal Klien</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-[#14171A]">
              {code} · PIN {accessPin}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCredentials}
            className="inline-flex items-center gap-1.5 min-h-[34px] rounded-md border border-[#E3E6E9] bg-white px-2.5 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8] whitespace-nowrap shrink-0"
          >
            {copiedPin ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                <span>Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin PIN</span>
              </>
            )}
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="proj-name" className="block text-xs font-medium text-[#14171A] mb-1.5">
              Nama Proyek
            </label>
            <input
              id="proj-name"
              type="text"
              required
              placeholder="Contoh: Rumah Tinggal Kel. Pratama"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="proj-client" className="block text-xs font-medium text-[#14171A] mb-1.5">
                Nama Klien
              </label>
              <input
                id="proj-client"
                type="text"
                required
                placeholder="Bpk. / Ibu ..."
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/15"
              />
            </div>

            <div>
              <label htmlFor="proj-loc" className="block text-xs font-medium text-[#14171A] mb-1.5">
                Lokasi / Kota
              </label>
              <input
                id="proj-loc"
                type="text"
                required
                placeholder="Contoh: Bintaro, Tangerang Selatan"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm focus:border-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="proj-area" className="block text-xs font-medium text-[#14171A] mb-1.5">
                Luas Bangunan (m²)
              </label>
              <input
                id="proj-area"
                type="number"
                min="1"
                required
                value={buildingArea}
                onChange={(e) => setBuildingArea(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm font-mono tabular-nums focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="proj-rev" className="block text-xs font-medium text-[#14171A] mb-1.5">
                Kuota Revisi
              </label>
              <input
                id="proj-rev"
                type="number"
                min="1"
                max="10"
                required
                value={revisionLimit}
                onChange={(e) => setRevisionLimit(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm font-mono tabular-nums focus:border-[#1B4332] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="proj-fee" className="block text-xs font-medium text-[#14171A] mb-1.5">
                Jasa Desain (IDR)
              </label>
              <input
                id="proj-fee"
                type="text"
                inputMode="numeric"
                value={formatNumberID(parseNumberID(designFee))}
                onChange={(e) => setDesignFee(String(parseNumberID(e.target.value)))}
                className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-2.5 text-xs sm:text-sm font-mono tabular-nums text-right focus:border-[#1B4332] focus:outline-none"
              />
            </div>
          </div>

          {mode === 'create' && (
            <label className="flex items-start gap-2.5 rounded-lg border border-[#E3E6E9] p-3.5 cursor-pointer hover:bg-[#F6F7F8] transition-colors">
              <input
                type="checkbox"
                checked={loadStandardTemplate}
                onChange={(e) => setLoadStandardTemplate(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[#1B4332] shrink-0"
              />
              <span className="text-xs text-[#14171A] leading-relaxed">
                <strong>Muat template standar RAB &amp; Termin (20% / 30% / 30% / 20%)</strong>
                <span className="block text-[#5A626A] mt-0.5">
                  Otomatis mengisi 6 kategori RAB dasar dan 4 termin pembayaran agar siap disesuaikan.
                </span>
              </span>
            </label>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            <div>
              {mode === 'edit' && initialProject && onRequestDelete && (
                <button
                  type="button"
                  onClick={() => onRequestDelete(initialProject)}
                  className="inline-flex items-center gap-1.5 min-h-[42px] rounded-lg px-2 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus Proyek</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-[42px] rounded-lg bg-[#1B4332] px-5 text-sm font-medium text-white hover:bg-[#143225] disabled:opacity-60 whitespace-nowrap"
              >
                {isSubmitting
                  ? 'Menyimpan...'
                  : mode === 'create'
                  ? 'Buat Proyek'
                  : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ConfirmDeleteProjectModalProps {
  project: Project | null;
  onCancel: () => void;
  onConfirm: (project: Project) => Promise<void>;
}

export const ConfirmDeleteProjectModal: React.FC<ConfirmDeleteProjectModalProps> = ({
  project,
  onCancel,
  onConfirm,
}) => {
  const [deleting, setDeleting] = useState(false);

  if (!project) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm(project);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md rounded-xl border border-[#E3E6E9] bg-white p-6">
        <h3 className="text-lg font-semibold text-[#14171A]">Hapus proyek ini?</h3>
        <p className="mt-2 text-sm text-[#5A626A] leading-relaxed">
          Proyek <strong className="text-[#14171A]">{project.name}</strong> ({project.code}) beserta seluruh tahapan, revisi, item RAB, termin, dan catatan site visit terkait akan dihapus permanen.
        </p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleConfirm}
            className="min-h-[42px] rounded-lg bg-red-700 px-5 text-sm font-medium text-white hover:bg-red-800 disabled:opacity-60"
          >
            {deleting ? 'Menghapus...' : 'Ya, Hapus Proyek'}
          </button>
        </div>
      </div>
    </div>
  );
};
