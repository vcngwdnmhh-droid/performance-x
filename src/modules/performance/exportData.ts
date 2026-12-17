import type { Session, TestResult } from '@/validation/training';
import type { Goal, ManualRecord, Track } from '@/validation/performance';
import { APP_VERSION } from '@/core/env';
import { summarize } from '@/modules/training/session';
import type { RecordBook } from './records';

/**
 * Exports (V4): CSV for spreadsheets, JSON for complete performance data.
 * CSV uses ";" and a UTF-8 BOM so German Excel opens it correctly. Cells that
 * a spreadsheet could interpret as a formula are neutralised (CSV injection).
 */

const BOM = '﻿';

export function csvCell(v: string | number | boolean | null): string {
  if (v === null) return '';
  let s = typeof v === 'number' ? String(v).replace('.', ',') : typeof v === 'boolean' ? (v ? 'ja' : 'nein') : v;
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const row = (cells: (string | number | boolean | null)[]) => cells.map(csvCell).join(';');

/** One row per completed set. */
export function setsCsv(sessions: readonly Session[]): string {
  const head = ['Datum', 'Einheit', 'Nachgetragen', 'Block', 'Übung', 'Satz', 'Wiederholungen', 'Sekunden', 'Zusatzgewicht kg', 'RPE', 'RIR', 'Tempo', 'Strecke km'];
  const lines = [row(head)];
  for (const s of [...sessions].filter((x) => x.status === 'completed').sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1)))
    for (const it of s.items)
      it.sets
        .filter((x) => x.done)
        .forEach((x, i) => lines.push(row([s.date, s.name, s.logged, it.block === 'warmup' ? 'Aufwärmen' : it.block === 'cooldown' ? 'Cooldown' : 'Haupt', it.exerciseName, i + 1, x.reps, x.seconds, x.weightKg, x.rpe, x.rir, x.tempo, x.distanceKm])));
  return BOM + lines.join('\r\n') + '\r\n';
}

/** One row per completed session. */
export function sessionsCsv(sessions: readonly Session[]): string {
  const lines = [row(['Datum', 'Start', 'Einheit', 'Art', 'Nachgetragen', 'Dauer min', 'Sätze', 'Wiederholungen', 'Haltezeit s', 'Volumen kg', 'Strecke km', 'Ø RPE', 'Schmerz gemeldet'])];
  for (const s of [...sessions].filter((x) => x.status === 'completed').sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1))) {
    const m = summarize(s, new Date(s.endedAt ?? s.startedAt).getTime());
    lines.push(row([s.date, new Date(s.startedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }), s.name, s.mode, s.logged, m.durationMin, m.setsDone, m.totalReps, m.totalHoldSec, m.volumeKg, m.distanceKm, m.avgRpe, s.painReported]));
  }
  return BOM + lines.join('\r\n') + '\r\n';
}

export const PERFORMANCE_EXPORT_FORMAT = 'performance-x-performance-export';

export function performanceJson(data: { sessions: readonly Session[]; book: RecordBook; manual: readonly ManualRecord[]; goals: readonly Goal[]; tests: readonly TestResult[]; tracks: readonly Track[] }, now: Date) {
  return {
    format: PERFORMANCE_EXPORT_FORMAT,
    formatVersion: 1,
    appVersion: APP_VERSION,
    exportedAt: now.toISOString(),
    sessions: data.sessions.filter((s) => s.status === 'completed'),
    records: [...data.book.byExercise.values()],
    recordHistory: data.book.history,
    manualRecords: data.manual,
    goals: data.goals,
    testResults: data.tests,
    tracks: data.tracks.filter((t) => !t.recording),
  };
}

/** Starts a client-side file download (no network involved). */
export function downloadText(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
