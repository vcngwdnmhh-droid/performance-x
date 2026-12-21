import type { Table } from 'dexie';
import type { ZodType } from 'zod';
import { db, DB_SCHEMA_VERSION } from './database';
import { BACKUP_FORMAT } from './backup';
import { profileSchema } from '@/validation/profile';
import { coerceSettings } from '@/validation/settings';
import { calendarEventSchema, changeLogSchema, customExerciseSchema, planSchema, sessionSchema, templateSchema, testResultSchema } from '@/validation/training';
import { goalSchema, manualRecordSchema, trackSchema } from '@/validation/performance';
import { rpgProfileSchema, skillConfirmationSchema, xpTransactionSchema } from '@/validation/rpg';
import { diaryEntrySchema, healthDaySchema, healthImportSchema, healthWorkoutSchema, sleepNightSchema } from '@/validation/health';
import { foodPrefsSchema, mealPlanSchema, productSchema, recipeFavoriteSchema, recipeSchema, shoppingItemSchema } from '@/validation/nutrition';
import { techniqueResultSchema } from '@/validation/bodylab';

/**
 * Restoring a JSON backup (pulled forward from V10). The file is untrusted:
 * size limit, format/version check, every row validated with its Zod schema;
 * invalid rows are counted and skipped, never written. Everything is applied
 * in ONE transaction – either all of it or nothing.
 */

export const MAX_BACKUP_BYTES = 60 * 1024 * 1024;

interface TableSpec {
  name: string;
  label: string;
  key: string;
  schema: ZodType | null;
}

/** Restorable tables in a sensible order. `media` is excluded (no binary data in JSON backups). */
const TABLES: readonly TableSpec[] = [
  { name: 'profiles', label: 'Profil', key: 'id', schema: profileSchema },
  { name: 'settings', label: 'Einstellungen', key: 'id', schema: null },
  { name: 'meta', label: 'App-Zustand (aktiver Plan, Layout)', key: 'key', schema: null },
  { name: 'customExercises', label: 'Eigene Übungen', key: 'id', schema: customExerciseSchema },
  { name: 'templates', label: 'Vorlagen', key: 'id', schema: templateSchema },
  { name: 'plans', label: 'Pläne', key: 'id', schema: planSchema },
  { name: 'sessions', label: 'Trainingseinheiten', key: 'id', schema: sessionSchema },
  { name: 'calendarEvents', label: 'Kalendereinträge', key: 'id', schema: calendarEventSchema },
  { name: 'testResults', label: 'Leistungstests', key: 'id', schema: testResultSchema },
  { name: 'changeLog', label: 'Änderungsprotokoll', key: 'id', schema: changeLogSchema },
  { name: 'goals', label: 'Ziele', key: 'id', schema: goalSchema },
  { name: 'manualRecords', label: 'Manuelle Rekorde', key: 'id', schema: manualRecordSchema },
  { name: 'tracks', label: 'Strecken', key: 'id', schema: trackSchema },
  { name: 'xpTransactions', label: 'XP-Buchungen', key: 'sourceKey', schema: xpTransactionSchema },
  { name: 'skillConfirmations', label: 'Skill-Bestätigungen', key: 'id', schema: skillConfirmationSchema },
  { name: 'rpgProfile', label: 'Charakter', key: 'id', schema: rpgProfileSchema },
  { name: 'healthDays', label: 'Gesundheit: Tageswerte', key: 'key', schema: healthDaySchema },
  { name: 'sleepNights', label: 'Schlaf: Nächte', key: 'date', schema: sleepNightSchema },
  { name: 'healthWorkouts', label: 'Gesundheit: Workouts', key: 'key', schema: healthWorkoutSchema },
  { name: 'healthImports', label: 'Gesundheit: Importe', key: 'id', schema: healthImportSchema },
  { name: 'diary', label: 'Gesundheitstagebuch', key: 'date', schema: diaryEntrySchema },
  { name: 'products', label: 'Lebensmittel-Produkte', key: 'id', schema: productSchema },
  { name: 'recipes', label: 'Eigene Rezepte', key: 'id', schema: recipeSchema },
  { name: 'recipeFavorites', label: 'Rezept-Favoriten', key: 'recipeId', schema: recipeFavoriteSchema },
  { name: 'foodPrefs', label: 'Essensvorlieben', key: 'id', schema: foodPrefsSchema },
  { name: 'mealPlans', label: 'Geplante Mahlzeiten', key: 'id', schema: mealPlanSchema },
  { name: 'shoppingItems', label: 'Einkaufsliste', key: 'id', schema: shoppingItemSchema },
  { name: 'techniqueResults', label: 'Technikanalysen', key: 'id', schema: techniqueResultSchema },
];

/** Only these app-state keys are restored (e.g. never an unfinished onboarding draft). */
const META_KEYS = new Set(['activePlanId', 'statsLayout']);

export interface TablePreview {
  name: string;
  label: string;
  rows: Record<string, unknown>[];
  invalid: number;
}

export interface BackupAnalysis {
  appVersion: string;
  channel: string;
  exportedAt: string;
  dbSchemaVersion: number;
  tables: TablePreview[];
  /** Photos/videos: metadata only in the backup – not restorable. */
  mediaSkipped: number;
  /** Tables in the file this app version does not know (ignored). */
  unknownTables: string[];
}

export class BackupError extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Pure: checks a parsed backup file and returns what would be restored. */
export function analyzeBackup(raw: unknown, currentSchemaVersion = DB_SCHEMA_VERSION): BackupAnalysis {
  if (!isObj(raw) || raw.format !== BACKUP_FORMAT) throw new BackupError('Das ist keine PERFORMANCE-X-Backup-Datei.');
  if (raw.backupVersion !== 1) throw new BackupError('Unbekannte Backup-Version.');
  const schemaVersion = typeof raw.dbSchemaVersion === 'number' ? raw.dbSchemaVersion : NaN;
  if (!Number.isInteger(schemaVersion) || schemaVersion < 1) throw new BackupError('Die Backup-Datei ist unvollständig (Datenbankversion fehlt).');
  if (schemaVersion > currentSchemaVersion) throw new BackupError('Dieses Backup stammt aus einer neueren App-Version. Bitte zuerst die App aktualisieren.');
  if (!isObj(raw.tables)) throw new BackupError('Die Backup-Datei enthält keine Daten.');
  const tables = raw.tables;
  const out: TablePreview[] = [];
  for (const spec of TABLES) {
    const list = Array.isArray(tables[spec.name]) ? (tables[spec.name] as unknown[]) : [];
    const rows: Record<string, unknown>[] = [];
    let invalid = 0;
    for (const r of list) {
      if (spec.name === 'settings') {
        rows.push(coerceSettings(r) as unknown as Record<string, unknown>);
      } else if (spec.name === 'meta') {
        if (isObj(r) && typeof r.key === 'string' && typeof r.value === 'string' && META_KEYS.has(r.key)) rows.push({ key: r.key, value: r.value });
        else if (!(isObj(r) && typeof r.key === 'string')) invalid++;
      } else {
        const p = spec.schema!.safeParse(r);
        if (p.success) rows.push(p.data as Record<string, unknown>);
        else invalid++;
      }
    }
    out.push({ name: spec.name, label: spec.label, rows, invalid });
  }
  const known = new Set([...TABLES.map((t) => t.name), 'media']);
  return {
    appVersion: typeof raw.appVersion === 'string' ? raw.appVersion : 'unbekannt',
    channel: typeof raw.channel === 'string' ? raw.channel : 'unbekannt',
    exportedAt: typeof raw.exportedAt === 'string' ? raw.exportedAt : '',
    dbSchemaVersion: schemaVersion,
    tables: out,
    mediaSkipped: Array.isArray(tables.media) ? tables.media.length : 0,
    unknownTables: Object.keys(tables).filter((k) => !known.has(k)),
  };
}

/** Reads and analyses a file chosen by the user. */
export async function readBackupFile(file: File): Promise<BackupAnalysis> {
  if (file.size > MAX_BACKUP_BYTES) throw new BackupError('Die Datei ist zu groß (max. 60 MB).');
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new BackupError('Die Datei ist kein gültiges JSON.');
  }
  return analyzeBackup(json);
}

export type RestoreMode = 'replace' | 'merge';

export interface RestoreResult {
  added: number;
  skippedExisting: number;
}

/**
 * Applies a checked backup.
 * - replace: the backup replaces this device's data (photos/videos of restored
 *   own exercises stay, everything else is removed).
 * - merge: only adds rows whose id does not exist yet; nothing is overwritten.
 *   Profile and settings stay as they are on this device.
 */
export async function applyBackup(a: BackupAnalysis, mode: RestoreMode): Promise<RestoreResult> {
  const tableOf = (name: string) => db.table(name) as Table<Record<string, unknown>, string>;
  let added = 0;
  let skippedExisting = 0;
  await db.transaction('rw', db.tables, async () => {
    if (mode === 'replace') {
      for (const spec of TABLES) await tableOf(spec.name).clear();
      const keepExercises = new Set((a.tables.find((t) => t.name === 'customExercises')?.rows ?? []).map((r) => r.id as string));
      const media = await db.media.toArray();
      await db.media.bulkDelete(media.filter((m) => !keepExercises.has(m.exerciseId)).map((m) => m.id));
      for (const t of a.tables) {
        await tableOf(t.name).bulkPut(t.rows);
        added += t.rows.length;
      }
      return;
    }
    const currentActive = await db.sessions.where('status').equals('active').count();
    for (const t of a.tables) {
      if (t.name === 'profiles' || t.name === 'settings' || t.name === 'rpgProfile') {
        // Merge keeps this device's own profile/settings/character if present.
        const existing = await tableOf(t.name).count();
        if (existing) {
          skippedExisting += t.rows.length;
          continue;
        }
      }
      const spec = TABLES.find((s) => s.name === t.name)!;
      const table = tableOf(t.name);
      for (const row of t.rows) {
        const key = row[spec.key] as string;
        // Never create a second running session.
        if (t.name === 'sessions' && row.status === 'active' && currentActive > 0) {
          skippedExisting++;
          continue;
        }
        if (await table.get(key)) skippedExisting++;
        else {
          await table.add(row);
          added++;
        }
      }
    }
  });
  return { added, skippedExisting };
}
