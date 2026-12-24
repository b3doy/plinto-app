import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  PaymentMilestone,
  PhaseKey,
  Project,
  ProjectPhase,
  RABItem,
  SiteVisit,
  StudioProfile,
} from '../types';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export function buildPortalKey(projectCode: string, accessPin: string): string {
  const cleanCode = projectCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  const cleanPin = accessPin.trim().replace(/[^A-Za-z0-9]/g, '');
  return `${cleanCode}-${cleanPin}`;
}

export interface ClientPortalPayload {
  studioId: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  studioName: string;
  studioCity?: string;
  clientName?: string;
  location?: string;
  landAreaM2?: number;
  buildingAreaM2?: number;
  floors?: number;
  heroImage?: string;
  architectSummary?: string;
  activePhaseKey: PhaseKey;
  completedPhasesCount?: number;
  constructionProgressPct?: number;
  phases?: Array<{
    key: PhaseKey;
    order: number;
    title: string;
    shortTitle: string;
    status: string;
    revisionLimit: number;
  }>;
}

export async function syncStudioProfileToCloud(studio: StudioProfile): Promise<void> {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified) return;
  const studioId = auth.currentUser.uid;
  const path = `studios/${studioId}`;
  try {
    const ref = doc(db, 'studios', studioId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: studioId,
        name: studio.name.slice(0, 120),
        tagline: studio.tagline.slice(0, 160),
        address: studio.address.slice(0, 240),
        city: studio.city.slice(0, 100),
        phone: studio.phone.slice(0, 40),
        email: (auth.currentUser.email || studio.email).slice(0, 120),
        npwp: studio.npwp.slice(0, 40),
        bankName: studio.bankName.slice(0, 60),
        bankAccount: studio.bankAccount.slice(0, 60),
        bankHolder: studio.bankHolder.slice(0, 120),
        principalArchitect: studio.principalArchitect.slice(0, 120),
        skaNumber: studio.skaNumber.slice(0, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: studio.name.slice(0, 120),
        tagline: studio.tagline.slice(0, 160),
        address: studio.address.slice(0, 240),
        city: studio.city.slice(0, 100),
        phone: studio.phone.slice(0, 40),
        email: (auth.currentUser.email || studio.email).slice(0, 120),
        npwp: studio.npwp.slice(0, 40),
        bankName: studio.bankName.slice(0, 60),
        bankAccount: studio.bankAccount.slice(0, 60),
        bankHolder: studio.bankHolder.slice(0, 120),
        principalArchitect: studio.principalArchitect.slice(0, 120),
        skaNumber: studio.skaNumber.slice(0, 80),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncProjectToCloud(project: Project): Promise<void> {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified) return;
  const studioId = auth.currentUser.uid;
  const docId = `${studioId}_${project.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `projects/${docId}`;
  try {
    const ref = doc(db, 'projects', docId);
    const snap = await getDoc(ref);
    const accessPin = (project.accessPin || '482910').slice(0, 12);
    if (!snap.exists()) {
      await setDoc(ref, {
        studioId,
        code: project.code.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40),
        accessPin,
        name: project.name.slice(0, 140),
        clientName: project.clientName.slice(0, 120),
        clientPhone: project.clientPhone.slice(0, 40),
        clientEmail: project.clientEmail.slice(0, 120),
        location: project.location.slice(0, 180),
        landAreaM2: project.landAreaM2,
        buildingAreaM2: project.buildingAreaM2,
        floors: Math.max(1, project.floors),
        designFeeTotal: project.designFeeTotal,
        constructionBudgetEstimate: project.constructionBudgetEstimate,
        startDate: project.startDate.slice(0, 32),
        targetCompletionDate: project.targetCompletionDate.slice(0, 32),
        heroImage: project.heroImage.slice(0, 300),
        contractorName: project.contractorName.slice(0, 120),
        mandorName: project.mandorName.slice(0, 120),
        activePhaseKey: project.activePhaseKey,
        shareToken: project.shareToken.slice(0, 100),
        architectSummary: project.architectSummary.slice(0, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        accessPin,
        name: project.name.slice(0, 140),
        clientName: project.clientName.slice(0, 120),
        clientPhone: project.clientPhone.slice(0, 40),
        clientEmail: project.clientEmail.slice(0, 120),
        location: project.location.slice(0, 180),
        landAreaM2: project.landAreaM2,
        buildingAreaM2: project.buildingAreaM2,
        floors: Math.max(1, project.floors),
        designFeeTotal: project.designFeeTotal,
        constructionBudgetEstimate: project.constructionBudgetEstimate,
        startDate: project.startDate.slice(0, 32),
        targetCompletionDate: project.targetCompletionDate.slice(0, 32),
        heroImage: project.heroImage.slice(0, 300),
        contractorName: project.contractorName.slice(0, 120),
        mandorName: project.mandorName.slice(0, 120),
        activePhaseKey: project.activePhaseKey,
        shareToken: project.shareToken.slice(0, 100),
        architectSummary: project.architectSummary.slice(0, 1000),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncRabItemToCloud(item: RABItem, localProjectId: string): Promise<void> {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified) return;
  const studioId = auth.currentUser.uid;
  const cloudProjectId = `${studioId}_${localProjectId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const docId = `${studioId}_${item.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `rab_items/${docId}`;
  try {
    const ref = doc(db, 'rab_items', docId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        studioId,
        projectId: cloudProjectId,
        category: item.category.slice(0, 80),
        description: item.description.slice(0, 240),
        ...(item.specNote ? { specNote: item.specNote.slice(0, 240) } : {}),
        volume: Math.max(0, item.volume),
        unit: item.unit.slice(0, 24),
        unitPrice: Math.max(0, item.unitPrice),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        category: item.category.slice(0, 80),
        description: item.description.slice(0, 240),
        ...(item.specNote !== undefined ? { specNote: item.specNote.slice(0, 240) } : {}),
        volume: Math.max(0, item.volume),
        unit: item.unit.slice(0, 24),
        unitPrice: Math.max(0, item.unitPrice),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteRabItemFromCloud(itemId: string): Promise<void> {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified) return;
  const studioId = auth.currentUser.uid;
  const docId = `${studioId}_${itemId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `rab_items/${docId}`;
  try {
    await deleteDoc(doc(db, 'rab_items', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncTerminToCloud(
  milestone: PaymentMilestone,
  localProjectId: string
): Promise<void> {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified) return;
  const studioId = auth.currentUser.uid;
  const cloudProjectId = `${studioId}_${localProjectId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const docId = `${studioId}_${milestone.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `termins/${docId}`;
  try {
    const ref = doc(db, 'termins', docId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        studioId,
        projectId: cloudProjectId,
        invoiceNumber: milestone.invoiceNumber.slice(0, 60),
        label: milestone.label.slice(0, 120),
        percentage: Math.min(100, Math.max(0, milestone.percentage)),
        phaseTrigger: milestone.phaseTrigger.slice(0, 160),
        dueDate: milestone.dueDate.slice(0, 32),
        ...(milestone.paidDate ? { paidDate: milestone.paidDate.slice(0, 32) } : {}),
        status: milestone.status,
        ...(milestone.notes ? { notes: milestone.notes.slice(0, 400) } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        label: milestone.label.slice(0, 120),
        percentage: Math.min(100, Math.max(0, milestone.percentage)),
        phaseTrigger: milestone.phaseTrigger.slice(0, 160),
        dueDate: milestone.dueDate.slice(0, 32),
        paidDate: (milestone.paidDate ?? '').slice(0, 32),
        status: milestone.status,
        notes: (milestone.notes ?? '').slice(0, 400),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncSiteVisitToCloud(
  visit: SiteVisit,
  localProjectId: string,
  defectCount: number
): Promise<void> {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified) return;
  const studioId = auth.currentUser.uid;
  const cloudProjectId = `${studioId}_${localProjectId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const docId = `${studioId}_${visit.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `site_visits/${docId}`;
  try {
    const ref = doc(db, 'site_visits', docId);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        studioId,
        projectId: cloudProjectId,
        visitNumber: Math.max(1, visit.visitNumber),
        visitDate: visit.visitDate.slice(0, 32),
        weather: visit.weather,
        inspectorName: visit.inspectorName.slice(0, 120),
        contractorPresent: visit.contractorPresent.slice(0, 120),
        summary: visit.summary.slice(0, 1500),
        constructionProgressPct: Math.min(100, Math.max(0, visit.constructionProgressPct)),
        defectCount: Math.max(0, defectCount),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        visitDate: visit.visitDate.slice(0, 32),
        weather: visit.weather,
        inspectorName: visit.inspectorName.slice(0, 120),
        contractorPresent: visit.contractorPresent.slice(0, 120),
        summary: visit.summary.slice(0, 1500),
        constructionProgressPct: Math.min(100, Math.max(0, visit.constructionProgressPct)),
        defectCount: Math.max(0, defectCount),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishClientPortalSnapshot(
  project: Project,
  studio: StudioProfile,
  phases: ProjectPhase[],
  constructionProgressPct: number
): Promise<string | null> {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified) return null;
  const studioId = auth.currentUser.uid;
  const cloudProjectId = `${studioId}_${project.id}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const accessPin = project.accessPin || '482910';
  const portalKey = buildPortalKey(project.code, accessPin);
  const path = `client_portals/${portalKey}`;
  try {
    const ref = doc(db, 'client_portals', portalKey);
    const snap = await getDoc(ref);
    const payload = {
      projectName: project.name.slice(0, 140),
      studioName: studio.name.slice(0, 120),
      studioCity: studio.city.slice(0, 100),
      clientName: project.clientName.slice(0, 120),
      location: project.location.slice(0, 180),
      landAreaM2: project.landAreaM2,
      buildingAreaM2: project.buildingAreaM2,
      floors: Math.max(1, project.floors),
      heroImage: project.heroImage.slice(0, 300),
      architectSummary: project.architectSummary.slice(0, 1000),
      activePhaseKey: project.activePhaseKey,
      completedPhasesCount: phases.filter((p) => p.status === 'approved').length,
      constructionProgressPct: Math.min(100, Math.max(0, constructionProgressPct)),
      phases: phases.slice(0, 6).map((p) => ({
        key: p.key,
        order: p.order,
        title: p.title,
        shortTitle: p.shortTitle,
        status: p.status,
        revisionLimit: p.revisionLimit,
      })),
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, {
        studioId,
        projectId: cloudProjectId,
        projectCode: project.code.toUpperCase().slice(0, 40),
        ...payload,
      });
    } else {
      await updateDoc(ref, payload);
    }
    return portalKey;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchClientPortalByCodeAndPin(
  projectCode: string,
  accessPin: string
): Promise<ClientPortalPayload | null> {
  if (!db) return null;
  const portalKey = buildPortalKey(projectCode, accessPin);
  const path = `client_portals/${portalKey}`;
  try {
    const snap = await getDoc(doc(db, 'client_portals', portalKey));
    if (!snap.exists()) return null;
    return snap.data() as ClientPortalPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitClientPortalAction(payload: {
  portalKey: string;
  phaseKey: PhaseKey;
  actionType: 'approve' | 'revision';
  requesterName: string;
  title?: string;
  description?: string;
}): Promise<void> {
  if (!db) return;
  const path = `client_portals/${payload.portalKey}/client_actions`;
  try {
    await addDoc(collection(db, 'client_portals', payload.portalKey, 'client_actions'), {
      portalKey: payload.portalKey,
      phaseKey: payload.phaseKey,
      actionType: payload.actionType,
      requesterName: payload.requesterName.slice(0, 120),
      ...(payload.title ? { title: payload.title.slice(0, 160) } : {}),
      ...(payload.description ? { description: payload.description.slice(0, 800) } : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadStudioProjectCount(): Promise<number> {
  if (!db || !auth?.currentUser) return 0;
  const path = 'projects';
  try {
    const q = query(
      collection(db, path),
      where('studioId', '==', auth.currentUser.uid),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteProjectFromCloud(
  localProjectId: string,
  portalKey?: string
): Promise<void> {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified) return;
  const studioId = auth.currentUser.uid;
  const docId = `${studioId}_${localProjectId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `projects/${docId}`;
  try {
    await deleteDoc(doc(db, 'projects', docId));
    if (portalKey) {
      await deleteDoc(doc(db, 'client_portals', portalKey));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteTerminFromCloud(terminId: string): Promise<void> {
  if (!db || !auth?.currentUser || !auth.currentUser.emailVerified) return;
  const studioId = auth.currentUser.uid;
  const docId = `${studioId}_${terminId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const path = `termins/${docId}`;
  try {
    await deleteDoc(doc(db, 'termins', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchStudioProjectsFromCloud(): Promise<Project[]> {
  if (!db || !auth?.currentUser) return [];
  const studioId = auth.currentUser.uid;
  const path = 'projects';
  try {
    const q = query(
      collection(db, path),
      where('studioId', '==', studioId),
      limit(50)
    );
    const snap = await getDocs(q);
    const list: Project[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      list.push({
        id: docSnap.id.startsWith(`${studioId}_`)
          ? docSnap.id.slice(studioId.length + 1)
          : docSnap.id,
        studioId,
        code: String(data.code ?? 'PLT-2026-001'),
        accessPin: String(data.accessPin ?? '482910'),
        name: String(data.name ?? 'Proyek Tanpa Nama'),
        clientName: String(data.clientName ?? ''),
        clientPhone: String(data.clientPhone ?? ''),
        clientEmail: String(data.clientEmail ?? ''),
        location: String(data.location ?? ''),
        landAreaM2: Number(data.landAreaM2 ?? 0),
        buildingAreaM2: Number(data.buildingAreaM2 ?? 0),
        floors: Number(data.floors ?? 1),
        designFeeTotal: Number(data.designFeeTotal ?? 0),
        constructionBudgetEstimate: Number(data.constructionBudgetEstimate ?? 0),
        startDate: String(data.startDate ?? ''),
        targetCompletionDate: String(data.targetCompletionDate ?? ''),
        heroImage: String(data.heroImage ?? '/src/assets/images/hero_rumah_menteng_1798000407406.jpg'),
        contractorName: String(data.contractorName ?? ''),
        mandorName: String(data.mandorName ?? ''),
        activePhaseKey: (data.activePhaseKey as PhaseKey) ?? 'concept',
        shareToken: String(data.shareToken ?? docSnap.id),
        architectSummary: String(data.architectSummary ?? ''),
        updatedAt: new Date().toISOString(),
      });
    });
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
