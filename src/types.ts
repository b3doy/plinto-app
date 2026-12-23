export type PhaseKey =
  | 'concept'
  | 'schematic'
  | 'dd'
  | 'ded'
  | 'tender'
  | 'pengawasan';

export type PhaseStatus = 'pending' | 'in_progress' | 'waiting_approval' | 'approved' | 'revision_requested';

export type SyncStatus = 'synced' | 'pending_sync';

export type RABCategory =
  | 'Pekerjaan Persiapan'
  | 'Pekerjaan Struktur'
  | 'Pekerjaan Arsitektur & Dinding'
  | 'Lantai & Plafon'
  | 'Kusen, Pintu & Jendela'
  | 'MEP & Sanitasi'
  | 'Lansekap & Eksterior';

export type PaymentStatus = 'lunas' | 'menunggu' | 'jatuh_tempo';

export type DefectStatus = 'open' | 'in_progress' | 'done';

export type DefectPriority = 'rendah' | 'sedang' | 'tinggi';

export interface StudioProfile {
  name: string;
  tagline: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  npwp: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  principalArchitect: string;
  skaNumber: string;
}

export interface Project {
  id: string;
  studioId?: string;
  code: string;
  accessPin?: string;
  name: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  location: string;
  landAreaM2: number;
  buildingAreaM2: number;
  floors: number;
  designFeeTotal: number;
  constructionBudgetEstimate: number;
  startDate: string;
  targetCompletionDate: string;
  heroImage: string;
  contractorName: string;
  mandorName: string;
  activePhaseKey: PhaseKey;
  shareToken: string;
  architectSummary: string;
  updatedAt: string;
}

export interface ProjectPhase {
  id: string;
  projectId: string;
  key: PhaseKey;
  order: number;
  title: string;
  shortTitle: string;
  description: string;
  deliverables: string[];
  status: PhaseStatus;
  revisionLimit: number;
  startDate: string;
  targetDate: string;
  approvedAt?: string;
  approvedBy?: string;
  architectNotes: string;
}

export interface RevisionEntry {
  id: string;
  projectId: string;
  phaseKey: PhaseKey;
  revisionNumber: number;
  title: string;
  description: string;
  requestedBy: 'klien' | 'studio';
  requesterName: string;
  createdAt: string;
  resolved: boolean;
  resolvedAt?: string;
  syncStatus: SyncStatus;
}

export interface RABItem {
  id: string;
  projectId: string;
  category: RABCategory;
  description: string;
  specNote?: string;
  volume: number;
  unit: string;
  unitPrice: number;
  updatedAt: string;
}

export interface PaymentMilestone {
  id: string;
  projectId: string;
  invoiceNumber: string;
  label: string;
  percentage: number;
  phaseTrigger: string;
  dueDate: string;
  paidDate?: string;
  status: PaymentStatus;
  notes?: string;
}

export interface SiteVisit {
  id: string;
  projectId: string;
  visitNumber: number;
  visitDate: string;
  weather: 'Cerah' | 'Berawan' | 'Hujan Ringan' | 'Hujan Deras';
  inspectorName: string;
  contractorPresent: string;
  summary: string;
  constructionProgressPct: number;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface DefectItem {
  id: string;
  projectId: string;
  visitId: string;
  code: string;
  title: string;
  locationArea: string;
  discipline: 'Struktur' | 'Arsitektur' | 'MEP' | 'Finishing' | 'Eksterior';
  priority: DefectPriority;
  status: DefectStatus;
  contractorNote: string;
  dueDate: string;
  reportedDate: string;
  photoDataUrl?: string;
  originalSizeKB?: number;
  compressedSizeKB?: number;
  syncStatus: SyncStatus;
  updatedAt: string;
}
