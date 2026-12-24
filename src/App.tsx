/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from 'firebase/auth';
import { useLiveQuery } from 'dexie-react-hooks';
import { AuthGateView } from './components/AuthGateView';
import { ClientPortalView } from './components/ClientPortalView';
import { Layout, type AppModule } from './components/Layout';
import { PrintReportModal, type PrintDocumentType } from './components/PrintReportModal';
import { ProjectEmptyState } from './components/ProjectEmptyState';
import {
  ConfirmDeleteProjectModal,
  ProjectModal,
  type ProjectFormValues,
} from './components/ProjectModal';
import { RabBillingView } from './components/RabBillingView';
import { SiteVisitView } from './components/SiteVisitView';
import { INITIAL_PROJECT } from './data/dummyData';
import {
  createDemoSampleBundle,
  createInitialSiteVisit,
  createStandardMilestones,
  createStandardPhases,
  createStandardRabItems,
} from './data/projectTemplates';
import {
  db,
  ensureDatabaseSeeded,
  resetDemoData,
  syncPendingRecords,
} from './db/plintoDb';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { auth, isFirebaseConfigured, testConnection } from './lib/firebase';
import {
  buildPortalKey,
  deleteProjectFromCloud,
  deleteRabItemFromCloud,
  fetchStudioProjectsFromCloud,
  publishClientPortalSnapshot,
  submitClientPortalAction,
  syncProjectToCloud,
  syncRabItemToCloud,
  syncSiteVisitToCloud,
  syncStudioProfileToCloud,
  syncTerminToCloud,
  type ClientPortalPayload,
} from './lib/firestoreSync';
import type {
  DefectItem,
  DefectStatus,
  PaymentMilestone,
  PaymentStatus,
  PhaseKey,
  Project,
  ProjectPhase,
  RABItem,
  RevisionEntry,
  SiteVisit,
} from './types';

function getActiveProjectStorageKey(scope: string): string {
  return `plinto_active_project_${scope}`;
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [activeModule, setActiveModule] = useState<AppModule>('portal');
  const [clientViewMode, setClientViewMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).has('portal');
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [activePortalSnapshot, setActivePortalSnapshot] = useState<ClientPortalPayload | null>(null);
  const [printDoc, setPrintDoc] = useState<PrintDocumentType | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Multi-project state & modals
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [projectModalMode, setProjectModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [deletingProject, setDeletingProject] = useState<Project | null>(null);
  const [syncedCloudUid, setSyncedCloudUid] = useState<string | null>(null);

  const isOnline = useOnlineStatus();
  const activeStudioScope = firebaseUser ? firebaseUser.uid : 'demo-studio';

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  useEffect(() => {
    ensureDatabaseSeeded().then(() => setReady(true));
  }, []);

  // Firebase Auth listener (mount once)
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (!user) {
        setSyncedCloudUid(null);
      }
    });
    return unsub;
  }, []);

  // Firestore startup / reconnect check
  useEffect(() => {
    if (!isFirebaseConfigured || !isOnline) return;
    testConnection();
  }, [isOnline]);

  // Restore last selected project for current studio scope
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = window.localStorage.getItem(getActiveProjectStorageKey(activeStudioScope));
    setActiveProjectId(saved || null);
  }, [activeStudioScope]);

  // Reactive IndexedDB Queries (always available offline)
  const studio = useLiveQuery(() => db.studioProfiles.get('default'), []);
  const allProjects = useLiveQuery(() => db.projects.toArray(), []) ?? [];

  const studioProjects = useMemo(
    () =>
      allProjects
        .filter((p) => (p.studioId ?? 'demo-studio') === activeStudioScope)
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')),
    [allProjects, activeStudioScope]
  );

  const existingProjectCodes = useMemo(
    () => studioProjects.map((p) => p.code),
    [studioProjects]
  );

  const activeProject = useMemo(() => {
    if (studioProjects.length === 0) return null;
    if (activeProjectId) {
      const found = studioProjects.find((p) => p.id === activeProjectId);
      if (found) return found;
    }
    return studioProjects[0];
  }, [studioProjects, activeProjectId]);

  const currentProjectId = activeProject?.id ?? null;

  // Keep localStorage synced when effective active project changes
  const selectProject = useCallback(
    (projectId: string | null) => {
      setActiveProjectId(projectId);
      if (typeof window !== 'undefined') {
        const key = getActiveProjectStorageKey(activeStudioScope);
        if (projectId) {
          window.localStorage.setItem(key, projectId);
        } else {
          window.localStorage.removeItem(key);
        }
      }
    },
    [activeStudioScope]
  );

  // Scoped reactive queries for active project
  const phases =
    useLiveQuery(
      async () => {
        if (!currentProjectId) return [];
        const rows = await db.phases.where('projectId').equals(currentProjectId).toArray();
        return rows.sort((a, b) => a.order - b.order);
      },
      [currentProjectId]
    ) ?? [];

  const revisions =
    useLiveQuery(
      async () => {
        if (!currentProjectId) return [];
        return db.revisions.where('projectId').equals(currentProjectId).toArray();
      },
      [currentProjectId]
    ) ?? [];

  const rabItems =
    useLiveQuery(
      async () => {
        if (!currentProjectId) return [];
        return db.rabItems.where('projectId').equals(currentProjectId).toArray();
      },
      [currentProjectId]
    ) ?? [];

  const milestones =
    useLiveQuery(
      async () => {
        if (!currentProjectId) return [];
        return db.milestones.where('projectId').equals(currentProjectId).toArray();
      },
      [currentProjectId]
    ) ?? [];

  const siteVisits =
    useLiveQuery(
      async () => {
        if (!currentProjectId) return [];
        const rows = await db.siteVisits.where('projectId').equals(currentProjectId).toArray();
        return rows.sort((a, b) => b.visitNumber - a.visitNumber);
      },
      [currentProjectId]
    ) ?? [];

  const defects =
    useLiveQuery(
      async () => {
        if (!currentProjectId) return [];
        return db.defects.where('projectId').equals(currentProjectId).toArray();
      },
      [currentProjectId]
    ) ?? [];

  const activeVisit = siteVisits[0] ?? null;

  // Fetch studio projects from Firestore once per signed-in consultant session
  useEffect(() => {
    if (
      !ready ||
      !firebaseUser ||
      !isOnline ||
      !isFirebaseConfigured ||
      syncedCloudUid === firebaseUser.uid
    ) {
      return;
    }

    let cancelled = false;
    const loadCloudProjects = async () => {
      try {
        const cloudProjects = await fetchStudioProjectsFromCloud();
        if (cancelled) return;
        if (cloudProjects.length > 0) {
          await db.projects.bulkPut(cloudProjects);
          for (const cp of cloudProjects) {
            const phaseCount = await db.phases.where('projectId').equals(cp.id).count();
            if (phaseCount === 0) {
              await db.phases.bulkPut(createStandardPhases(cp.id, 3));
            }
          }
        }
      } catch {
        // Keep Dexie usable offline or if unverified rules block reads
      } finally {
        if (!cancelled) {
          setSyncedCloudUid(firebaseUser.uid);
        }
      }
    };

    loadCloudProjects();
    return () => {
      cancelled = true;
    };
  }, [ready, firebaseUser, isOnline, syncedCloudUid]);

  // Sync studio profile & active project doc to Firestore when verified consultant has an active project
  useEffect(() => {
    if (
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !isOnline ||
      !studio ||
      !activeProject ||
      phases.length === 0
    ) {
      return;
    }
    const syncInitial = async () => {
      try {
        await syncStudioProfileToCloud(studio);
        await syncProjectToCloud(activeProject);
        await publishClientPortalSnapshot(
          activeProject,
          studio,
          phases,
          activeVisit?.constructionProgressPct ?? 0
        );
      } catch {
        // Keep local IndexedDB working silently if network/rules block sync
      }
    };
    syncInitial();
  }, [firebaseUser, isOnline, studio?.id, activeProject?.id]);

  const pendingSyncCount =
    defects.filter((d) => d.syncStatus === 'pending_sync').length +
    revisions.filter((r) => r.syncStatus === 'pending_sync').length +
    siteVisits.filter((v) => v.syncStatus === 'pending_sync').length;

  const handleManualSync = useCallback(async () => {
    const synced = await syncPendingRecords();
    if (firebaseUser?.emailVerified && studio && activeProject) {
      try {
        await syncStudioProfileToCloud(studio);
        await syncProjectToCloud(activeProject);
        for (const item of rabItems) {
          await syncRabItemToCloud(item, activeProject.id);
        }
        for (const m of milestones) {
          await syncTerminToCloud(m, activeProject.id);
        }
        if (activeVisit) {
          await syncSiteVisitToCloud(activeVisit, activeProject.id, defects.length);
        }
        await publishClientPortalSnapshot(
          activeProject,
          studio,
          phases,
          activeVisit?.constructionProgressPct ?? 0
        );
      } catch {
        showToast('Sinkronisasi lokal berhasil; periksa koneksi cloud.');
        return;
      }
    }
    if (synced > 0) {
      showToast(`${synced} catatan offline berhasil disinkronkan.`);
    } else if (firebaseUser?.emailVerified) {
      showToast('Data studio tersinkronisasi dengan Firestore.');
    }
  }, [
    firebaseUser,
    studio,
    activeProject,
    rabItems,
    milestones,
    activeVisit,
    defects.length,
    phases,
    showToast,
  ]);

  // Auto-sync when connectivity returns
  useEffect(() => {
    if (ready && isOnline && pendingSyncCount > 0) {
      handleManualSync();
    }
  }, [ready, isOnline, pendingSyncCount, handleManualSync]);

  // Multi-project CRUD handlers
  const handleOpenCreateProject = () => {
    setEditingProject(null);
    setProjectModalMode('create');
  };

  const handleOpenEditProject = (proj: Project) => {
    setEditingProject(proj);
    setProjectModalMode('edit');
  };

  const handleCreateProject = async (values: ProjectFormValues) => {
    const id = `proj-${Date.now()}`;
    const today = new Date().toISOString().split('T')[0];
    const targetDate = new Date();
    targetDate.setMonth(targetDate.getMonth() + 8);

    const newRabItems = values.loadStandardTemplate ? createStandardRabItems(id) : [];
    const newMilestones = values.loadStandardTemplate
      ? createStandardMilestones(id, values.code)
      : [];
    const constructionEstimate = newRabItems.reduce(
      (sum, item) => sum + item.volume * item.unitPrice,
      0
    );

    const newProject: Project = {
      id,
      studioId: activeStudioScope,
      code: values.code,
      accessPin: values.accessPin,
      name: values.name,
      clientName: values.clientName,
      clientPhone: '',
      clientEmail: '',
      location: values.location,
      landAreaM2: Math.round(values.buildingAreaM2 * 0.8),
      buildingAreaM2: values.buildingAreaM2,
      floors: 2,
      designFeeTotal: values.designFeeTotal,
      constructionBudgetEstimate: constructionEstimate,
      startDate: today,
      targetCompletionDate: targetDate.toISOString().split('T')[0],
      heroImage: '/src/assets/images/hero_rumah_menteng_1798000407406.jpg',
      contractorName: '',
      mandorName: '',
      activePhaseKey: 'concept',
      shareToken: `${values.code.toLowerCase()}-${values.accessPin.slice(-3)}`,
      architectSummary: `Proyek baru di ${values.location} seluas ${values.buildingAreaM2} m² untuk ${values.clientName}.`,
      updatedAt: new Date().toISOString(),
    };

    const newPhases = createStandardPhases(id, values.revisionLimit);

    await db.transaction(
      'rw',
      [db.projects, db.phases, db.rabItems, db.milestones],
      async () => {
        await db.projects.put(newProject);
        await db.phases.bulkPut(newPhases);
        if (newRabItems.length > 0) {
          await db.rabItems.bulkPut(newRabItems);
        }
        if (newMilestones.length > 0) {
          await db.milestones.bulkPut(newMilestones);
        }
      }
    );

    selectProject(id);
    setActiveModule('portal');

    if (firebaseUser?.emailVerified && isOnline && studio) {
      try {
        await syncProjectToCloud(newProject);
        for (const item of newRabItems) {
          await syncRabItemToCloud(item, id);
        }
        for (const m of newMilestones) {
          await syncTerminToCloud(m, id);
        }
        await publishClientPortalSnapshot(newProject, studio, newPhases, 0);
      } catch {
        // Local IndexedDB write succeeded; will sync when possible
      }
    }

    showToast(`Proyek ${newProject.code} dibuat. PIN Klien: ${values.accessPin}`);
  };

  const handleEditProject = async (values: ProjectFormValues) => {
    if (!editingProject) return;
    const updatedProject: Project = {
      ...editingProject,
      name: values.name,
      clientName: values.clientName,
      location: values.location,
      buildingAreaM2: values.buildingAreaM2,
      designFeeTotal: values.designFeeTotal,
      code: values.code,
      accessPin: values.accessPin,
      updatedAt: new Date().toISOString(),
    };

    await db.projects.put(updatedProject);

    if (firebaseUser?.emailVerified && isOnline && studio) {
      try {
        await syncProjectToCloud(updatedProject);
        const projPhases = await db.phases.where('projectId').equals(updatedProject.id).toArray();
        const projVisits = await db.siteVisits.where('projectId').equals(updatedProject.id).toArray();
        const latestPct =
          projVisits.sort((a, b) => b.visitNumber - a.visitNumber)[0]?.constructionProgressPct ?? 0;
        await publishClientPortalSnapshot(
          updatedProject,
          studio,
          projPhases.length > 0 ? projPhases : createStandardPhases(updatedProject.id, values.revisionLimit),
          latestPct
        );
      } catch {
        // Local Dexie update succeeded
      }
    }

    showToast(`Info proyek ${updatedProject.name} diperbarui.`);
  };

  const handleConfirmDeleteProject = async (proj: Project) => {
    await db.transaction(
      'rw',
      [
        db.projects,
        db.phases,
        db.revisions,
        db.rabItems,
        db.milestones,
        db.siteVisits,
        db.defects,
      ],
      async () => {
        await db.projects.delete(proj.id);
        await db.phases.where('projectId').equals(proj.id).delete();
        await db.revisions.where('projectId').equals(proj.id).delete();
        await db.rabItems.where('projectId').equals(proj.id).delete();
        await db.milestones.where('projectId').equals(proj.id).delete();
        await db.siteVisits.where('projectId').equals(proj.id).delete();
        await db.defects.where('projectId').equals(proj.id).delete();
      }
    );

    if (firebaseUser?.emailVerified && isOnline) {
      try {
        const portalKey = buildPortalKey(proj.code, proj.accessPin ?? '482910');
        await deleteProjectFromCloud(proj.id, portalKey);
      } catch {
        // Local Dexie deletion succeeded
      }
    }

    const remaining = studioProjects.filter((p) => p.id !== proj.id);
    if (activeProject?.id === proj.id) {
      selectProject(remaining[0]?.id ?? null);
    }

    setDeletingProject(null);
    setProjectModalMode(null);
    setEditingProject(null);
    showToast(`Proyek ${proj.name} dihapus.`);
  };

  const handleLoadSampleProject = async () => {
    const bundle = createDemoSampleBundle(activeStudioScope, existingProjectCodes);
    await db.transaction(
      'rw',
      [
        db.projects,
        db.phases,
        db.revisions,
        db.rabItems,
        db.milestones,
        db.siteVisits,
        db.defects,
      ],
      async () => {
        await db.projects.put(bundle.project);
        await db.phases.bulkPut(bundle.phases);
        await db.revisions.bulkPut(bundle.revisions);
        await db.rabItems.bulkPut(bundle.rabItems);
        await db.milestones.bulkPut(bundle.milestones);
        await db.siteVisits.bulkPut(bundle.siteVisits);
        await db.defects.bulkPut(bundle.defects);
      }
    );

    selectProject(bundle.project.id);
    setActiveModule('portal');

    if (firebaseUser?.emailVerified && isOnline && studio) {
      try {
        await syncProjectToCloud(bundle.project);
        for (const item of bundle.rabItems) {
          await syncRabItemToCloud(item, bundle.project.id);
        }
        for (const m of bundle.milestones) {
          await syncTerminToCloud(m, bundle.project.id);
        }
        await publishClientPortalSnapshot(
          bundle.project,
          studio,
          bundle.phases,
          bundle.siteVisits[0]?.constructionProgressPct ?? 0
        );
      } catch {
        // Local Dexie seed succeeded
      }
    }

    showToast(`Proyek contoh ${bundle.project.code} berhasil dimuat.`);
  };

  // Module 1 handlers
  const handleApprovePhase = async (phase: ProjectPhase, approverName: string) => {
    const today = new Date().toISOString().split('T')[0];
    await db.phases.update(phase.id, {
      status: 'approved',
      approvedAt: today,
      approvedBy: approverName,
    });

    if (clientViewMode && isFirebaseConfigured && activeProject) {
      const portalKey = buildPortalKey(activeProject.code, activeProject.accessPin ?? '482910');
      try {
        await submitClientPortalAction({
          portalKey,
          phaseKey: phase.key,
          actionType: 'approve',
          requesterName: approverName,
        });
      } catch {
        // Already persisted locally
      }
    } else if (firebaseUser?.emailVerified && isOnline && activeProject && studio) {
      try {
        const nextPhases = phases.map((p) =>
          p.id === phase.id
            ? { ...p, status: 'approved' as const, approvedAt: today, approvedBy: approverName }
            : p
        );
        await publishClientPortalSnapshot(
          activeProject,
          studio,
          nextPhases,
          activeVisit?.constructionProgressPct ?? 0
        );
      } catch {
        // Ignored safely
      }
    }

    showToast(`Tahap ${phase.shortTitle} disetujui.`);
  };

  const handleAddRevision = async (payload: {
    phaseKey: PhaseKey;
    title: string;
    description: string;
    requestedBy: 'klien' | 'studio';
    requesterName: string;
  }) => {
    if (!activeProject) return;
    const existing = revisions.filter((r) => r.phaseKey === payload.phaseKey);
    const nextNum = existing.length + 1;
    const newRev: RevisionEntry = {
      id: `rev-${Date.now()}`,
      projectId: activeProject.id,
      phaseKey: payload.phaseKey,
      revisionNumber: nextNum,
      title: payload.title,
      description: payload.description,
      requestedBy: payload.requestedBy,
      requesterName: payload.requesterName,
      createdAt: new Date().toISOString().split('T')[0],
      resolved: false,
      syncStatus: isOnline ? 'synced' : 'pending_sync',
    };
    await db.revisions.put(newRev);
    const targetPhase = phases.find((p) => p.key === payload.phaseKey);
    if (targetPhase && targetPhase.status === 'waiting_approval') {
      await db.phases.update(targetPhase.id, { status: 'revision_requested' });
    }

    if (clientViewMode && isFirebaseConfigured) {
      const portalKey = buildPortalKey(activeProject.code, activeProject.accessPin ?? '482910');
      try {
        await submitClientPortalAction({
          portalKey,
          phaseKey: payload.phaseKey,
          actionType: 'revision',
          requesterName: payload.requesterName,
          title: payload.title,
          description: payload.description,
        });
      } catch {
        // Keep local entry
      }
    }

    showToast(
      isOnline
        ? `Revisi R-${nextNum} berhasil dicatat.`
        : `Revisi R-${nextNum} disimpan offline.`
    );
  };

  const handleToggleRevisionResolved = async (rev: RevisionEntry) => {
    const nextResolved = !rev.resolved;
    await db.revisions.update(rev.id, {
      resolved: nextResolved,
      resolvedAt: nextResolved ? new Date().toISOString().split('T')[0] : undefined,
    });
    showToast(
      nextResolved
        ? `Revisi R-${rev.revisionNumber} ditandai selesai.`
        : `Revisi R-${rev.revisionNumber} dibuka kembali.`
    );
  };

  // Module 2 handlers
  const handleAddRabItem = async (
    item: Omit<RABItem, 'id' | 'projectId' | 'updatedAt'>
  ) => {
    if (!activeProject) return;
    const newItem: RABItem = {
      ...item,
      id: `rab-${Date.now()}`,
      projectId: activeProject.id,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    await db.rabItems.put(newItem);
    if (firebaseUser?.emailVerified && isOnline) {
      try {
        await syncRabItemToCloud(newItem, activeProject.id);
      } catch {
        // Local Dexie write succeeded
      }
    }
    showToast('Item RAB ditambahkan.');
  };

  const handleUpdateRabItem = async (id: string, patch: Partial<RABItem>) => {
    const updatedAt = new Date().toISOString().split('T')[0];
    await db.rabItems.update(id, { ...patch, updatedAt });
    if (firebaseUser?.emailVerified && isOnline && activeProject) {
      const current = await db.rabItems.get(id);
      if (current) {
        try {
          await syncRabItemToCloud(current, activeProject.id);
        } catch {
          // Local Dexie write succeeded
        }
      }
    }
  };

  const handleDeleteRabItem = async (id: string) => {
    await db.rabItems.delete(id);
    if (firebaseUser?.emailVerified && isOnline) {
      try {
        await deleteRabItemFromCloud(id);
      } catch {
        // Local Dexie delete succeeded
      }
    }
    showToast('Item RAB dihapus.');
  };

  const handleLoadRabTemplate = async () => {
    if (!activeProject) return;
    const templateItems = createStandardRabItems(activeProject.id);
    await db.rabItems.bulkPut(templateItems);
    if (firebaseUser?.emailVerified && isOnline) {
      for (const item of templateItems) {
        try {
          await syncRabItemToCloud(item, activeProject.id);
        } catch {
          // Local Dexie write succeeded
        }
      }
    }
    showToast('Template 6 kategori RAB berhasil dimuat.');
  };

  const handleLoadTerminTemplate = async () => {
    if (!activeProject) return;
    const templateTerms = createStandardMilestones(activeProject.id, activeProject.code);
    await db.milestones.bulkPut(templateTerms);
    if (firebaseUser?.emailVerified && isOnline) {
      for (const m of templateTerms) {
        try {
          await syncTerminToCloud(m, activeProject.id);
        } catch {
          // Local Dexie write succeeded
        }
      }
    }
    showToast('Template termin 20/30/30/20% berhasil dimuat.');
  };

  const handleUpdateMilestoneStatus = async (
    milestone: PaymentMilestone,
    status: PaymentStatus
  ) => {
    const paidDate = status === 'lunas' ? new Date().toISOString().split('T')[0] : undefined;
    await db.milestones.update(milestone.id, { status, paidDate });
    if (firebaseUser?.emailVerified && isOnline && activeProject) {
      try {
        await syncTerminToCloud({ ...milestone, status, paidDate }, activeProject.id);
      } catch {
        // Local Dexie update succeeded
      }
    }
    showToast(`Status ${milestone.label} diperbarui.`);
  };

  // Module 3 handlers
  const handleCreateFirstVisit = async () => {
    if (!activeProject || !studio) return;
    const firstVisit = createInitialSiteVisit(
      activeProject.id,
      studio.principalArchitect,
      activeProject.contractorName
    );
    await db.siteVisits.put(firstVisit);
    if (firebaseUser?.emailVerified && isOnline) {
      try {
        await syncSiteVisitToCloud(firstVisit, activeProject.id, 0);
      } catch {
        // Local Dexie write succeeded
      }
    }
    showToast('Kunjungan lapangan #1 dimulai.');
  };

  const handleAddDefect = async (
    payload: Omit<
      DefectItem,
      'id' | 'projectId' | 'visitId' | 'code' | 'syncStatus' | 'updatedAt'
    >
  ) => {
    if (!activeProject || !activeVisit) return;
    const visitDefects = defects.filter((d) => d.visitId === activeVisit.id);
    const code = `DF-${String(activeVisit.visitNumber).padStart(2, '0')}.${visitDefects.length + 1}`;
    const record: DefectItem = {
      ...payload,
      id: `def-${Date.now()}`,
      projectId: activeProject.id,
      visitId: activeVisit.id,
      code,
      syncStatus: isOnline ? 'synced' : 'pending_sync',
      updatedAt: new Date().toISOString(),
    };
    await db.defects.put(record);
    if (firebaseUser?.emailVerified && isOnline) {
      try {
        await syncSiteVisitToCloud(activeVisit, activeProject.id, visitDefects.length + 1);
      } catch {
        // Local Dexie write succeeded
      }
    }
    showToast(
      isOnline
        ? `Temuan ${code} tersimpan di perangkat.`
        : `Temuan ${code} disimpan offline (menunggu sinyal).`
    );
  };

  const handleUpdateDefectStatus = async (defect: DefectItem, status: DefectStatus) => {
    await db.defects.update(defect.id, {
      status,
      syncStatus: isOnline ? 'synced' : 'pending_sync',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleDeleteDefect = async (id: string) => {
    await db.defects.delete(id);
    showToast('Temuan dihapus.');
  };

  const handleUpdateVisit = async (visit: SiteVisit, patch: Partial<SiteVisit>) => {
    const nextVisit = {
      ...visit,
      ...patch,
      syncStatus: (isOnline ? 'synced' : 'pending_sync') as 'synced' | 'pending_sync',
    };
    await db.siteVisits.update(visit.id, nextVisit);
    if (firebaseUser?.emailVerified && isOnline && activeProject) {
      try {
        await syncSiteVisitToCloud(nextVisit, activeProject.id, defects.length);
      } catch {
        // Local Dexie write succeeded
      }
    }
  };

  const handleResetDemo = async () => {
    if (activeStudioScope === 'demo-studio') {
      await resetDemoData();
      selectProject(INITIAL_PROJECT.id);
      showToast('Data proyek contoh dipulihkan.');
    } else {
      await handleLoadSampleProject();
    }
  };

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setSyncedCloudUid(null);
    showToast('Anda telah keluar dari akun studio.');
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    try {
      await sendEmailVerification(firebaseUser);
      showToast('Email verifikasi telah dikirim ulang.');
    } catch {
      showToast('Gagal mengirim email verifikasi. Coba beberapa saat lagi.');
    }
  };

  if (!ready || !studio) {
    return (
      <div className="min-h-screen bg-[#F6F7F8] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="mx-auto h-9 w-9 rounded-md bg-[#1B4332] flex items-center justify-center">
            <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" aria-hidden="true">
              <path d="M4 19h16v2H4v-2z" fill="currentColor" />
              <path
                d="M6 4h7.5a4.5 4.5 0 0 1 0 9H9v4H6V4zm3 3v3h4.5a1.5 1.5 0 0 0 0-3H9z"
                fill="currentColor"
              />
            </svg>
          </div>
          <p className="text-sm font-medium text-[#14171A]">Memuat data lokal Plinto...</p>
        </div>
      </div>
    );
  }

  // Merge cloud snapshot metadata if a client authenticated via PIN from another studio
  const baseProject = activeProject ?? null;
  const effectiveProject: Project | null = activePortalSnapshot
    ? {
        ...(baseProject ?? INITIAL_PROJECT),
        code: activePortalSnapshot.projectCode,
        name: activePortalSnapshot.projectName,
        clientName: activePortalSnapshot.clientName ?? baseProject?.clientName ?? '',
        location: activePortalSnapshot.location ?? baseProject?.location ?? '',
        landAreaM2: activePortalSnapshot.landAreaM2 ?? baseProject?.landAreaM2 ?? 0,
        buildingAreaM2: activePortalSnapshot.buildingAreaM2 ?? baseProject?.buildingAreaM2 ?? 0,
        floors: activePortalSnapshot.floors ?? baseProject?.floors ?? 2,
        heroImage: activePortalSnapshot.heroImage ?? baseProject?.heroImage ?? INITIAL_PROJECT.heroImage,
        architectSummary:
          activePortalSnapshot.architectSummary ?? baseProject?.architectSummary ?? '',
        activePhaseKey: activePortalSnapshot.activePhaseKey,
      }
    : baseProject;

  const effectiveStudio = activePortalSnapshot
    ? {
        ...studio,
        name: activePortalSnapshot.studioName,
        city: activePortalSnapshot.studioCity ?? studio.city,
      }
    : studio;

  const openDefectsCount = defects.filter((d) => d.status !== 'done').length;
  const dueMilestonesCount = milestones.filter((m) => m.status === 'jatuh_tempo').length;
  const unresolvedRevisionsCount = revisions.filter((r) => !r.resolved).length;

  return (
    <>
      <Layout
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        projects={studioProjects}
        project={effectiveProject}
        onSelectProject={(id) => selectProject(id)}
        onCreateProject={handleOpenCreateProject}
        onEditProject={handleOpenEditProject}
        onDeleteProject={(proj) => setDeletingProject(proj)}
        studio={effectiveStudio}
        clientViewMode={clientViewMode}
        onToggleClientView={() => {
          setClientViewMode((prev) => {
            const next = !prev;
            if (!next) setActivePortalSnapshot(null);
            return next;
          });
          setActiveModule('portal');
        }}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        onManualSync={handleManualSync}
        onResetDemo={handleResetDemo}
        openDefectsCount={openDefectsCount}
        dueMilestonesCount={dueMilestonesCount}
        unresolvedRevisionsCount={unresolvedRevisionsCount}
        authUserEmail={firebaseUser?.email}
        authEmailVerified={firebaseUser?.emailVerified}
        onOpenAuth={() => setShowAuthModal(true)}
        onSignOut={handleSignOut}
        onResendVerification={handleResendVerification}
      >
        {!clientViewMode && !effectiveProject ? (
          <ProjectEmptyState
            studioName={effectiveStudio.name}
            onCreateFirstProject={handleOpenCreateProject}
            onLoadSampleProject={handleLoadSampleProject}
          />
        ) : (
          <>
            {effectiveProject && (clientViewMode || activeModule === 'portal') && (
              <ClientPortalView
                key={effectiveProject.id}
                project={effectiveProject}
                phases={phases}
                revisions={revisions}
                clientViewMode={clientViewMode}
                onApprovePhase={handleApprovePhase}
                onAddRevision={handleAddRevision}
                onToggleRevisionResolved={handleToggleRevisionResolved}
              />
            )}

            {!clientViewMode && activeModule === 'rab' && effectiveProject && (
              <RabBillingView
                key={effectiveProject.id}
                project={effectiveProject}
                rabItems={rabItems}
                milestones={milestones}
                clientViewMode={clientViewMode}
                onAddRabItem={handleAddRabItem}
                onUpdateRabItem={handleUpdateRabItem}
                onDeleteRabItem={handleDeleteRabItem}
                onUpdateMilestoneStatus={handleUpdateMilestoneStatus}
                onLoadRabTemplate={handleLoadRabTemplate}
                onLoadTerminTemplate={handleLoadTerminTemplate}
                onPrintRab={() => setPrintDoc({ kind: 'rab' })}
                onPrintInvoice={(milestone) => setPrintDoc({ kind: 'invoice', milestone })}
              />
            )}

            {!clientViewMode && activeModule === 'sitevisit' && effectiveProject && (
              <SiteVisitView
                key={effectiveProject.id}
                project={effectiveProject}
                visit={activeVisit}
                defects={defects}
                clientViewMode={clientViewMode}
                isOnline={isOnline}
                onCreateFirstVisit={handleCreateFirstVisit}
                onAddDefect={handleAddDefect}
                onUpdateDefectStatus={handleUpdateDefectStatus}
                onDeleteDefect={handleDeleteDefect}
                onUpdateVisit={handleUpdateVisit}
                onPrintReport={(visit, list) =>
                  setPrintDoc({ kind: 'site_visit', visit, defects: list })
                }
              />
            )}
          </>
        )}
      </Layout>

      <ProjectModal
        isOpen={projectModalMode !== null}
        mode={projectModalMode ?? 'create'}
        initialProject={editingProject}
        existingCodes={existingProjectCodes}
        onClose={() => {
          setProjectModalMode(null);
          setEditingProject(null);
        }}
        onSubmit={projectModalMode === 'edit' ? handleEditProject : handleCreateProject}
        onRequestDelete={(proj) => {
          setProjectModalMode(null);
          setEditingProject(null);
          setDeletingProject(proj);
        }}
      />

      <ConfirmDeleteProjectModal
        project={deletingProject}
        onCancel={() => setDeletingProject(null)}
        onConfirm={handleConfirmDeleteProject}
      />

      {showAuthModal && (
        <AuthGateView
          demoProject={activeProject ?? allProjects[0] ?? INITIAL_PROJECT}
          onAuthenticatedConsultant={() => {
            setShowAuthModal(false);
            setClientViewMode(false);
            setActivePortalSnapshot(null);
            showToast('Berhasil masuk ke workspace studio.');
          }}
          onEnterDemoMode={() => {
            setShowAuthModal(false);
            setClientViewMode(false);
            setActivePortalSnapshot(null);
            showToast('Berjalan dalam Mode Demo / Offline (Dexie.js).');
          }}
          onClientPortalAccess={(portal, enteredCode) => {
            setActivePortalSnapshot(portal);
            setClientViewMode(true);
            setActiveModule('portal');
            setShowAuthModal(false);
            showToast(`Portal Klien ${enteredCode} terbuka.`);
          }}
          onClose={() => setShowAuthModal(false)}
        />
      )}

      {effectiveProject && (
        <PrintReportModal
          doc={printDoc}
          project={effectiveProject}
          studio={effectiveStudio}
          rabItems={rabItems}
          onClose={() => setPrintDoc(null)}
        />
      )}

      {toast && (
        <div
          role="status"
          className="no-print fixed bottom-20 lg:bottom-6 right-4 lg:right-6 z-50 rounded-lg bg-[#14171A] px-4 py-2.5 text-xs font-medium text-white shadow-md"
        >
          {toast}
        </div>
      )}
    </>
  );
}
