import type {
  DefectItem,
  PaymentMilestone,
  Project,
  ProjectPhase,
  RABItem,
  SiteVisit,
} from '../types';
import {
  INITIAL_DEFECTS,
  INITIAL_MILESTONES,
  INITIAL_PHASES,
  INITIAL_PROJECT,
  INITIAL_RAB_ITEMS,
  INITIAL_REVISIONS,
  INITIAL_SITE_VISITS,
} from './dummyData';

export function generateProjectCode(existingCodes: string[]): string {
  const year = new Date().getFullYear();
  const used = new Set(existingCodes.map((c) => c.toUpperCase()));
  for (let i = 0; i < 40; i++) {
    const seq = String(Math.floor(100 + Math.random() * 900));
    const candidate = `PLT-${year}-${seq}`;
    if (!used.has(candidate)) return candidate;
  }
  return `PLT-${year}-${String(Date.now()).slice(-3)}`;
}

export function generateAccessPin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function createStandardPhases(
  projectId: string,
  revisionLimit = 3
): ProjectPhase[] {
  const today = new Date().toISOString().split('T')[0];
  const plusDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  return [
    {
      id: `${projectId}-phase-concept`,
      projectId,
      key: 'concept',
      order: 1,
      title: 'Concept Design',
      shortTitle: 'Concept',
      description: 'Analisis tapak, program ruang, diagram zonasi matahari-angin, dan studi massa awal.',
      deliverables: ['Analisis Tapak & Iklim', 'Program Ruang', 'Moodboard Material', 'Studi Massa 3D'],
      status: 'in_progress',
      revisionLimit,
      startDate: today,
      targetDate: plusDays(21),
      architectNotes: 'Tahap awal penyusunan konsep ruang dan kebutuhan klien.',
    },
    {
      id: `${projectId}-phase-schematic`,
      projectId,
      key: 'schematic',
      order: 2,
      title: 'Schematic Design',
      shortTitle: 'Schematic',
      description: 'Pengembangan denah arsitektural, tampak, potongan prinsip, dan visualisasi eksterior.',
      deliverables: ['Denah Arsitektural', 'Tampak 4 Sisi', 'Potongan Prinsip', 'Render Perspektif'],
      status: 'pending',
      revisionLimit,
      startDate: plusDays(22),
      targetDate: plusDays(50),
      architectNotes: 'Akan dimulai setelah tahap Concept Design disetujui klien.',
    },
    {
      id: `${projectId}-phase-dd`,
      projectId,
      key: 'dd',
      order: 3,
      title: 'Design Development (DD)',
      shortTitle: 'DD',
      description: 'Koordinasi sistem struktur, MEP, pemilihan material finishing akhir, dan detail fasad.',
      deliverables: ['Koordinasi Struktur & MEP', 'Skedul Material', 'Detail Fasad', 'Update 3D Final'],
      status: 'pending',
      revisionLimit,
      startDate: plusDays(51),
      targetDate: plusDays(85),
      architectNotes: 'Penguncian material finishing sebelum penyusunan gambar kerja.',
    },
    {
      id: `${projectId}-phase-ded`,
      projectId,
      key: 'ded',
      order: 4,
      title: 'Detail Engineering Design (DED)',
      shortTitle: 'DED',
      description: 'Gambar kerja konstruksi lengkap (arsitektur, struktur, MEP) beserta RKS dan BoQ.',
      deliverables: ['Gambar Kerja Arsitektur', 'Gambar Struktur', 'Gambar MEP', 'RKS & BoQ Tender'],
      status: 'pending',
      revisionLimit,
      startDate: plusDays(86),
      targetDate: plusDays(130),
      architectNotes: 'Dokumen siap tender dan pelaksanaan di lapangan.',
    },
    {
      id: `${projectId}-phase-tender`,
      projectId,
      key: 'tender',
      order: 5,
      title: 'Tender & Pemilihan Kontraktor',
      shortTitle: 'Tender',
      description: 'Evaluasi penawaran BoQ kontraktor, klarifikasi teknis, dan penyusunan SPK.',
      deliverables: ['Perbandingan Penawaran', 'Klarifikasi Teknis', 'Kurva-S Final', 'Draf Kontrak SPK'],
      status: 'pending',
      revisionLimit: Math.max(1, revisionLimit - 1),
      startDate: plusDays(131),
      targetDate: plusDays(150),
      architectNotes: 'Pendampingan pemilihan kontraktor pelaksana.',
    },
    {
      id: `${projectId}-phase-pengawasan`,
      projectId,
      key: 'pengawasan',
      order: 6,
      title: 'Pengawasan Berkala',
      shortTitle: 'Pengawasan',
      description: 'Kunjungan lapangan berkala, pemeriksaan mutu, dan daftar temuan (defect list).',
      deliverables: ['Laporan Kunjungan', 'Verifikasi Mock-up', 'Punch List', 'Serah Terima (BAST)'],
      status: 'pending',
      revisionLimit,
      startDate: plusDays(151),
      targetDate: plusDays(270),
      architectNotes: 'Inspeksi rutin selama masa pelaksanaan konstruksi.',
    },
  ];
}

export function createStandardRabItems(projectId: string): RABItem[] {
  const today = new Date().toISOString().split('T')[0];
  const baseRows: Array<Omit<RABItem, 'id' | 'projectId' | 'updatedAt'>> = [
    {
      category: 'Pekerjaan Persiapan',
      description: 'Pembersihan lahan, bowplank, & pagar proyek sementara',
      specNote: 'Termasuk pengukuran titik batas lahan',
      volume: 1,
      unit: 'ls',
      unitPrice: 15000000,
    },
    {
      category: 'Pekerjaan Struktur',
      description: 'Pekerjaan pondasi & struktur beton bertulang',
      specNote: 'Mutu beton K-250 / K-300 + besi SNI',
      volume: 1,
      unit: 'ls',
      unitPrice: 280000000,
    },
    {
      category: 'Pekerjaan Arsitektur & Dinding',
      description: 'Pasangan dinding bata ringan, plester, acian & cat',
      specNote: 'Mortar instan + cat interior/eksterior',
      volume: 1,
      unit: 'ls',
      unitPrice: 145000000,
    },
    {
      category: 'Lantai & Plafon',
      description: 'Lantai homogeneous tile & plafon gypsum rangka hollow',
      specNote: 'Termasuk waterproofing area basah',
      volume: 1,
      unit: 'ls',
      unitPrice: 110000000,
    },
    {
      category: 'Kusen, Pintu & Jendela',
      description: 'Kusen aluminium, kaca tempered & daun pintu utama',
      specNote: 'Finishing powder coating / kayu solid',
      volume: 1,
      unit: 'ls',
      unitPrice: 85000000,
    },
    {
      category: 'MEP & Sanitasi',
      description: 'Instalasi listrik, plumbing air bersih/kotor & sanitair',
      specNote: 'Kabel NYM SNI, pipa PPR/PVC AW',
      volume: 1,
      unit: 'ls',
      unitPrice: 95000000,
    },
  ];

  return baseRows.map((row, idx) => ({
    ...row,
    id: `${projectId}-rab-${idx + 1}`,
    projectId,
    updatedAt: today,
  }));
}

export function createStandardMilestones(
  projectId: string,
  projectCode: string
): PaymentMilestone[] {
  const year = new Date().getFullYear();
  const suffix = projectCode.split('-').pop() || '001';
  const plusDays = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  return [
    {
      id: `${projectId}-term-1`,
      projectId,
      invoiceNumber: `INV/PLT/${year}/T1-${suffix}`,
      label: 'Termin 1 — Uang Muka (DP)',
      percentage: 20,
      phaseTrigger: 'Penandatanganan SPK & Kick-off Concept',
      dueDate: plusDays(7),
      status: 'menunggu',
      notes: 'Pembayaran awal untuk memulai tahap Concept Design.',
    },
    {
      id: `${projectId}-term-2`,
      projectId,
      invoiceNumber: `INV/PLT/${year}/T2-${suffix}`,
      label: 'Termin 2 — Pra-Rencana (Schematic & DD)',
      percentage: 30,
      phaseTrigger: 'Persetujuan Denah, Tampak & 3D Final',
      dueDate: plusDays(60),
      status: 'menunggu',
      notes: 'Ditagihkan setelah desain skematik dan pengembangan disetujui.',
    },
    {
      id: `${projectId}-term-3`,
      projectId,
      invoiceNumber: `INV/PLT/${year}/T3-${suffix}`,
      label: 'Termin 3 — Gambar Kerja (DED & BoQ)',
      percentage: 30,
      phaseTrigger: 'Penyerahan Dokumen DED & Tender',
      dueDate: plusDays(120),
      status: 'menunggu',
      notes: 'Ditagihkan saat penyerahan dokumen gambar kerja lengkap.',
    },
    {
      id: `${projectId}-term-4`,
      projectId,
      invoiceNumber: `INV/PLT/${year}/T4-${suffix}`,
      label: 'Termin 4 — Pengawasan & Serah Terima',
      percentage: 20,
      phaseTrigger: 'Berita Acara Serah Terima (BAST-1)',
      dueDate: plusDays(240),
      status: 'menunggu',
      notes: 'Pelunasan akhir pada tahap serah terima bangunan.',
    },
  ];
}

export function createInitialSiteVisit(
  projectId: string,
  inspectorName: string,
  contractorName: string
): SiteVisit {
  const today = new Date().toISOString().split('T')[0];
  return {
    id: `${projectId}-visit-1`,
    projectId,
    visitNumber: 1,
    visitDate: today,
    weather: 'Cerah',
    inspectorName,
    contractorPresent: contractorName || 'Tim Kontraktor',
    summary: 'Kunjungan awal lapangan untuk verifikasi batas lahan, elevasi nol, dan kesiapan pekerjaan persiapan.',
    constructionProgressPct: 0,
    syncStatus: 'synced',
    createdAt: new Date().toISOString(),
  };
}

export function createDemoSampleBundle(studioId: string, existingCodes: string[]): {
  project: Project;
  phases: ProjectPhase[];
  revisions: typeof INITIAL_REVISIONS;
  rabItems: RABItem[];
  milestones: PaymentMilestone[];
  siteVisits: SiteVisit[];
  defects: DefectItem[];
} {
  const uid = `${Date.now()}`;
  const projectId = `proj-demo-${uid}`;
  const code = existingCodes.includes(INITIAL_PROJECT.code)
    ? generateProjectCode(existingCodes)
    : INITIAL_PROJECT.code;
  const project: Project = {
    ...INITIAL_PROJECT,
    id: projectId,
    studioId,
    code,
    accessPin: generateAccessPin(),
    shareToken: `wijaya-${uid.slice(-6)}`,
    updatedAt: new Date().toISOString(),
  };

  const phases = INITIAL_PHASES.map((p) => ({
    ...p,
    id: `${projectId}-${p.key}`,
    projectId,
  }));

  const revisions = INITIAL_REVISIONS.map((r, i) => ({
    ...r,
    id: `${projectId}-rev-${i + 1}`,
    projectId,
  }));

  const rabItems = INITIAL_RAB_ITEMS.map((item, i) => ({
    ...item,
    id: `${projectId}-rab-${i + 1}`,
    projectId,
  }));

  const milestones = INITIAL_MILESTONES.map((m, i) => ({
    ...m,
    id: `${projectId}-term-${i + 1}`,
    projectId,
  }));

  const visitId = `${projectId}-visit-8`;
  const siteVisits = INITIAL_SITE_VISITS.map((v) => ({
    ...v,
    id: visitId,
    projectId,
  }));

  const defects = INITIAL_DEFECTS.map((d, i) => ({
    ...d,
    id: `${projectId}-def-${i + 1}`,
    projectId,
    visitId,
  }));

  return { project, phases, revisions, rabItems, milestones, siteVisits, defects };
}
