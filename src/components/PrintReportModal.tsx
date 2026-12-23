import React from 'react';
import { Printer, X } from 'lucide-react';
import type {
  DefectItem,
  PaymentMilestone,
  Project,
  RABItem,
  SiteVisit,
  StudioProfile,
} from '../types';
import {
  formatFullDateID,
  formatRupiah,
  getDefectStatusMeta,
  getPaymentStatusMeta,
} from '../utils/formatters';

export type PrintDocumentType =
  | { kind: 'invoice'; milestone: PaymentMilestone }
  | { kind: 'rab' }
  | { kind: 'site_visit'; visit: SiteVisit; defects: DefectItem[] };

interface PrintReportModalProps {
  doc: PrintDocumentType | null;
  project: Project;
  studio: StudioProfile;
  rabItems: RABItem[];
  onClose: () => void;
}

export const PrintReportModal: React.FC<PrintReportModalProps> = ({
  doc,
  project,
  studio,
  rabItems,
  onClose,
}) => {
  if (!doc) return null;

  const handlePrint = () => {
    window.print();
  };

  const rabGrouped = rabItems.reduce<Record<string, RABItem[]>>((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});
  const rabGrandTotal = rabItems.reduce((sum, item) => sum + item.volume * item.unitPrice, 0);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-[2px] p-0 sm:p-6">
      <div className="mx-auto max-w-[820px]">
        {/* Toolbar (hidden on print) */}
        <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-4 bg-[#14171A] text-white px-5 py-3 sm:rounded-t-xl">
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">
              {doc.kind === 'invoice' && `Pratinjau Invoice · ${doc.milestone.invoiceNumber}`}
              {doc.kind === 'rab' && `Pratinjau Ringkasan RAB · ${project.code}`}
              {doc.kind === 'site_visit' && `Pratinjau Laporan Site Visit #${doc.visit.visitNumber}`}
            </p>
            <p className="text-[11px] text-white/70">Siap cetak A4 atau simpan sebagai PDF</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 min-h-[38px] rounded-lg bg-[#1B4332] px-4 text-xs font-medium text-white hover:bg-[#235640] transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau cetak"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable A4 Sheet */}
        <div className="print-only-sheet bg-white text-[#14171A] p-6 sm:p-10 sm:rounded-b-xl border-x border-b border-[#E3E6E9]">
          {/* KOP STUDIO (Letterhead) */}
          <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b-2 border-[#1B4332]">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-md bg-[#1B4332] shrink-0">
                <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="none" aria-hidden="true">
                  <path d="M4 19h16v2H4v-2z" fill="currentColor" />
                  <path
                    d="M6 4h7.5a4.5 4.5 0 0 1 0 9H9v4H6V4zm3 3v3h4.5a1.5 1.5 0 0 0 0-3H9z"
                    fill="currentColor"
                  />
                </svg>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-[#14171A]">
                  {studio.name}
                </h2>
                <p className="text-xs text-[#5A626A]">{studio.tagline}</p>
                <p className="mt-1 text-[11px] text-[#5A626A]">
                  {studio.address}, {studio.city}
                </p>
              </div>
            </div>
            <div className="text-left sm:text-right text-[11px] text-[#5A626A] font-mono tabular-nums space-y-0.5">
              <p>{studio.phone}</p>
              <p>{studio.email}</p>
              <p>NPWP: {studio.npwp}</p>
            </div>
          </header>

          {/* INVOICE DOCUMENT */}
          {doc.kind === 'invoice' && (() => {
            const m = doc.milestone;
            const nominal = Math.round((project.designFeeTotal * m.percentage) / 100);
            const statusMeta = getPaymentStatusMeta(m.status);
            return (
              <div className="mt-8 space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#5A626A]">Tagihan Jasa Konsultan Arsitektur</p>
                    <h1 className="mt-1 font-display text-2xl font-bold text-[#14171A]">
                      INVOICE
                    </h1>
                    <p className="mt-1 font-mono text-sm text-[#5A626A] tabular-nums">
                      No. {m.invoiceNumber}
                    </p>
                  </div>
                  <div className="text-left sm:text-right text-xs space-y-1">
                    <p>
                      <span className="text-[#5A626A]">Status: </span>
                      <span className={`font-semibold ${statusMeta.textClass}`}>{statusMeta.label}</span>
                    </p>
                    <p className="font-mono tabular-nums">
                      <span className="text-[#5A626A] font-sans">Jatuh Tempo: </span>
                      {formatFullDateID(m.dueDate)}
                    </p>
                    {m.paidDate && (
                      <p className="font-mono tabular-nums text-emerald-800">
                        <span className="font-sans">Dibayar: </span>
                        {formatFullDateID(m.paidDate)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-5 border-y border-[#E3E6E9] text-sm">
                  <div>
                    <p className="text-xs text-[#5A626A]">Ditagihkan Kepada</p>
                    <p className="mt-1 font-semibold text-[#14171A]">{project.clientName}</p>
                    <p className="mt-0.5 text-xs text-[#5A626A]">{project.location}</p>
                    <p className="mt-0.5 text-xs text-[#5A626A] font-mono">{project.clientPhone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#5A626A]">Rincian Proyek</p>
                    <p className="mt-1 font-semibold text-[#14171A]">{project.name}</p>
                    <p className="mt-0.5 text-xs text-[#5A626A] font-mono tabular-nums">
                      Kode: {project.code} · LB {project.buildingAreaM2} m²
                    </p>
                    <p className="mt-0.5 text-xs text-[#5A626A] font-mono tabular-nums">
                      Total Nilai Jasa Desain: {formatRupiah(project.designFeeTotal)}
                    </p>
                  </div>
                </div>

                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[#14171A] text-left text-xs font-semibold text-[#14171A]">
                      <th className="py-2.5 pr-4">Uraian Pembayaran</th>
                      <th className="py-2.5 px-4 text-right whitespace-nowrap">Persentase</th>
                      <th className="py-2.5 pl-4 text-right whitespace-nowrap">Nominal (IDR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-[#E3E6E9]">
                      <td className="py-4 pr-4">
                        <p className="font-semibold text-[#14171A]">{m.label}</p>
                        <p className="mt-0.5 text-xs text-[#5A626A]">
                          Pemicu: {m.phaseTrigger}
                        </p>
                        {m.notes && (
                          <p className="mt-1 text-xs text-[#5A626A] italic">Catatan: {m.notes}</p>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right font-mono tabular-nums align-top">
                        {m.percentage}%
                      </td>
                      <td className="py-4 pl-4 text-right font-mono font-semibold tabular-nums align-top whitespace-nowrap">
                        {formatRupiah(nominal)}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={2} className="pt-4 text-right text-sm font-semibold text-[#14171A] pr-4">
                        Total Tagihan
                      </td>
                      <td className="pt-4 pl-4 text-right font-mono text-lg font-bold tabular-nums text-[#1B4332] whitespace-nowrap">
                        {formatRupiah(nominal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>

                <div className="print-break-inside-avoid grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[#E3E6E9]">
                  <div className="rounded-lg border border-[#E3E6E9] p-4 text-xs space-y-1">
                    <p className="font-semibold text-[#14171A]">Instruksi Transfer Bank</p>
                    <p className="text-[#5A626A]">{studio.bankName}</p>
                    <p className="font-mono text-sm font-semibold text-[#14171A] tabular-nums">
                      {studio.bankAccount}
                    </p>
                    <p className="text-[#5A626A]">a.n. {studio.bankHolder}</p>
                    <p className="pt-1 text-[11px] text-[#5A626A]">
                      Mohon cantumkan nomor invoice <span className="font-mono">{m.invoiceNumber}</span> pada berita transfer.
                    </p>
                  </div>
                  <div className="flex flex-col justify-between items-start sm:items-end text-xs pt-2">
                    <p className="text-[#5A626A]">Hormat kami,</p>
                    <div className="mt-12 text-left sm:text-right">
                      <p className="font-semibold text-[#14171A] underline underline-offset-4">
                        {studio.principalArchitect}
                      </p>
                      <p className="mt-1 text-[11px] text-[#5A626A] font-mono">{studio.skaNumber}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* RAB SUMMARY DOCUMENT */}
          {doc.kind === 'rab' && (
            <div className="mt-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <h1 className="font-display text-xl font-bold text-[#14171A]">
                    RENCANA ANGGARAN BIAYA (RAB)
                  </h1>
                  <p className="text-xs text-[#5A626A]">
                    {project.name} · {project.location}
                  </p>
                </div>
                <div className="text-left sm:text-right text-xs font-mono tabular-nums text-[#5A626A]">
                  <p>Kode: {project.code}</p>
                  <p>Luas Bangunan: {project.buildingAreaM2} m²</p>
                  <p>Biaya / m²: {formatRupiah(rabGrandTotal / Math.max(1, project.buildingAreaM2))}</p>
                </div>
              </div>

              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="border-y border-[#14171A] bg-[#F6F7F8] text-left">
                    <th className="py-2 px-2">Uraian Pekerjaan</th>
                    <th className="py-2 px-2 text-right w-14">Vol</th>
                    <th className="py-2 px-2 text-center w-14">Sat</th>
                    <th className="py-2 px-2 text-right w-28">Harga Satuan</th>
                    <th className="py-2 px-2 text-right w-32">Subtotal (IDR)</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(rabGrouped).map(([category, items]) => {
                    const catTotal = items.reduce((s, i) => s + i.volume * i.unitPrice, 0);
                    return (
                      <React.Fragment key={category}>
                        <tr className="bg-[#F6F7F8]/60 border-b border-[#E3E6E9]">
                          <td colSpan={4} className="py-1.5 px-2 font-semibold text-[#1B4332]">
                            {category}
                          </td>
                          <td className="py-1.5 px-2 text-right font-mono font-semibold tabular-nums text-[#1B4332]">
                            {formatRupiah(catTotal)}
                          </td>
                        </tr>
                        {items.map((item) => (
                          <tr key={item.id} className="border-b border-[#E3E6E9] print-break-inside-avoid">
                            <td className="py-1.5 px-2">
                              <span className="font-medium text-[#14171A]">{item.description}</span>
                              {item.specNote && (
                                <span className="block text-[10px] text-[#5A626A]">{item.specNote}</span>
                              )}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono tabular-nums">
                              {item.volume}
                            </td>
                            <td className="py-1.5 px-2 text-center text-[#5A626A]">{item.unit}</td>
                            <td className="py-1.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatRupiah(item.unitPrice)}
                            </td>
                            <td className="py-1.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                              {formatRupiah(item.volume * item.unitPrice)}
                            </td>
                          </tr>
                        ))}
                      </React.Fragment>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[#14171A]">
                    <td colSpan={4} className="py-3 px-2 text-right text-xs font-bold uppercase tracking-wide text-[#14171A]">
                      Total Estimasi Konstruksi
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-sm font-bold tabular-nums text-[#1B4332] whitespace-nowrap">
                      {formatRupiah(rabGrandTotal)}
                    </td>
                  </tr>
                </tfoot>
              </table>

              <p className="text-[10px] text-[#5A626A] leading-relaxed">
                * Harga satuan bersifat estimasi pra-pelaksanaan (belum termasuk PPN bila kontraktor PKP dan pekerjaan interior loose furniture). Nilai akhir mengacu pada hasil klarifikasi BoQ & SPK kontraktor terpilih.
              </p>
            </div>
          )}

          {/* SITE VISIT REPORT DOCUMENT */}
          {doc.kind === 'site_visit' && (
            <div className="mt-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-[#5A626A]">Berita Acara Inspeksi Lapangan</p>
                  <h1 className="font-display text-xl font-bold text-[#14171A]">
                    Laporan Site Visit #{doc.visit.visitNumber}
                  </h1>
                  <p className="text-xs text-[#5A626A]">
                    {project.name} · {project.location}
                  </p>
                </div>
                <div className="text-left sm:text-right text-xs font-mono tabular-nums text-[#5A626A]">
                  <p>{formatFullDateID(doc.visit.visitDate)}</p>
                  <p>Cuaca: {doc.visit.weather}</p>
                  <p>Progres Fisik: {doc.visit.constructionProgressPct}%</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-[#E3E6E9] text-xs">
                <div>
                  <p className="text-[#5A626A]">Inspektor / Arsitek</p>
                  <p className="mt-0.5 font-semibold text-[#14171A]">{doc.visit.inspectorName}</p>
                </div>
                <div>
                  <p className="text-[#5A626A]">Perwakilan Kontraktor / Mandor</p>
                  <p className="mt-0.5 font-semibold text-[#14171A]">
                    {project.contractorName} ({doc.visit.contractorPresent})
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-[#5A626A]">Ringkasan Kunjungan</p>
                  <p className="mt-0.5 text-[#14171A] leading-relaxed">{doc.visit.summary}</p>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-sm font-bold text-[#14171A]">
                  Daftar Temuan Lapangan / Punch List ({doc.defects.length} Item)
                </h2>
                {doc.defects.map((defect) => {
                  const statusMeta = getDefectStatusMeta(defect.status);
                  return (
                    <div
                      key={defect.id}
                      className="print-break-inside-avoid grid grid-cols-1 sm:grid-cols-12 gap-4 rounded-lg border border-[#E3E6E9] p-3.5"
                    >
                      {defect.photoDataUrl && (
                        <div className="sm:col-span-4 aspect-[4/3] overflow-hidden rounded-md bg-[#F6F7F8]">
                          <img
                            src={defect.photoDataUrl}
                            alt={defect.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <div className={`${defect.photoDataUrl ? 'sm:col-span-8' : 'sm:col-span-12'} flex flex-col justify-between gap-2`}>
                        <div>
                          <p className="text-[11px] font-mono tabular-nums text-[#5A626A]">
                            {defect.code} · {defect.discipline} · Status:{' '}
                            <span className={`font-semibold ${statusMeta.textClass}`}>
                              {statusMeta.label}
                            </span>
                          </p>
                          <h3 className="mt-1 text-sm font-semibold text-[#14171A]">
                            {defect.title}
                          </h3>
                          <p className="text-xs text-[#5A626A]">Lokasi: {defect.locationArea}</p>
                          <p className="mt-2 text-xs text-[#14171A] leading-relaxed">
                            <strong>Instruksi Kontraktor:</strong> {defect.contractorNote}
                          </p>
                        </div>
                        <p className="text-[11px] font-mono tabular-nums text-[#5A626A]">
                          Tenggat Perbaikan: {formatFullDateID(defect.dueDate)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="print-break-inside-avoid grid grid-cols-2 gap-8 pt-8 border-t border-[#E3E6E9] text-xs">
                <div>
                  <p className="text-[#5A626A]">Mengetahui, Arsitek Pengawas</p>
                  <p className="mt-14 font-semibold text-[#14171A] underline underline-offset-4">
                    {doc.visit.inspectorName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[#5A626A]">Diterima, Kontraktor / Mandor</p>
                  <p className="mt-14 font-semibold text-[#14171A] underline underline-offset-4">
                    {doc.visit.contractorPresent}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
