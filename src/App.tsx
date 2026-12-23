/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from 'firebase/auth';
import { useLiveQuery } from 'dexie-react-hooks';
import { AuthGateView } from './components/AuthGateView';
import { ClientPortalView } from './components/ClientPortalView';
import { Layout, type AppModule } from './components/Layout';
import { PrintReportModal, type PrintDocumentType } from './components/PrintReportModal';
import { RabBillingView } from './components/RabBillingView';
import { SiteVisitView } from './components/SiteVisitView';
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
  deleteRabItemFromCloud,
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
  ProjectPhase,
  RABItem,
  RevisionEntry,
  SiteVisit,
} from './types';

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

  const isOnline = useOnlineStatus();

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
    });
    return unsub;
  }, []);

  // Firestore startup / reconnect check
  useEffect(() => {
    if (!isFirebaseConfigured || !isOnline) return;
    testConnection();
  }, [isOnline]);

  // Reactive IndexedDB Queries (always available offline)
  const studio = useLiveQuery(() => db.studioProfiles.get('default'), []);
  const project = useLiveQuery(() => db.projects.toCollection().first(), []);
  const phases = useLiveQuery(() => db.phases.orderBy('order').toArray(), []) ?? [];
  const revisions = useLiveQuery(() => db.revisions.toArray(), []) ?? [];
  const rabItems = useLiveQuery(() => db.rabItems.toArray(), []) ?? [];
  const milestones = useLiveQuery(() => db.milestones.toArray(), []) ?? [];
  const siteVisits =
    useLiveQuery(() => db.siteVisits.orderBy('visitNumber').reverse().toArray(), []) ?? [];
  const defects = useLiveQuery(() => db.defects.toArray(), []) ?? [];

  const activeVisit = siteVisits[0];

  // Bootstrap studio & project doc in Firestore once verified consultant signs in
  useEffect(() => {
    if (
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !isOnline ||
      !studio ||
      !project ||
      phases.length === 0
    ) {
      return;
    }
    const syncInitial = async () => {
      try {
        await syncStudioProfileToCloud(studio);
        await syncProjectToCloud(project);
        await publishClientPortalSnapshot(
          project,
          studio,
          phases,
          activeVisit?.constructionProgressPct ?? 0
        );
      } catch {
        // Keep local IndexedDB working silently if network/rules block initial sync
      }
    };
    syncInitial();
  }, [firebaseUser, isOnline, studio?.id, project?.id]);

  const pendingSyncCount =
    defects.filter((d) => d.syncStatus === 'pending_sync').length +
    revisions.filter((r) => r.syncStatus === 'pending_sync').length +
    siteVisits.filter((v) => v.syncStatus === 'pending_sync').length;

  const handleManualSync = useCallback(async () => {
    const synced = await syncPendingRecords();
    if (firebaseUser?.emailVerified && studio && project) {
      try {
        await syncStudioProfileToCloud(studio);
        await syncProjectToCloud(project);
        for (const item of rabItems) {
          await syncRabItemToCloud(item, project.id);
        }
        for (const m of milestones) {
          await syncTerminToCloud(m, project.id);
        }
        if (activeVisit) {
          await syncSiteVisitToCloud(activeVisit, project.id, defects.length);
        }
        await publishClientPortalSnapshot(
          project,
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
  }, [firebaseUser, studio, project, rabItems, milestones, activeVisit, defects.length, phases, showToast]);

  // Auto-sync when connectivity returns
  useEffect(() => {
    if (ready && isOnline && pendingSyncCount > 0) {
      handleManualSync();
    }
  }, [ready, isOnline, pendingSyncCount, handleManualSync]);

  // Module 1 handlers
  const handleApprovePhase = async (phase: ProjectPhase, approverName: string) => {
    const today = new Date().toISOString().split('T')[0];
    await db.phases.update(phase.id, {
      status: 'approved',
      approvedAt: today,
      approvedBy: approverName,
    });

    if (clientViewMode && isFirebaseConfigured && project) {
      const portalKey = buildPortalKey(project.code, project.accessPin ?? '482910');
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
    } else if (firebaseUser?.emailVerified && isOnline && project && studio) {
      try {
        const nextPhases = phases.map((p) =>
          p.id === phase.id ? { ...p, status: 'approved' as const, approvedAt: today, approvedBy: approverName } : p
        );
        await publishClientPortalSnapshot(
          project,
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
    if (!project) return;
    const existing = revisions.filter((r) => r.phaseKey === payload.phaseKey);
    const nextNum = existing.length + 1;
    const newRev: RevisionEntry = {
      id: `rev-${Date.now()}`,
      projectId: project.id,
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
      const portalKey = buildPortalKey(project.code, project.accessPin ?? '482910');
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
    if (!project) return;
    const newItem: RABItem = {
      ...item,
      id: `rab-${Date.now()}`,
      projectId: project.id,
      updatedAt: new Date().toISOString().split('T')[0],
    };
    await db.rabItems.put(newItem);
    if (firebaseUser?.emailVerified && isOnline) {
      try {
        await syncRabItemToCloud(newItem, project.id);
      } catch {
        // Local Dexie write succeeded
      }
    }
    showToast('Item RAB ditambahkan.');
  };

  const handleUpdateRabItem = async (id: string, patch: Partial<RABItem>) => {
    const updatedAt = new Date().toISOString().split('T')[0];
    await db.rabItems.update(id, { ...patch, updatedAt });
    if (firebaseUser?.emailVerified && isOnline && project) {
      const current = await db.rabItems.get(id);
      if (current) {
        try {
          await syncRabItemToCloud(current, project.id);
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

  const handleUpdateMilestoneStatus = async (
    milestone: PaymentMilestone,
    status: PaymentStatus
  ) => {
    const paidDate = status === 'lunas' ? new Date().toISOString().split('T')[0] : undefined;
    await db.milestones.update(milestone.id, { status, paidDate });
    if (firebaseUser?.emailVerified && isOnline && project) {
      try {
        await syncTerminToCloud({ ...milestone, status, paidDate }, project.id);
      } catch {
        // Local Dexie update succeeded
      }
    }
    showToast(`Status ${milestone.label} diperbarui.`);
  };

  // Module 3 handlers
  const handleAddDefect = async (
    payload: Omit<
      DefectItem,
      'id' | 'projectId' | 'visitId' | 'code' | 'syncStatus' | 'updatedAt'
    >
  ) => {
    if (!project || !activeVisit) return;
    const visitDefects = defects.filter((d) => d.visitId === activeVisit.id);
    const code = `DF-${String(activeVisit.visitNumber).padStart(2, '0')}.${visitDefects.length + 1}`;
    const record: DefectItem = {
      ...payload,
      id: `def-${Date.now()}`,
      projectId: project.id,
      visitId: activeVisit.id,
      code,
      syncStatus: isOnline ? 'synced' : 'pending_sync',
      updatedAt: new Date().toISOString(),
    };
    await db.defects.put(record);
    if (firebaseUser?.emailVerified && isOnline) {
      try {
        await syncSiteVisitToCloud(activeVisit, project.id, visitDefects.length + 1);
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
    if (firebaseUser?.emailVerified && isOnline && project) {
      try {
        await syncSiteVisitToCloud(nextVisit, project.id, defects.length);
      } catch {
        // Local Dexie write succeeded
      }
    }
  };

  const handleResetDemo = async () => {
    await resetDemoData();
    showToast('Data proyek contoh dipulihkan.');
  };

  const handleSignOut = async () => {
    if (auth) {
      await signOut(auth);
    }
    setFirebaseUser(null);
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

  if (!ready || !project || !studio || !activeVisit) {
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
  const effectiveProject = activePortalSnapshot
    ? {
        ...project,
        code: activePortalSnapshot.projectCode,
        name: activePortalSnapshot.projectName,
        clientName: activePortalSnapshot.clientName ?? project.clientName,
        location: activePortalSnapshot.location ?? project.location,
        landAreaM2: activePortalSnapshot.landAreaM2 ?? project.landAreaM2,
        buildingAreaM2: activePortalSnapshot.buildingAreaM2 ?? project.buildingAreaM2,
        floors: activePortalSnapshot.floors ?? project.floors,
        heroImage: activePortalSnapshot.heroImage ?? project.heroImage,
        architectSummary: activePortalSnapshot.architectSummary ?? project.architectSummary,
        activePhaseKey: activePortalSnapshot.activePhaseKey,
      }
    : project;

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
        project={effectiveProject}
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
        {(clientViewMode || activeModule === 'portal') && (
          <ClientPortalView
            project={effectiveProject}
            phases={phases}
            revisions={revisions}
            clientViewMode={clientViewMode}
            onApprovePhase={handleApprovePhase}
            onAddRevision={handleAddRevision}
            onToggleRevisionResolved={handleToggleRevisionResolved}
          />
        )}

        {!clientViewMode && activeModule === 'rab' && (
          <RabBillingView
            project={effectiveProject}
            rabItems={rabItems}
            milestones={milestones}
            clientViewMode={clientViewMode}
            onAddRabItem={handleAddRabItem}
            onUpdateRabItem={handleUpdateRabItem}
            onDeleteRabItem={handleDeleteRabItem}
            onUpdateMilestoneStatus={handleUpdateMilestoneStatus}
            onPrintRab={() => setPrintDoc({ kind: 'rab' })}
            onPrintInvoice={(milestone) => setPrintDoc({ kind: 'invoice', milestone })}
          />
        )}

        {!clientViewMode && activeModule === 'sitevisit' && (
          <SiteVisitView
            project={effectiveProject}
            visit={activeVisit}
            defects={defects}
            clientViewMode={clientViewMode}
            isOnline={isOnline}
            onAddDefect={handleAddDefect}
            onUpdateDefectStatus={handleUpdateDefectStatus}
            onDeleteDefect={handleDeleteDefect}
            onUpdateVisit={handleUpdateVisit}
            onPrintReport={(visit, list) =>
              setPrintDoc({ kind: 'site_visit', visit, defects: list })
            }
          />
        )}
      </Layout>

      {showAuthModal && (
        <AuthGateView
          demoProject={project}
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

      <PrintReportModal
        doc={printDoc}
        project={effectiveProject}
        studio={effectiveStudio}
        rabItems={rabItems}
        onClose={() => setPrintDoc(null)}
      />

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
