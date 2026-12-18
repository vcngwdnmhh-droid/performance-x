import { z } from 'zod';

/**
 * Interface for the optional AI meal scanner (implementation: V8, local model
 * only). The result type deliberately has NO amounts, nutrients or allergens:
 * those must never be claimed from a photo. Output is untrusted → Zod, and the
 * user corrects and confirms it before anything is used.
 */
export const mealAnalysisSchema = z.object({
  description: z.string().max(500),
  /** Possible foods/ingredients, unconfirmed. */
  candidates: z.array(z.string().trim().min(1).max(60)).max(20),
});
export type MealAnalysis = z.infer<typeof mealAnalysisSchema>;

export interface MealAnalyzer {
  label: string;
  analyze(photo: Blob, signal: AbortSignal): Promise<MealAnalysis>;
}
