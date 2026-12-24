import React, { useMemo, useState } from 'react';
import { FileDown, Pencil, Plus, Printer, Trash2, X } from 'lucide-react';
import type {
  PaymentMilestone,
  PaymentStatus,
  Project,
  RABCategory,
  RABItem,
} from '../types';
import {
  formatCompactRupiah,
  formatDateID,
  formatNumberID,
  formatRupiah,
  getPaymentStatusMeta,
  parseNumberID,
} from '../utils/formatters';

const RAB_CATEGORIES: RABCategory[] = [
  'Pekerjaan Persiapan',
  'Pekerjaan Struktur',
  'Pekerjaan Arsitektur & Dinding',
  'Lantai & Plafon',
  'Kusen, Pintu & Jendela',
  'MEP & Sanitasi',
  'Lansekap & Eksterior',
];

const UNITS = ['ls', 'm²', 'm³', 'm¹', 'unit', 'titik', 'set', 'kg'];

interface RabBillingViewProps {
  project: Project;
  rabItems: RABItem[];
  milestones: PaymentMilestone[];
  clientViewMode: boolean;
  onAddRabItem: (item: Omit<RABItem, 'id' | 'projectId' | 'updatedAt'>) => Promise<void>;
  onUpdateRabItem: (id: string, patch: Partial<RABItem>) => Promise<void>;
  onDeleteRabItem: (id: string) => Promise<void>;
  onUpdateMilestoneStatus: (milestone: PaymentMilestone, status: PaymentStatus) => Promise<void>;
  onLoadRabTemplate?: () => Promise<void>;
  onLoadTerminTemplate?: () => Promise<void>;
  onPrintRab: () => void;
  onPrintInvoice: (milestone: PaymentMilestone) => void;
}

export const RabBillingView: React.FC<RabBillingViewProps> = ({
  project,
  rabItems,
  milestones,
  clientViewMode,
  onAddRabItem,
  onUpdateRabItem,
  onDeleteRabItem,
  onUpdateMilestoneStatus,
  onLoadRabTemplate,
  onLoadTerminTemplate,
  onPrintRab,
  onPrintInvoice,
}) => {
  const [activeTab, setActiveTab] = useState<'rab' | 'termin'>('rab');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<RABItem | null>(null);

  const [formCategory, setFormCategory] = useState<RABCategory>('Pekerjaan Arsitektur & Dinding');
  const [formDesc, setFormDesc] = useState('');
  const [formSpec, setFormSpec] = useState('');
  const [formVolume, setFormVolume] = useState('1');
  const [formUnit, setFormUnit] = useState('m²');
  const [formUnitPrice, setFormUnitPrice] = useState('500000');

  const grandTotal = useMemo(
    () => rabItems.reduce((sum, item) => sum + item.volume * item.unitPrice, 0),
    [rabItems]
  );

  const paidTotal = useMemo(
    () =>
      milestones
        .filter((m) => m.status === 'lunas')
        .reduce((sum, m) => sum + (project.designFeeTotal * m.percentage) / 100, 0),
    [milestones, project.designFeeTotal]
  );

  const paidPercentage = useMemo(
    () => milestones.filter((m) => m.status === 'lunas').reduce((sum, m) => sum + m.percentage, 0),
    [milestones]
  );

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'all') return rabItems;
    return rabItems.filter((item) => item.category === categoryFilter);
  }, [rabItems, categoryFilter]);

  const groupedItems = useMemo(() => {
    const map: Record<string, RABItem[]> = {};
    for (const item of filteredItems) {
      if (!map[item.category]) map[item.category] = [];
      map[item.category].push(item);
    }
    return map;
  }, [filteredItems]);

  const openAddModal = () => {
    setEditingItem(null);
    setFormCategory('Pekerjaan Arsitektur & Dinding');
    setFormDesc('');
    setFormSpec('');
    setFormVolume('1');
    setFormUnit('m²');
    setFormUnitPrice('500000');
    setShowItemModal(true);
  };

  const openEditModal = (item: RABItem) => {
    setEditingItem(item);
    setFormCategory(item.category);
    setFormDesc(item.description);
    setFormSpec(item.specNote ?? '');
    setFormVolume(String(item.volume));
    setFormUnit(item.unit);
    setFormUnitPrice(String(item.unitPrice));
    setShowItemModal(true);
  };

  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const vol = Number(formVolume);
    const price = parseNumberID(formUnitPrice);
    if (!formDesc.trim() || Number.isNaN(vol) || vol <= 0 || Number.isNaN(price) || price < 0) {
      return;
    }

    if (editingItem) {
      await onUpdateRabItem(editingItem.id, {
        category: formCategory,
        description: formDesc.trim(),
        specNote: formSpec.trim() || undefined,
        volume: vol,
        unit: formUnit,
        unitPrice: price,
      });
    } else {
      await onAddRabItem({
        category: formCategory,
        description: formDesc.trim(),
        specNote: formSpec.trim() || undefined,
        volume: vol,
        unit: formUnit,
        unitPrice: price,
      });
    }
    setEditingItem(null);
    setShowItemModal(false);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#5A626A]">Modul 02 · RAB, BoQ & Termin Pembayaran</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#14171A]">
            Anggaran & Penagihan
          </h1>
          <p className="mt-1 text-sm text-[#5A626A]">
            {project.name} · Estimasi biaya konstruksi & jadwal termin jasa desain
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onPrintRab}
            className="flex items-center justify-center gap-2 min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors whitespace-nowrap"
          >
            <FileDown className="w-4 h-4 shrink-0" />
            <span>Ekspor PDF RAB</span>
          </button>
          {!clientViewMode && activeTab === 'rab' && (
            <button
              type="button"
              onClick={openAddModal}
              className="flex items-center justify-center gap-2 min-h-[42px] rounded-lg bg-[#1B4332] px-4 text-sm font-medium text-white hover:bg-[#143225] transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Tambah Item</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Summary Strip (Full width, hairline separated, tabular numerals) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[#E3E6E9] bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E3E6E9]">
        <div className="p-5">
          <p className="text-xs text-[#5A626A]">Total RAB Konstruksi</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-[#14171A]">
            {formatCompactRupiah(grandTotal)}
          </p>
          <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#5A626A]">
            {formatRupiah(grandTotal)}
          </p>
        </div>
        <div className="p-5 border-l border-[#E3E6E9] lg:border-l-0">
          <p className="text-xs text-[#5A626A]">Estimasi per m²</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-[#14171A]">
            {formatCompactRupiah(grandTotal / Math.max(1, project.buildingAreaM2))}
          </p>
          <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#5A626A]">
            Luas {project.buildingAreaM2} m²
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#5A626A]">Kontrak Jasa Desain</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-[#14171A]">
            {formatCompactRupiah(project.designFeeTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#5A626A]">
            {milestones.length} termin pembayaran
          </p>
        </div>
        <div className="p-5 border-l border-[#E3E6E9] lg:border-l-0">
          <p className="text-xs text-[#5A626A]">Jasa Desain Terbayar</p>
          <p className="mt-1.5 font-mono text-lg sm:text-xl font-semibold tabular-nums text-emerald-800">
            {paidPercentage}%
          </p>
          <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#5A626A]">
            {formatRupiah(paidTotal)}
          </p>
        </div>
      </section>

      {/* Segmented Section Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-lg bg-[#E9ECEF] p-1 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('rab')}
            className={`min-h-[36px] rounded-md px-4 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'rab'
                ? 'bg-white text-[#14171A] shadow-xs'
                : 'text-[#5A626A] hover:text-[#14171A]'
            }`}
          >
            Tabel RAB & BoQ ({rabItems.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('termin')}
            className={`min-h-[36px] rounded-md px-4 text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'termin'
                ? 'bg-white text-[#14171A] shadow-xs'
                : 'text-[#5A626A] hover:text-[#14171A]'
            }`}
          >
            Termin & Invoice ({milestones.length})
          </button>
        </div>

        {activeTab === 'rab' && (
          <select
            aria-label="Filter kategori pekerjaan"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="min-h-[40px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-xs font-medium text-[#14171A] focus:border-[#1B4332] focus:outline-none"
          >
            <option value="all">Semua Kategori Pekerjaan</option>
            {RAB_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* TAB 1: RAB TABLE */}
      {activeTab === 'rab' && (
        <section className="rounded-xl border border-[#E3E6E9] bg-white overflow-hidden">
          {filteredItems.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#14171A]">
                {rabItems.length === 0
                  ? 'Belum ada item pekerjaan pada RAB proyek ini'
                  : 'Tidak ada item pada kategori yang dipilih'}
              </p>
              <p className="mt-1 text-xs text-[#5A626A] max-w-md mx-auto">
                Tambahkan item pekerjaan secara manual atau muat struktur kategori RAB standar agar bisa langsung diedit.
              </p>
              {!clientViewMode && (
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={openAddModal}
                    className="inline-flex items-center gap-1.5 min-h-[40px] rounded-lg bg-[#1B4332] px-4 text-xs font-medium text-white hover:bg-[#143225] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Item Pertama</span>
                  </button>
                  {rabItems.length === 0 && onLoadRabTemplate && (
                    <button
                      type="button"
                      onClick={onLoadRabTemplate}
                      className="inline-flex items-center gap-1.5 min-h-[40px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors"
                    >
                      <span>Muat Template RAB</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E3E6E9] bg-[#F6F7F8] text-xs font-medium text-[#5A626A]">
                  <th className="py-3 px-4">Uraian Pekerjaan</th>
                  <th className="py-3 px-3 text-right w-24">Volume</th>
                  <th className="py-3 px-3 text-center w-20">Satuan</th>
                  <th className="py-3 px-3 text-right w-40">Harga Satuan (IDR)</th>
                  <th className="py-3 px-4 text-right w-44">Subtotal (IDR)</th>
                  {!clientViewMode && <th className="py-3 px-3 text-center w-20">Aksi</th>}
                </tr>
              </thead>
              <tbody>
                {Object.entries(groupedItems).map(([category, items]) => {
                  const categorySubtotal = items.reduce((s, i) => s + i.volume * i.unitPrice, 0);
                  return (
                    <React.Fragment key={category}>
                      <tr className="border-b border-[#E3E6E9] bg-[#F6F7F8]/60">
                        <td
                          colSpan={clientViewMode ? 4 : 4}
                          className="py-2.5 px-4 text-xs font-semibold text-[#1B4332]"
                        >
                          {category}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums text-[#1B4332] whitespace-nowrap">
                          {formatRupiah(categorySubtotal)}
                        </td>
                        {!clientViewMode && <td />}
                      </tr>
                      {items.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-[#E3E6E9] last:border-b-0 hover:bg-[#F6F7F8]/50 transition-colors"
                        >
                          <td className="py-3 px-4 align-top">
                            <p className="text-sm font-medium text-[#14171A] leading-snug">
                              {item.description}
                            </p>
                            {item.specNote && (
                              <p className="mt-0.5 text-xs text-[#5A626A]">{item.specNote}</p>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-right align-top">
                            {clientViewMode ? (
                              <span className="font-mono text-sm tabular-nums text-[#14171A]">
                                {item.volume}
                              </span>
                            ) : (
                              <input
                                type="number"
                                min="0.1"
                                step="any"
                                aria-label={`Volume ${item.description}`}
                                value={item.volume}
                                onChange={(e) => {
                                  const next = parseFloat(e.target.value);
                                  if (!Number.isNaN(next) && next >= 0) {
                                    onUpdateRabItem(item.id, { volume: next });
                                  }
                                }}
                                className="w-20 rounded-md border border-transparent hover:border-[#E3E6E9] focus:border-[#1B4332] bg-transparent focus:bg-white px-2 py-1 text-right font-mono text-sm tabular-nums text-[#14171A] focus:outline-none"
                              />
                            )}
                          </td>
                          <td className="py-3 px-3 text-center text-xs text-[#5A626A] align-top">
                            {item.unit}
                          </td>
                          <td className="py-2.5 px-3 text-right align-top">
                            {clientViewMode ? (
                              <span className="font-mono text-sm tabular-nums text-[#14171A] whitespace-nowrap">
                                {formatNumberID(item.unitPrice)}
                              </span>
                            ) : (
                              <input
                                type="text"
                                inputMode="numeric"
                                aria-label={`Harga satuan ${item.description}`}
                                value={formatNumberID(item.unitPrice)}
                                onChange={(e) => {
                                  const next = parseNumberID(e.target.value);
                                  onUpdateRabItem(item.id, { unitPrice: next });
                                }}
                                className="w-32 rounded-md border border-transparent hover:border-[#E3E6E9] focus:border-[#1B4332] bg-transparent focus:bg-white px-2 py-1 text-right font-mono text-sm tabular-nums text-[#14171A] focus:outline-none"
                              />
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-mono text-sm font-medium tabular-nums text-[#14171A] align-top whitespace-nowrap">
                            {formatRupiah(item.volume * item.unitPrice)}
                          </td>
                          {!clientViewMode && (
                            <td className="py-2.5 px-2 text-center align-top">
                              <div className="inline-flex items-center justify-center gap-0.5">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  aria-label={`Edit ${item.description}`}
                                  title="Edit item"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#5A626A] hover:bg-[#1B4332]/10 hover:text-[#1B4332] transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteRabItem(item.id)}
                                  aria-label={`Hapus ${item.description}`}
                                  title="Hapus item"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#8A929A] hover:bg-red-50 hover:text-red-700 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </React.Fragment>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[#14171A] bg-[#F6F7F8]">
                  <td
                    colSpan={4}
                    className="py-4 px-4 text-right text-sm font-semibold text-[#14171A]"
                  >
                    Total Keseluruhan RAB
                  </td>
                  <td className="py-4 px-4 text-right font-mono text-base font-bold tabular-nums text-[#1B4332] whitespace-nowrap">
                    {formatRupiah(
                      filteredItems.reduce((sum, item) => sum + item.volume * item.unitPrice, 0)
                    )}
                  </td>
                  {!clientViewMode && <td />}
                </tr>
              </tfoot>
            </table>
          </div>
          {!clientViewMode && (
            <div className="px-4 py-3 border-t border-[#E3E6E9] text-xs text-[#5A626A]">
              Tip: Klik ikon pensil untuk edit lengkap atau ubah langsung angka Volume dan Harga Satuan di tabel.
            </div>
          )}
          </>
          )}
        </section>
      )}

      {/* TAB 2: TERMIN PEMBAYARAN / MILESTONE BILLING */}
      {activeTab === 'termin' && (
        <section className="space-y-4">
          <div className="rounded-xl border border-[#E3E6E9] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#5A626A]">Dasar Perhitungan Termin (Kontrak Jasa Desain)</p>
              <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-[#14171A]">
                {formatRupiah(project.designFeeTotal)}
              </p>
            </div>
            <div className="w-full sm:w-64">
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#5A626A]">Realisasi Pembayaran</span>
                <span className="font-mono font-semibold tabular-nums text-[#14171A]">
                  {paidPercentage}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#E3E6E9] overflow-hidden">
                <div
                  className="h-full bg-[#1B4332] transition-all duration-200"
                  style={{ width: `${Math.min(100, paidPercentage)}%` }}
                />
              </div>
            </div>
          </div>

          {milestones.length === 0 ? (
            <div className="rounded-xl border border-[#E3E6E9] bg-white px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#14171A]">
                Belum ada jadwal termin pembayaran
              </p>
              <p className="mt-1 text-xs text-[#5A626A] max-w-md mx-auto">
                Muat template standar termin 20% / 30% / 30% / 20% berdasarkan nilai jasa desain proyek ini.
              </p>
              {!clientViewMode && onLoadTerminTemplate && (
                <button
                  type="button"
                  onClick={onLoadTerminTemplate}
                  className="mt-5 inline-flex items-center gap-1.5 min-h-[40px] rounded-lg bg-[#1B4332] px-4 text-xs font-medium text-white hover:bg-[#143225] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Muat Template Termin (20/30/30/20%)</span>
                </button>
              )}
            </div>
          ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {milestones.map((m) => {
              const nominal = Math.round((project.designFeeTotal * m.percentage) / 100);
              const meta = getPaymentStatusMeta(m.status);
              return (
                <article
                  key={m.id}
                  className="rounded-xl border border-[#E3E6E9] bg-white p-5 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-mono text-xs text-[#5A626A] tabular-nums">
                        {m.invoiceNumber} · {m.percentage}%
                      </p>
                      <span className={`text-xs font-semibold ${meta.textClass} shrink-0`}>
                        {meta.label}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[#14171A]">{m.label}</h3>
                    <p className="mt-1 text-xs text-[#5A626A]">{m.phaseTrigger}</p>

                    <p className="mt-4 font-mono text-2xl font-bold tabular-nums text-[#14171A]">
                      {formatRupiah(nominal)}
                    </p>
                    <p className="mt-1 text-xs text-[#5A626A] font-mono tabular-nums">
                      Jatuh tempo: {formatDateID(m.dueDate)}
                      {m.paidDate ? ` · Lunas ${formatDateID(m.paidDate)}` : ''}
                    </p>
                    {m.notes && (
                      <p className="mt-2.5 text-xs text-[#5A626A] leading-relaxed">{m.notes}</p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#E3E6E9] flex flex-wrap items-center justify-between gap-2.5">
                    {!clientViewMode ? (
                      <select
                        aria-label={`Ubah status ${m.label}`}
                        value={m.status}
                        onChange={(e) =>
                          onUpdateMilestoneStatus(m, e.target.value as PaymentStatus)
                        }
                        className="min-h-[38px] rounded-lg border border-[#E3E6E9] bg-[#F6F7F8] px-3 text-xs font-medium text-[#14171A] focus:border-[#1B4332] focus:outline-none"
                      >
                        <option value="menunggu">Status: Menunggu</option>
                        <option value="jatuh_tempo">Status: Jatuh Tempo</option>
                        <option value="lunas">Status: Lunas</option>
                      </select>
                    ) : (
                      <span className="text-xs text-[#5A626A]">Invoice resmi studio</span>
                    )}

                    <button
                      type="button"
                      onClick={() => onPrintInvoice(m)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] rounded-lg border border-[#E3E6E9] bg-white px-3.5 text-xs font-medium text-[#14171A] hover:bg-[#F6F7F8] transition-colors whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5 shrink-0" />
                      <span>Cetak Invoice PDF</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          )}
        </section>
      )}

      {/* Modal Tambah / Edit Item RAB */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="w-full sm:max-w-lg rounded-t-2xl sm:rounded-xl border border-[#E3E6E9] bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-[#14171A]">
                  {editingItem ? 'Edit Item Pekerjaan RAB' : 'Tambah Item Pekerjaan RAB'}
                </h3>
                <p className="mt-0.5 text-xs text-[#5A626A]">
                  {editingItem
                    ? 'Perbarui rincian item, lalu simpan perubahan.'
                    : 'Subtotal dihitung otomatis dan tersimpan di perangkat.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowItemModal(false);
                  setEditingItem(null);
                }}
                aria-label="Tutup form"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5A626A] hover:bg-[#F6F7F8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitItem} className="mt-4 space-y-4">
              <div>
                <label htmlFor="rab-cat" className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Kategori Pekerjaan
                </label>
                <select
                  id="rab-cat"
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as RABCategory)}
                  className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm text-[#14171A] focus:border-[#1B4332] focus:outline-none"
                >
                  {RAB_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="rab-desc" className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Uraian Pekerjaan
                </label>
                <input
                  id="rab-desc"
                  type="text"
                  required
                  placeholder="Contoh: Pemasangan kanopi kaca tempered carport"
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm text-[#14171A] focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="rab-spec" className="block text-xs font-medium text-[#14171A] mb-1.5">
                  Spesifikasi Material (Opsional)
                </label>
                <input
                  id="rab-spec"
                  type="text"
                  placeholder="Contoh: Rangka hollow 50x100 + kaca laminated 10 mm"
                  value={formSpec}
                  onChange={(e) => setFormSpec(e.target.value)}
                  className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm text-[#14171A] focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="rab-vol" className="block text-xs font-medium text-[#14171A] mb-1.5">
                    Volume
                  </label>
                  <input
                    id="rab-vol"
                    type="number"
                    min="0.1"
                    step="any"
                    required
                    value={formVolume}
                    onChange={(e) => setFormVolume(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm font-mono tabular-nums focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="rab-unit" className="block text-xs font-medium text-[#14171A] mb-1.5">
                    Satuan
                  </label>
                  <select
                    id="rab-unit"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm focus:border-[#1B4332] focus:outline-none"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="rab-price" className="block text-xs font-medium text-[#14171A] mb-1.5">
                    Harga (IDR)
                  </label>
                  <input
                    id="rab-price"
                    type="text"
                    inputMode="numeric"
                    required
                    value={formatNumberID(parseNumberID(formUnitPrice))}
                    onChange={(e) => setFormUnitPrice(String(parseNumberID(e.target.value)))}
                    className="w-full min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-3 text-sm font-mono tabular-nums text-right focus:border-[#1B4332] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-[#F6F7F8] px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-[#5A626A]">Subtotal Otomatis</span>
                <span className="font-mono text-sm font-semibold tabular-nums text-[#1B4332]">
                  {formatRupiah((Number(formVolume) || 0) * parseNumberID(formUnitPrice))}
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowItemModal(false);
                    setEditingItem(null);
                  }}
                  className="min-h-[42px] rounded-lg border border-[#E3E6E9] bg-white px-4 text-sm font-medium text-[#14171A] hover:bg-[#F6F7F8]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[42px] rounded-lg bg-[#1B4332] px-5 text-sm font-medium text-white hover:bg-[#143225]"
                >
                  {editingItem ? 'Simpan Perubahan' : 'Tambahkan Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
