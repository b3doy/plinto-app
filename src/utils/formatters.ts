import type { DefectStatus, PaymentStatus, PhaseStatus } from '../types';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatNumberID(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(Math.round(value || 0));
}

export function parseNumberID(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = parseInt(digits, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatCompactRupiah(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 2 })} M`;
  }
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} Jt`;
  }
  return formatRupiah(amount);
}

export function formatDateID(isoDate?: string): string {
  if (!isoDate) return '-';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function formatFullDateID(isoDate?: string): string {
  if (!isoDate) return '-';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function getPhaseStatusMeta(status: PhaseStatus): {
  label: string;
  textClass: string;
  dotClass: string;
} {
  switch (status) {
    case 'approved':
      return { label: 'Disetujui', textClass: 'text-emerald-800', dotClass: 'bg-emerald-700' };
    case 'waiting_approval':
      return { label: 'Menunggu Persetujuan', textClass: 'text-amber-800', dotClass: 'bg-amber-600' };
    case 'revision_requested':
      return { label: 'Perlu Revisi', textClass: 'text-red-800', dotClass: 'bg-red-700' };
    case 'in_progress':
      return { label: 'Sedang Berjalan', textClass: 'text-[#1B4332]', dotClass: 'bg-[#1B4332]' };
    default:
      return { label: 'Belum Dimulai', textClass: 'text-[#5A626A]', dotClass: 'bg-slate-300' };
  }
}

export function getPaymentStatusMeta(status: PaymentStatus): {
  label: string;
  textClass: string;
} {
  switch (status) {
    case 'lunas':
      return { label: 'Lunas', textClass: 'text-emerald-800' };
    case 'jatuh_tempo':
      return { label: 'Jatuh Tempo', textClass: 'text-red-800' };
    default:
      return { label: 'Menunggu', textClass: 'text-amber-800' };
  }
}

export function getDefectStatusMeta(status: DefectStatus): {
  label: string;
  textClass: string;
  bgClass: string;
} {
  switch (status) {
    case 'done':
      return { label: 'Done', textClass: 'text-emerald-800', bgClass: 'bg-emerald-50 border-emerald-200' };
    case 'in_progress':
      return { label: 'In Progress', textClass: 'text-amber-800', bgClass: 'bg-amber-50 border-amber-200' };
    default:
      return { label: 'Open', textClass: 'text-red-800', bgClass: 'bg-red-50 border-red-200' };
  }
}
