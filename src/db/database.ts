import Dexie, { type EntityTable } from 'dexie';
import { APP_CHANNEL } from '@/core/env';
import type { Profile } from '@/validation/profile';
import type { Settings } from '@/validation/settings';

export interface MetaEntry {
  key: string;
  value: string;
}

/**
 * Local database (IndexedDB via Dexie).
 *
 * Migration rules (see ARCHITECTURE.md → Datenbank):
 *  - Never edit a released `version(n)` block; always add `version(n + 1)`.
 *  - Upgrades must be additive or transform data – never drop user data silently.
 *  - Every schema change gets a migration test in tests/unit/db.migrations.test.ts.
 */
export class PxDatabase extends Dexie {
  profiles!: EntityTable<Profile, 'id'>;
  settings!: EntityTable<Settings, 'id'>;
  meta!: EntityTable<MetaEntry, 'key'>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      profiles: 'id',
      settings: 'id',
      meta: 'key',
    });
  }
}

/** One database per release channel – development data never touches stable data. */
export const DB_NAME = `performance-x-${APP_CHANNEL}`;
export const DB_SCHEMA_VERSION = 1;

export const db = new PxDatabase(DB_NAME);
