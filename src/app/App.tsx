import { lazy, Suspense, useEffect } from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { hideSplash } from './splash';
import { HashRouter, Route, Routes } from 'react-router';
import { useProfile, useSettings } from '@/db/hooks';
import { ToastProvider } from '@/ui/Toast';
import { AppShell } from './AppShell';
import { UpdatePrompt } from './UpdatePrompt';
import { GpsIndicator } from '@/modules/performance/ui/GpsIndicator';
import { useApplyAppearance } from './useApplyAppearance';
import { Dashboard } from '@/modules/dashboard/Dashboard';
import { PlannedPage } from '@/modules/planned/PlannedPage';
import { ButtonLink } from '@/ui/Button';
import { PageHeader } from '@/ui/PageHeader';

// Secondary pages are code-split; the dashboard stays in the main bundle for a fast start.
const Onboarding = lazy(() => import('@/modules/onboarding/Onboarding').then((m) => ({ default: m.Onboarding })));
const ProfilePage = lazy(() => import('@/modules/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('@/modules/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const DataPage = lazy(() => import('@/modules/settings/DataPage').then((m) => ({ default: m.DataPage })));
const InfoPage = lazy(() => import('@/modules/settings/InfoPage').then((m) => ({ default: m.InfoPage })));
const TrainingHome = lazy(() => import('@/modules/training/ui/TrainingHome').then((m) => ({ default: m.TrainingHome })));
const LiveSession = lazy(() => import('@/modules/training/ui/LiveSession').then((m) => ({ default: m.LiveSession })));
const HistoryPage = lazy(() => import('@/modules/training/ui/History').then((m) => ({ default: m.HistoryPage })));
const SessionDetail = lazy(() => import('@/modules/training/ui/History').then((m) => ({ default: m.SessionDetail })));
const LogSessionPage = lazy(() => import('@/modules/training/ui/History').then((m) => ({ default: m.LogSessionPage })));
const CalendarPage = lazy(() => import('@/modules/training/ui/CalendarPage').then((m) => ({ default: m.CalendarPage })));
const TemplatesPage = lazy(() => import('@/modules/training/ui/Templates').then((m) => ({ default: m.TemplatesPage })));
const TemplateEditor = lazy(() => import('@/modules/training/ui/Templates').then((m) => ({ default: m.TemplateEditor })));
const ProgramsPage = lazy(() => import('@/modules/training/ui/ProgramsGenerator').then((m) => ({ default: m.ProgramsPage })));
const GeneratorPage = lazy(() => import('@/modules/training/ui/ProgramsGenerator').then((m) => ({ default: m.GeneratorPage })));
const TestsPage = lazy(() => import('@/modules/training/ui/ProgramsGenerator').then((m) => ({ default: m.TestsPage })));
const LibraryPage = lazy(() => import('@/modules/exercises/pages').then((m) => ({ default: m.LibraryPage })));
const ExercisePage = lazy(() => import('@/modules/exercises/pages').then((m) => ({ default: m.ExercisePage })));
const ExerciseEditorPage = lazy(() => import('@/modules/exercises/pages').then((m) => ({ default: m.ExerciseEditorPage })));
const AnalysePage = lazy(() => import('@/modules/performance/ui/AnalysePage').then((m) => ({ default: m.AnalysePage })));
const RecordsPage = lazy(() => import('@/modules/performance/ui/RecordsGoals').then((m) => ({ default: m.RecordsPage })));
const GoalsPage = lazy(() => import('@/modules/performance/ui/RecordsGoals').then((m) => ({ default: m.GoalsPage })));
const WrappedPage = lazy(() => import('@/modules/performance/ui/WrappedPage').then((m) => ({ default: m.WrappedPage })));
const TracksPage = lazy(() => import('@/modules/performance/ui/TracksPages').then((m) => ({ default: m.TracksPage })));
const TrackDetailPage = lazy(() => import('@/modules/performance/ui/TracksPages').then((m) => ({ default: m.TrackDetailPage })));
const ExportPage = lazy(() => import('@/modules/performance/ui/ExportPages').then((m) => ({ default: m.ExportPage })));
const ReportPage = lazy(() => import('@/modules/performance/ui/ExportPages').then((m) => ({ default: m.ReportPage })));
const RpgHome = lazy(() => import('@/modules/rpg/ui/RpgHome').then((m) => ({ default: m.RpgHome })));
const MissionsPage = lazy(() => import('@/modules/rpg/ui/MissionsAchievements').then((m) => ({ default: m.MissionsPage })));
const AchievementsPage = lazy(() => import('@/modules/rpg/ui/MissionsAchievements').then((m) => ({ default: m.AchievementsPage })));
const SkillTreePage = lazy(() => import('@/modules/rpg/ui/SkillTreePage').then((m) => ({ default: m.SkillTreePage })));
const CharacterEditor = lazy(() => import('@/modules/rpg/ui/CharacterEditor').then((m) => ({ default: m.CharacterEditor })));
const HealthHome = lazy(() => import('@/modules/health/ui/HealthHome').then((m) => ({ default: m.HealthHome })));
const SleepPage = lazy(() => import('@/modules/health/ui/SleepDiary').then((m) => ({ default: m.SleepPage })));
const DiaryPage = lazy(() => import('@/modules/health/ui/SleepDiary').then((m) => ({ default: m.DiaryPage })));
const HealthImportPage = lazy(() => import('@/modules/health/ui/ImportPage').then((m) => ({ default: m.ImportPage })));
const LabPage = lazy(() => import('@/modules/health/ui/LabReport').then((m) => ({ default: m.LabPage })));
const HealthReportPage = lazy(() => import('@/modules/health/ui/LabReport').then((m) => ({ default: m.HealthReportPage })));
const NutritionHome = lazy(() => import('@/modules/nutrition/ui/NutritionHome').then((m) => ({ default: m.NutritionHome })));
const FoodPrefsPage = lazy(() => import('@/modules/nutrition/ui/NutritionHome').then((m) => ({ default: m.FoodPrefsPage })));
const RecipesPage = lazy(() => import('@/modules/nutrition/ui/Recipes').then((m) => ({ default: m.RecipesPage })));
const RecipePage = lazy(() => import('@/modules/nutrition/ui/Recipes').then((m) => ({ default: m.RecipePage })));
const RecipeEditorPage = lazy(() => import('@/modules/nutrition/ui/RecipeEditor').then((m) => ({ default: m.RecipeEditorPage })));
const RecipeGeneratorPage = lazy(() => import('@/modules/nutrition/ui/GeneratorCooking').then((m) => ({ default: m.RecipeGeneratorPage })));
const CookingPage = lazy(() => import('@/modules/nutrition/ui/GeneratorCooking').then((m) => ({ default: m.CookingPage })));
const MealPlanPage = lazy(() => import('@/modules/nutrition/ui/PlanShopping').then((m) => ({ default: m.MealPlanPage })));
const ShoppingPage = lazy(() => import('@/modules/nutrition/ui/PlanShopping').then((m) => ({ default: m.ShoppingPage })));
const ScanPage = lazy(() => import('@/modules/nutrition/ui/Products').then((m) => ({ default: m.ScanPage })));
const ProductPage = lazy(() => import('@/modules/nutrition/ui/Products').then((m) => ({ default: m.ProductPage })));
const ProductEditorPage = lazy(() => import('@/modules/nutrition/ui/Products').then((m) => ({ default: m.ProductEditorPage })));
const AnatomyPage = lazy(() => import('@/modules/bodylab/ui/BodyLab').then((m) => ({ default: m.AnatomyPage })));
const MuscleMapPage = lazy(() => import('@/modules/bodylab/ui/BodyLab').then((m) => ({ default: m.MuscleMapPage })));
const MotionListPage = lazy(() => import('@/modules/bodylab/ui/MotionPages').then((m) => ({ default: m.MotionListPage })));
const TechniquePage = lazy(() => import('@/modules/bodylab/ui/Technique').then((m) => ({ default: m.TechniquePage })));
const ComparePage = lazy(() => import('@/modules/bodylab/ui/Technique').then((m) => ({ default: m.ComparePage })));
const XpSync = lazy(() => import('@/modules/rpg/ui/XpSync'));
const AreasPage = lazy(() => import('@/modules/menu/AreasPage').then((m) => ({ default: m.AreasPage })));

function NotFound() {
  return (
    <div>
      <PageHeader eyebrow="404" title="Seite nicht gefunden">
        Diese Adresse gibt es in PERFORMANCE X nicht.
      </PageHeader>
      <ButtonLink to="/" icon="home">
        Zum Dashboard
      </ButtonLink>
    </div>
  );
}

function PageFallback() {
  return <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
}

function AppRoutes() {
  return (
    <AppShell>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/training" element={<TrainingHome />} />
          <Route path="/training/live" element={<LiveSession />} />
          <Route path="/training/verlauf" element={<HistoryPage />} />
          <Route path="/training/nachtrag" element={<LogSessionPage />} />
          <Route path="/training/einheit/:id" element={<SessionDetail />} />
          <Route path="/training/kalender" element={<CalendarPage />} />
          <Route path="/training/vorlagen" element={<TemplatesPage />} />
          <Route path="/training/vorlagen/:id" element={<TemplateEditor />} />
          <Route path="/training/programme" element={<ProgramsPage />} />
          <Route path="/training/generator" element={<GeneratorPage />} />
          <Route path="/training/tests" element={<TestsPage />} />
          <Route path="/uebungen" element={<LibraryPage />} />
          <Route path="/uebungen/neu" element={<ExerciseEditorPage />} />
          <Route path="/uebungen/:id" element={<ExercisePage />} />
          <Route path="/uebungen/:id/bearbeiten" element={<ExerciseEditorPage />} />
          <Route path="/coach" element={<PlannedPage moduleId="coach" />} />
          <Route path="/analyse" element={<AnalysePage />} />
          <Route path="/analyse/rekorde" element={<RecordsPage />} />
          <Route path="/analyse/ziele" element={<GoalsPage />} />
          <Route path="/analyse/rueckblick" element={<WrappedPage />} />
          <Route path="/analyse/strecken" element={<TracksPage />} />
          <Route path="/analyse/strecken/:id" element={<TrackDetailPage />} />
          <Route path="/analyse/export" element={<ExportPage />} />
          <Route path="/analyse/bericht" element={<ReportPage />} />
          <Route path="/gesundheit" element={<HealthHome />} />
          <Route path="/gesundheit/schlaf" element={<SleepPage />} />
          <Route path="/gesundheit/tagebuch" element={<DiaryPage />} />
          <Route path="/gesundheit/import" element={<HealthImportPage />} />
          <Route path="/gesundheit/labor" element={<LabPage />} />
          <Route path="/gesundheit/bericht" element={<HealthReportPage />} />
          <Route path="/ernaehrung" element={<NutritionHome />} />
          <Route path="/ernaehrung/vorlieben" element={<FoodPrefsPage />} />
          <Route path="/ernaehrung/rezepte" element={<RecipesPage />} />
          <Route path="/ernaehrung/rezepte/neu" element={<RecipeEditorPage />} />
          <Route path="/ernaehrung/rezepte/:id" element={<RecipePage />} />
          <Route path="/ernaehrung/rezepte/:id/bearbeiten" element={<RecipeEditorPage />} />
          <Route path="/ernaehrung/rezepte/:id/kochen" element={<CookingPage />} />
          <Route path="/ernaehrung/generator" element={<RecipeGeneratorPage />} />
          <Route path="/ernaehrung/plan" element={<MealPlanPage />} />
          <Route path="/ernaehrung/einkauf" element={<ShoppingPage />} />
          <Route path="/ernaehrung/scan" element={<ScanPage />} />
          <Route path="/ernaehrung/produkte/neu" element={<ProductEditorPage />} />
          <Route path="/ernaehrung/produkte/:id" element={<ProductPage />} />
          <Route path="/bodylab" element={<AnatomyPage />} />
          <Route path="/bodylab/muskelkarte" element={<MuscleMapPage />} />
          <Route path="/bodylab/animationen" element={<MotionListPage />} />
          <Route path="/bodylab/technik" element={<TechniquePage />} />
          <Route path="/bodylab/technik/vergleich" element={<ComparePage />} />
          <Route path="/rpg" element={<RpgHome />} />
          <Route path="/rpg/missionen" element={<MissionsPage />} />
          <Route path="/rpg/erfolge" element={<AchievementsPage />} />
          <Route path="/rpg/skills" element={<SkillTreePage />} />
          <Route path="/rpg/charakter" element={<CharacterEditor />} />
          <Route path="/profil" element={<ProfilePage />} />
          <Route path="/einstellungen" element={<SettingsPage />} />
          <Route path="/einstellungen/daten" element={<DataPage />} />
          <Route path="/info" element={<InfoPage />} />
          <Route path="/bereiche" element={<AreasPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

/** Decides between onboarding and the app once the local profile has loaded. */
function Gate() {
  const profile = useProfile();
  const settings = useSettings();
  useApplyAppearance(settings);

  useEffect(() => {
    if (profile !== undefined) hideSplash();
  }, [profile]);

  if (profile === undefined) return null; // splash screen (index.html) stays visible
  return (
    <Suspense fallback={null}>
      {profile === null ? <Onboarding /> : <AppRoutes />}
      <UpdatePrompt />
      {profile !== null && <GpsIndicator />}
      {profile !== null && <XpSync />}
    </Suspense>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <HashRouter>
          <Gate />
        </HashRouter>
      </ToastProvider>
    </ErrorBoundary>
  );
}
