import React from 'react';
import { FolderPlus, Layers } from 'lucide-react';

interface ProjectEmptyStateProps {
  studioName: string;
  onCreateFirstProject: () => void;
  onLoadSampleProject: () => void;
}

export const ProjectEmptyState: React.FC<ProjectEmptyStateProps> = ({
  studioName,
  onCreateFirstProject,
  onLoadSampleProject,
}) => {
  return (
    <div className="mx-auto max-w-xl py-12 sm:py-20 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-[#E3E6E9] bg-white text-[#1B4332]">
        <Layers className="w-7 h-7" />
      </div>

      <h1 className="mt-6 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#14171A] text-balance">
        Selamat datang di {studioName}
      </h1>
      <p className="mt-3 text-sm text-[#5A626A] leading-relaxed max-w-md mx-auto">
        Anda belum memiliki proyek aktif. Buat proyek pertama untuk mulai mengelola tahapan desain, kuota revisi klien, RAB, termin pembayaran, dan laporan site visit.
      </p>

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
        <button
          type="button"
          onClick={onCreateFirstProject}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg bg-[#1B4332] px-6 text-sm font-medium text-white hover:bg-[#143225] transition-colors whitespace-nowrap"
        >
          <FolderPlus className="w-4 h-4 shrink-0" />
          <span>Buat Proyek Pertama</span>
        </button>

        <button
          type="button"
          onClick={onLoadSampleProject}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] rounded-lg border border-[#E3E6E9] bg-white px-5 text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors whitespace-nowrap"
        >
          <span>Muat Proyek Contoh</span>
        </button>
      </div>
    </div>
  );
};
