import { db, DB_NAME, DB_SCHEMA_VERSION } from './database';
import { APP_CHANNEL, APP_VERSION } from '@/core/env';

export const BACKUP_FORMAT = 'performance-x-backup';

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  backupVersion: 1;
  appVersion: string;
  channel: string;
  dbSchemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

/**
 * Full manual export of every table. Restore with preview, validation and
 * conflict handling follows in V10 (see ROADMAP); the format is versioned
 * from day one so V1 exports stay importable.
 */
export async function createBackup(now = new Date()): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {};
  await db.transaction('r', db.tables, async () => {
    for (const table of db.tables) {
      const rows = await table.toArray();
      // Photos/videos are binary and can be large: the JSON backup keeps their
      // metadata only (shown in the UI). Full media export follows with V10.
      tables[table.name] = table.name === 'media' ? rows.map(({ blob: _blob, ...meta }: { blob?: unknown }) => meta) : rows;
    }
  });
  return {
    format: BACKUP_FORMAT,
    backupVersion: 1,
    appVersion: APP_VERSION,
    channel: APP_CHANNEL,
    dbSchemaVersion: DB_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    tables,
  };
}

export function backupFileName(now = new Date()): string {
  const stamp = now.toISOString().slice(0, 16).replace(/[:T]/g, '-');
  return `performance-x-backup-${APP_CHANNEL}-${stamp}.json`;
}

/** Deletes ALL local data of this channel. Only call after explicit user confirmation. */
export async function deleteAllData(): Promise<void> {
  db.close();
  await db.delete();
  await db.open();
}

export { DB_NAME };
