import type { EquipmentId } from '@/validation/profile';
import type { SessionSpec } from './plan';

/**
 * Program library (V3). A program is a weekly structure; the concrete
 * exercises are generated from the library for the user's equipment and level
 * when the program is applied. Nothing here claims scientific evaluation.
 */
export interface ProgramDef {
  id: string;
  name: string;
  description: string;
  level: 'Einsteiger' | 'Fortgeschritten' | 'Alle';
  minutes: number;
  /** Equipment that the program really needs (shown as hint, checked before applying). */
  needs: EquipmentId[];
  sessions: SessionSpec[];
  /** Spec key per weekday Mon–Sun. */
  days: (string | null)[];
}

export const PROGRAMS: readonly ProgramDef[] = [
  {
    id: 'basics-3',
    name: 'Calisthenics-Grundlagen',
    description: 'Drei Ganzkörper-Einheiten pro Woche mit den wichtigsten Grundübungen. Der beste Start für saubere Technik.',
    level: 'Einsteiger',
    minutes: 40,
    needs: [],
    sessions: [
      { key: 'A', name: 'Grundlagen A', focus: 'full', mode: 'standard' },
      { key: 'B', name: 'Grundlagen B', focus: 'full', mode: 'standard' },
    ],
    days: ['A', null, 'B', null, 'A', null, null],
  },
  {
    id: 'workweek-2',
    name: 'Volle Arbeitswoche',
    description: 'Für körperlich harte Wochen: zwei kurze Ganzkörper-Einheiten und eine lockere Mobility-Einheit am Wochenende.',
    level: 'Alle',
    minutes: 30,
    needs: [],
    sessions: [
      { key: 'A', name: 'Kurz & Ganzkörper', focus: 'full', mode: 'circuit', minutes: 25 },
      { key: 'M', name: 'Mobility & Lockern', focus: 'mobility', mode: 'mobility', minutes: 20 },
    ],
    days: [null, 'A', null, 'A', null, 'M', null],
  },
  {
    id: 'upper-lower-4',
    name: 'Oberkörper / Unterkörper',
    description: 'Vier Einheiten im Wechsel. Mehr Volumen pro Muskelgruppe bei ausreichender Erholung.',
    level: 'Fortgeschritten',
    minutes: 45,
    needs: [],
    sessions: [
      { key: 'U', name: 'Oberkörper', focus: 'upper', mode: 'standard' },
      { key: 'L', name: 'Unterkörper & Rumpf', focus: 'lower', mode: 'standard' },
    ],
    days: ['U', 'L', null, 'U', 'L', null, null],
  },
  {
    id: 'ppl-3',
    name: 'Push / Pull / Beine',
    description: 'Drücken, Ziehen und Beine an getrennten Tagen – klar strukturiert, gut kombinierbar mit Ausdauer.',
    level: 'Fortgeschritten',
    minutes: 45,
    needs: [],
    sessions: [
      { key: 'P', name: 'Push', focus: 'push', mode: 'standard' },
      { key: 'Z', name: 'Pull', focus: 'pull', mode: 'standard' },
      { key: 'L', name: 'Beine & Rumpf', focus: 'lower', mode: 'standard' },
    ],
    days: ['P', null, 'Z', null, 'L', null, null],
  },
  {
    id: 'pullup-builder',
    name: 'Klimmzug-Aufbau',
    description: 'Zwei Zug-Einheiten und eine Ganzkörper-Einheit pro Woche. Negative Klimmzüge, Rudern und Hängen bauen die Zugkraft schrittweise auf.',
    level: 'Alle',
    minutes: 35,
    needs: ['pullup-bar'],
    sessions: [
      { key: 'Z', name: 'Zug-Fokus', focus: 'pull', mode: 'standard' },
      { key: 'A', name: 'Ganzkörper', focus: 'full', mode: 'standard' },
    ],
    days: ['Z', null, 'A', null, 'Z', null, null],
  },
  {
    id: 'skills-intro',
    name: 'Skill-Einstieg',
    description: 'Handstand-, L-Sitz- und Hebel-Vorstufen mit langen Pausen, dazu eine Kraft-Einheit. Technik vor Ermüdung.',
    level: 'Fortgeschritten',
    minutes: 45,
    needs: [],
    sessions: [
      { key: 'S', name: 'Skill-Training', focus: 'skills', mode: 'skill' },
      { key: 'A', name: 'Ganzkörper-Kraft', focus: 'full', mode: 'standard' },
    ],
    days: ['S', null, 'A', null, 'S', null, null],
  },
  {
    id: 'mobility-daily',
    name: 'Mobility 15',
    description: 'Fünfmal pro Woche 15 Minuten Beweglichkeit – gut nach der Arbeit oder an trainingsfreien Tagen.',
    level: 'Alle',
    minutes: 15,
    needs: [],
    sessions: [{ key: 'M', name: 'Mobility 15', focus: 'mobility', mode: 'mobility', minutes: 15 }],
    days: ['M', 'M', null, 'M', 'M', 'M', null],
  },
  {
    id: 'endurance-start',
    name: 'Ausdauer-Einstieg',
    description: 'Zwei Outdoor-Einheiten (Laufen, Rad oder MTB nach Wahl) und eine kurze Kraft-Einheit pro Woche.',
    level: 'Einsteiger',
    minutes: 35,
    needs: [],
    sessions: [
      { key: 'O', name: 'Outdoor-Ausdauer', focus: 'outdoor', mode: 'outdoor', minutes: 40 },
      { key: 'A', name: 'Kraft kurz', focus: 'full', mode: 'circuit', minutes: 25 },
    ],
    days: [null, 'O', null, 'A', null, 'O', null],
  },
];

export const programById = (id: string) => PROGRAMS.find((p) => p.id === id);
