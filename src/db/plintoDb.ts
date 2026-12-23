import Dexie, { type Table } from 'dexie';
import {
  DEFAULT_STUDIO_PROFILE,
  INITIAL_DEFECTS,
  INITIAL_MILESTONES,
  INITIAL_PHASES,
  INITIAL_PROJECT,
  INITIAL_RAB_ITEMS,
  INITIAL_REVISIONS,
  INITIAL_SITE_VISITS,
} from '../data/dummyData';
import type {
  DefectItem,
  PaymentMilestone,
  Project,
  ProjectPhase,
  RABItem,
  RevisionEntry,
  SiteVisit,
  StudioProfile,
} from '../types';

export interface StudioProfileRecord extends StudioProfile {
  id: string;
}

class PlintoDatabase extends Dexie {
  studioProfiles!: Table<StudioProfileRecord, string>;
  projects!: Table<Project, string>;
  phases!: Table<ProjectPhase, string>;
  revisions!: Table<RevisionEntry, string>;
  rabItems!: Table<RABItem, string>;
  milestones!: Table<PaymentMilestone, string>;
  siteVisits!: Table<SiteVisit, string>;
  defects!: Table<DefectItem, string>;

  constructor() {
    super('plinto_studio_db');
    this.version(1).stores({
      studioProfiles: 'id',
      projects: 'id, code',
      phases: 'id, projectId, key, order',
      revisions: 'id, projectId, phaseKey, syncStatus, createdAt',
      rabItems: 'id, projectId, category',
      milestones: 'id, projectId, status, dueDate',
      siteVisits: 'id, projectId, visitNumber, syncStatus',
      defects: 'id, projectId, visitId, status, priority, syncStatus',
    });
  }
}

export const db = new PlintoDatabase();

let initPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const projectCount = await db.projects.count();
    if (projectCount === 0) {
      await db.transaction(
        'rw',
        [
          db.studioProfiles,
          db.projects,
          db.phases,
          db.revisions,
          db.rabItems,
          db.milestones,
          db.siteVisits,
          db.defects,
        ],
        async () => {
          await db.studioProfiles.put({ id: 'default', ...DEFAULT_STUDIO_PROFILE });
          await db.projects.put(INITIAL_PROJECT);
          await db.phases.bulkPut(INITIAL_PHASES);
          await db.revisions.bulkPut(INITIAL_REVISIONS);
          await db.rabItems.bulkPut(INITIAL_RAB_ITEMS);
          await db.milestones.bulkPut(INITIAL_MILESTONES);
          await db.siteVisits.bulkPut(INITIAL_SITE_VISITS);
          await db.defects.bulkPut(INITIAL_DEFECTS);
        }
      );
    }
  })();

  return initPromise;
}

/**
 * Simulates flushing pending offline IndexedDB items to the cloud once connectivity returns.
 * Marks all 'pending_sync' records across revisions, siteVisits, and defects as 'synced'.
 */
export async function syncPendingRecords(): Promise<number> {
  const pendingDefects = await db.defects.where('syncStatus').equals('pending_sync').toArray();
  const pendingRevisions = await db.revisions.where('syncStatus').equals('pending_sync').toArray();
  const pendingVisits = await db.siteVisits.where('syncStatus').equals('pending_sync').toArray();

  const totalPending = pendingDefects.length + pendingRevisions.length + pendingVisits.length;
  if (totalPending === 0) return 0;

  await db.transaction('rw', [db.defects, db.revisions, db.siteVisits], async () => {
    for (const d of pendingDefects) {
      await db.defects.update(d.id, { syncStatus: 'synced' });
    }
    for (const r of pendingRevisions) {
      await db.revisions.update(r.id, { syncStatus: 'synced' });
    }
    for (const v of pendingVisits) {
      await db.siteVisits.update(v.id, { syncStatus: 'synced' });
    }
  });

  return totalPending;
}

export async function resetDemoData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.studioProfiles,
      db.projects,
      db.phases,
      db.revisions,
      db.rabItems,
      db.milestones,
      db.siteVisits,
      db.defects,
    ],
    async () => {
      await db.studioProfiles.clear();
      await db.projects.clear();
      await db.phases.clear();
      await db.revisions.clear();
      await db.rabItems.clear();
      await db.milestones.clear();
      await db.siteVisits.clear();
      await db.defects.clear();

      await db.studioProfiles.put({ id: 'default', ...DEFAULT_STUDIO_PROFILE });
      await db.projects.put(INITIAL_PROJECT);
      await db.phases.bulkPut(INITIAL_PHASES);
      await db.revisions.bulkPut(INITIAL_REVISIONS);
      await db.rabItems.bulkPut(INITIAL_RAB_ITEMS);
      await db.milestones.bulkPut(INITIAL_MILESTONES);
      await db.siteVisits.bulkPut(INITIAL_SITE_VISITS);
      await db.defects.bulkPut(INITIAL_DEFECTS);
    }
  );
}
