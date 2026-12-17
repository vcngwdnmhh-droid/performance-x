import type { Exercise } from '@/validation/training';
import { DIPS, PIKE, PIKE_HOLD, PUSH_UPS, SCAPULA_PUSH, TRICEPS_ISO } from './push';
import { BICEPS, GRIP, HANG, PULL_UPS, REAR_DELT, ROWS, SCAPULA_PULL, WEIGHTED_ROWS } from './pull';
import { CALVES, HINGE, HIP_STABILITY, SINGLE_LEG, SQUATS } from './legs';
import { ANTI_ROTATION, ARCH, CRUNCH, HANGING_CORE, HOLLOW, L_SIT, MOUNTAIN, PLANKS, SIDE_PLANKS } from './core';
import { BACK_LEVER, CHEST_WEIGHTED, ELBOW_LEVER, FRONT_LEVER, HANDSTAND, MUSCLE_UP, PLANCHE, SHOULDER_WEIGHTED } from './skills';
import { BALANCE, MOBILITY_DRILLS, STRETCHES } from './mobility';
import { CARDIO, OUTDOOR } from './endurance';
import { ATHLETIC, FULL_BODY, ISOMETRIC_LEGS } from './athletic';

/** The built-in exercise library (read-only, ships with the app). */
export const BUILTIN_EXERCISES: readonly Exercise[] = [
  ...PUSH_UPS, ...SCAPULA_PUSH, ...PIKE, ...PIKE_HOLD, ...DIPS, ...TRICEPS_ISO,
  ...PULL_UPS, ...HANG, ...SCAPULA_PULL, ...ROWS, ...WEIGHTED_ROWS, ...REAR_DELT, ...BICEPS, ...GRIP,
  ...SQUATS, ...SINGLE_LEG, ...HINGE, ...CALVES, ...HIP_STABILITY, ...ISOMETRIC_LEGS,
  ...PLANKS, ...SIDE_PLANKS, ...HOLLOW, ...ARCH, ...ANTI_ROTATION, ...CRUNCH, ...HANGING_CORE, ...L_SIT, ...MOUNTAIN, ...FULL_BODY,
  ...HANDSTAND, ...PLANCHE, ...FRONT_LEVER, ...BACK_LEVER, ...MUSCLE_UP, ...ELBOW_LEVER, ...SHOULDER_WEIGHTED, ...CHEST_WEIGHTED,
  ...STRETCHES, ...MOBILITY_DRILLS, ...BALANCE,
  ...CARDIO, ...OUTDOOR, ...ATHLETIC,
];
