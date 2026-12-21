import Dexie, { type EntityTable } from 'dexie';
import { APP_CHANNEL } from '@/core/env';
import type { Profile } from '@/validation/profile';
import type { Settings } from '@/validation/settings';
import type {
  CalendarEvent,
  ChangeLogEntry,
  CustomExercise,
  MediaAsset,
  Plan,
  Session,
  TestResult,
  WorkoutTemplate,
} from '@/validation/training';
import type { Goal, ManualRecord, Track } from '@/validation/performance';
import type { RpgProfile, SkillConfirmation, XpTransaction } from '@/validation/rpg';
import type { DiaryEntry, HealthDay, HealthImport, HealthWorkout, SleepNight } from '@/validation/health';
import type { FoodPrefs, MealPlan, Product, Recipe, RecipeFavorite, ShoppingItem } from '@/validation/nutrition';
import type { TechniqueResult } from '@/validation/bodylab';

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
  // V2/V3 (schema v2)
  customExercises!: EntityTable<CustomExercise, 'id'>;
  media!: EntityTable<MediaAsset, 'id'>;
  templates!: EntityTable<WorkoutTemplate, 'id'>;
  plans!: EntityTable<Plan, 'id'>;
  sessions!: EntityTable<Session, 'id'>;
  calendarEvents!: EntityTable<CalendarEvent, 'id'>;
  testResults!: EntityTable<TestResult, 'id'>;
  changeLog!: EntityTable<ChangeLogEntry, 'id'>;
  // V4 (schema v3)
  goals!: EntityTable<Goal, 'id'>;
  manualRecords!: EntityTable<ManualRecord, 'id'>;
  tracks!: EntityTable<Track, 'id'>;
  // V5 (schema v4)
  xpTransactions!: EntityTable<XpTransaction, 'sourceKey'>;
  skillConfirmations!: EntityTable<SkillConfirmation, 'id'>;
  rpgProfile!: EntityTable<RpgProfile, 'id'>;
  // V6 (schema v5)
  healthDays!: EntityTable<HealthDay, 'key'>;
  sleepNights!: EntityTable<SleepNight, 'date'>;
  healthWorkouts!: EntityTable<HealthWorkout, 'key'>;
  healthImports!: EntityTable<HealthImport, 'id'>;
  diary!: EntityTable<DiaryEntry, 'date'>;
  // V7 (schema v6)
  products!: EntityTable<Product, 'id'>;
  recipes!: EntityTable<Recipe, 'id'>;
  recipeFavorites!: EntityTable<RecipeFavorite, 'recipeId'>;
  foodPrefs!: EntityTable<FoodPrefs, 'id'>;
  mealPlans!: EntityTable<MealPlan, 'id'>;
  shoppingItems!: EntityTable<ShoppingItem, 'id'>;
  // V9 (schema v7)
  techniqueResults!: EntityTable<TechniqueResult, 'id'>;

  constructor(name: string) {
    super(name);
    this.version(1).stores({
      profiles: 'id',
      settings: 'id',
      meta: 'key',
    });
    // v2 (V2 Training Engine + V3 Exercise Library): purely additive – v1 tables are untouched.
    this.version(2).stores({
      customExercises: 'id, archived, updatedAt',
      media: 'id, exerciseId',
      templates: 'id, updatedAt',
      plans: 'id',
      sessions: 'id, status, date, startedAt, templateId',
      calendarEvents: 'id, type',
      testResults: 'id, testId, date',
      changeLog: 'id, at, targetId',
    });
    // V4 – additive only: goals, manual records and GPS/GPX tracks.
    this.version(3).stores({
      goals: 'id, status, updatedAt',
      manualRecords: 'id, exerciseId, date',
      tracks: 'id, sessionId, startedAt, recording',
    });
    // V5 – additive only: XP ledger (primary key = unique source key), skill confirmations, character profile.
    this.version(4).stores({
      xpTransactions: 'sourceKey, kind, date, status',
      skillConfirmations: 'id',
      rpgProfile: 'id',
    });
    // V6 – additive only: daily health values, sleep nights, health workouts, import history, diary.
    this.version(5).stores({
      healthDays: 'key, metric, date, [metric+date]',
      sleepNights: 'date',
      healthWorkouts: 'key, date',
      healthImports: 'id, importedAt',
      diary: 'date',
    });
    // V7 – additive only: product cache, own recipes, favourites, food preferences, meal plan, shopping list.
    this.version(6).stores({
      products: 'id, barcode, updatedAt',
      recipes: 'id, updatedAt',
      recipeFavorites: 'recipeId',
      foodPrefs: 'id',
      mealPlans: 'id, date, recipeId, prepGroup',
      shoppingItems: 'id, createdAt',
    });
    // V9 – additive only: confirmed technique analyses (numbers only, no pictures or videos).
    this.version(7).stores({ techniqueResults: 'id, date, exercise' });
  }
}

/** One database per release channel – development data never touches stable data. */
export const DB_NAME = `performance-x-${APP_CHANNEL}`;
export const DB_SCHEMA_VERSION = 7;

export const db = new PxDatabase(DB_NAME);
