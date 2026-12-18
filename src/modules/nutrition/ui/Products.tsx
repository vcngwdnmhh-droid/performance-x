import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { formatDateTime } from '@/core/dates';
import { useFoodPrefs, useProduct, useProducts, useRecipeFavorites } from '@/db/nutritionHooks';
import { useRecipes } from '@/db/recipeHooks';
import { addToShopping, cacheProduct, deleteProduct, findProductByBarcode, saveOwnProduct, setProductFavorite } from '@/db/nutritionRepository';
import { ALLERGENS, allergenLabel, emptyNutrition, NUTRIENTS, type AllergenId, type FoodPrefs, type NutritionFacts, type Product } from '@/validation/nutrition';
import { Button, ButtonLink } from '@/ui/Button';
import { Badge, Card, CardHeader, EmptyState } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { ChipGroup, NumberField, Segmented, TextField, toggleIn } from '@/ui/Form';
import { PageHeader } from '@/ui/PageHeader';
import { useToast } from '@/ui/Toast';
import { detectAllergens, matchByIngredients, normalizeBarcode } from '../logic';
import { fetchProduct, OffError, searchProducts, type OffHit } from '../off';
import { parseIngredients, parseNutrition } from '../ocrParse';
import { BarcodeReader, imageDataOf, recognizeText, ScanError } from '../scan';
import { Loading, OffAttribution, RecipeRow, TextArea } from './common';

const messageOf = (e: unknown, fallback: string) => (e instanceof OffError || e instanceof ScanError ? e.message : fallback);
const fileClass = 'block w-full text-sm text-muted file:mr-3 file:min-h-11 file:rounded-xl file:border-0 file:bg-surface-2 file:px-4 file:font-semibold file:text-text';

/* ───────────── Scanner & search ───────────── */

export function ScanPage() {
  const products = useProducts();
  const toast = useToast();
  const navigate = useNavigate();
  const [camera, setCamera] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState<string | null>(null);

  const lookup = async (raw: string) => {
    setError(null);
    setMissing(null);
    const barcode = normalizeBarcode(raw);
    if (!barcode) {
      setError('Das ist kein gültiger Barcode. Er hat 8, 12 oder 13 Ziffern – prüfe, ob eine Ziffer vertauscht ist.');
      return;
    }
    setCode(barcode);
    setBusy(true);
    try {
      const local = await findProductByBarcode(barcode);
      const product = local ?? (await cacheProduct(await fetchProduct(barcode)));
      navigate(`/ernaehrung/produkte/${product.id}`);
    } catch (e) {
      setError(messageOf(e, 'Die Abfrage ist fehlgeschlagen.'));
      if (e instanceof OffError && e.kind !== 'rate-limit') setMissing(barcode);
    } finally {
      setBusy(false);
    }
  };

  const fromPhoto = async (file: File) => {
    setError(null);
    setBusy(true);
    const reader = new BarcodeReader();
    try {
      const found = await reader.read(await imageDataOf(file));
      if (found) await lookup(found);
      else setError('Auf dem Foto wurde kein Barcode gefunden. Versuch es näher und ohne Spiegelung, oder tippe die Ziffern ein.');
    } catch (e) {
      setError(messageOf(e, 'Das Foto konnte nicht ausgewertet werden.'));
    } finally {
      reader.close();
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Ernährung" title="Produkte & Scanner">
        Zutaten, Allergene und Nährwertangaben eines Produkts nachsehen. Ohne Bewertung in „gut“ oder „schlecht“.
      </PageHeader>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex min-w-0 flex-col gap-4">
          <CardHeader icon="search" title="Barcode" />
          {camera ? (
            <CameraScanner
              onCode={(c) => {
                setCamera(false);
                void lookup(c);
              }}
              onClose={() => setCamera(false)}
            />
          ) : (
            <Button icon="image" onClick={() => setCamera(true)} disabled={busy}>
              Mit der Kamera scannen
            </Button>
          )}
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void lookup(code);
            }}
          >
            <div className="min-w-0 flex-1">
              <TextField label="Barcode eintippen" value={code} onChange={setCode} maxLength={20} />
            </div>
            <Button type="submit" variant="secondary" disabled={busy || !code.trim()}>
              {busy ? 'Suche …' : 'Suchen'}
            </Button>
          </form>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Foto eines Barcodes
            <input
              type="file"
              accept="image/*"
              className={fileClass}
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void fromPhoto(f);
              }}
            />
          </label>
          {error && (
            <div className="rounded-xl bg-warning/10 p-3 text-sm" role="alert">
              <p>{error}</p>
              {missing && (
                <ButtonLink to={`/ernaehrung/produkte/neu?barcode=${missing}`} icon="plus" className="mt-3">
                  Produkt selbst anlegen
                </ButtonLink>
              )}
            </div>
          )}
          <p className="text-xs text-faint">Kamerabild und Fotos bleiben auf dem Gerät. Nur die Ziffern des Barcodes gehen an Open Food Facts, und nur wenn das Produkt hier noch nicht gespeichert ist.</p>
        </Card>
        <ProductSearch onPick={(b) => void lookup(b)} busy={busy} />
        <MealWithoutPhoto />
        <Card className="min-w-0">
          <CardHeader icon="edit" title="Etikett lesen oder eigenes Produkt" />
          <p className="text-sm text-muted">Fotografiere Zutatenliste oder Nährwerttabelle. Der Text wird auf dem Gerät erkannt, du korrigierst ihn und speicherst das Produkt selbst.</p>
          <ButtonLink to="/ernaehrung/produkte/neu" icon="plus" className="mt-4">
            Eigenes Produkt anlegen
          </ButtonLink>
        </Card>
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader icon="history" title="Gespeicherte Produkte" meta="Auch offline verfügbar" />
          {!products ? (
            <Loading />
          ) : products.length === 0 ? (
            <EmptyState icon="food" title="Noch keine Produkte">
              Nachgeschlagene und eigene Produkte erscheinen hier.
            </EmptyState>
          ) : (
            <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {[...products]
                .sort((a, b) => Number(b.favorite) - Number(a.favorite))
                .map((p) => (
                  <li key={p.id} className="min-w-0">
                    <Link to={`/ernaehrung/produkte/${p.id}`} className="flex min-h-12 items-center gap-2 rounded-xl bg-bg/40 px-3 py-2 text-sm hover:bg-surface-2">
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium break-words">{p.name}</span>
                        <span className="block text-xs text-faint">{[p.brand, p.quantity].filter(Boolean).join(' · ')}</span>
                      </span>
                      {p.favorite && <Badge>Favorit</Badge>}
                      {p.source === 'own' && <Badge tone="muted">eigenes</Badge>}
                    </Link>
                  </li>
                ))}
            </ul>
          )}
          {products && products.some((p) => p.source === 'off') && (
            <Button variant="ghost" icon="trash" className="mt-3" onClick={() => void clearCache(products).then((n) => toast(`${n} Produkte entfernt.`, 'info'))}>
              Nachgeschlagene ohne Favorit und Notiz entfernen
            </Button>
          )}
        </Card>
      </div>
      <div className="mt-4">
        <OffAttribution />
      </div>
    </div>
  );
}

async function clearCache(products: readonly Product[]): Promise<number> {
  const list = products.filter((p) => p.source === 'off' && !p.favorite && !p.note);
  for (const p of list) await deleteProduct(p.id);
  return list.length;
}

function CameraScanner({ onCode, onClose }: { onCode: (code: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const found = useRef(onCode);
  const [status, setStatus] = useState<'starting' | 'running' | string>('starting');
  useEffect(() => {
    found.current = onCode;
  }, [onCode]);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer = 0;
    let stopped = false;
    const reader = new BarcodeReader();
    const canvas = document.createElement('canvas');
    const el = video.current;

    const tick = async () => {
      if (stopped || !el) return;
      if (el.videoWidth && document.visibilityState === 'visible') {
        const f = Math.min(1, 1280 / el.videoWidth);
        canvas.width = Math.round(el.videoWidth * f);
        canvas.height = Math.round(el.videoHeight * f);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
          try {
            const code = await reader.read(ctx.getImageData(0, 0, canvas.width, canvas.height));
            if (stopped) return;
            if (code) {
              found.current(code);
              return;
            }
          } catch (e) {
            if (!stopped) setStatus(messageOf(e, 'Der Scanner ist ausgefallen.'));
            return;
          }
        }
      }
      timer = window.setTimeout(() => void tick(), 180);
    };

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('Dieser Browser gibt die Kamera nicht frei. Nutze ein Foto oder tippe die Ziffern ein.');
        return;
      }
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
        if (stopped || !el) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        el.srcObject = s;
        await el.play();
        setStatus('running');
        void tick();
      } catch (e) {
        if (stopped) return;
        const denied = e instanceof DOMException && e.name === 'NotAllowedError';
        setStatus(denied ? 'Die Kamera ist nicht erlaubt. Du kannst sie in den Einstellungen des Handys freigeben, ein Foto wählen oder die Ziffern eintippen.' : 'Es wurde keine nutzbare Kamera gefunden. Wähle ein Foto oder tippe die Ziffern ein.');
      }
    };
    void start();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      if (el) el.srcObject = null;
      reader.close();
    };
  }, []);

  const failed = status !== 'starting' && status !== 'running';
  return (
    <div className="flex flex-col gap-3">
      <div className={`relative overflow-hidden rounded-2xl bg-black ${failed ? 'hidden' : ''}`}>
        <video ref={video} muted playsInline className="aspect-video w-full object-cover" aria-label="Kamerabild" />
        <div className="pointer-events-none absolute inset-x-8 top-1/2 h-20 -translate-y-1/2 rounded-xl border-2 border-accent-2/80" aria-hidden="true" />
      </div>
      <p className={failed ? 'rounded-xl bg-warning/10 p-3 text-sm' : 'text-sm text-muted'} role="status">
        {status === 'starting' ? 'Kamera startet …' : status === 'running' ? 'Halte den Barcode in den Rahmen.' : status}
      </p>
      <Button variant="secondary" icon="close" onClick={onClose}>
        Kamera schließen
      </Button>
    </div>
  );
}

function ProductSearch({ onPick, busy }: { onPick: (barcode: string) => void; busy: boolean }) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [hits, setHits] = useState<OffHit[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setLoading(true);
    setError(null);
    setHits(null);
    try {
      setHits(await searchProducts(query));
    } catch (e) {
      setError(messageOf(e, 'Die Suche ist fehlgeschlagen.'));
    } finally {
      setLoading(false);
    }
  };
  return (
    <Card className="min-w-0">
      <CardHeader icon="food" title="Produkt suchen" meta="Online bei Open Food Facts" />
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <div className="min-w-0 flex-1">
          <TextField label="Produktname" value={query} onChange={setQuery} maxLength={80} placeholder="z. B. Haferflocken" />
        </div>
        <Button type="submit" variant="secondary" disabled={loading || query.trim().length < 2}>
          {loading ? 'Suche …' : 'Finden'}
        </Button>
      </form>
      <div aria-live="polite" className="mt-3">
        {error && <p className="rounded-xl bg-warning/10 p-3 text-sm">{error}</p>}
        {hits && hits.length === 0 && <p className="text-sm text-muted">Keine Treffer.</p>}
        {hits && hits.length > 0 && (
          <ul className="flex max-h-96 flex-col gap-1.5 overflow-y-auto">
            {hits.map((h) => (
              <li key={h.barcode}>
                <button type="button" disabled={busy} onClick={() => onPick(h.barcode)} className="flex min-h-12 w-full flex-col justify-center rounded-xl bg-bg/40 px-3 py-2 text-left text-sm hover:bg-surface-2 disabled:opacity-50">
                  <span className="font-medium break-words">{h.name}</span>
                  <span className="text-xs text-faint">{[h.brand, h.quantity, h.barcode].filter(Boolean).join(' · ')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-3 text-xs text-faint">Gesendet wird nur der eingetippte Produktname, sobald du auf „Finden“ tippst.</p>
    </Card>
  );
}

/** Manual alternative to the AI meal scanner (V8). */
function MealWithoutPhoto() {
  const recipes = useRecipes();
  const favorites = useRecipeFavorites();
  const prefs = useFoodPrefs();
  const [text, setText] = useState('');
  const matches = recipes && text.trim().length > 1 ? matchByIngredients(recipes, text).slice(0, 5) : [];
  return (
    <Card className="min-w-0">
      <CardHeader icon="sparkle" title="Was ist das? Was kann ich daraus machen?" />
      <TextField label="Gericht oder Zutaten" value={text} onChange={setText} maxLength={200} placeholder="z. B. Reis, Paprika, Eier" hint="Mit Komma trennen. Sucht offline in deinem Kochbuch." />
      <div className="mt-3 flex flex-col gap-2" aria-live="polite">
        {text.trim().length > 1 && matches.length === 0 && <p className="text-sm text-muted">Kein passendes Rezept gefunden.</p>}
        {favorites && prefs !== undefined && matches.map((m) => <RecipeRow key={m.recipe.id} recipe={m.recipe} favorite={favorites.has(m.recipe.id)} prefs={prefs} hint={`Enthält: ${m.hits.join(', ')}`} />)}
      </div>
      <p className="mt-3 text-xs text-faint">Gerichte per Foto erkennen ist für V8 mit einer lokalen KI geplant. Bis dahin funktioniert die Suche von Hand.</p>
    </Card>
  );
}

/* ───────────── Product detail ───────────── */

export function ProductPage() {
  const { id = '' } = useParams();
  const product = useProduct(id);
  const prefs = useFoodPrefs();
  if (product === undefined || prefs === undefined) return <Loading />;
  if (product === null) {
    return (
      <div>
        <PageHeader eyebrow="Produkte" title="Produkt nicht gefunden" />
        <ButtonLink to="/ernaehrung/scan">Zu den Produkten</ButtonLink>
      </div>
    );
  }
  return <ProductView product={product} prefs={prefs} />;
}

const fmt = (v: number | null, unit: string) => (v === null ? 'nicht angegeben' : `${String(v).replace('.', ',')} ${unit}`);

function ProductView({ product: p, prefs }: { product: Product; prefs: FoodPrefs | null }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(false);
  // Declared allergens count first; the ingredient text is only an additional hint.
  const hinted = detectAllergens(p.ingredients).filter((a) => !p.allergens?.includes(a) && !p.traces.includes(a));
  const avoid = (prefs?.avoid ?? []).filter((a) => p.allergens?.includes(a) || p.traces.includes(a) || hinted.includes(a));
  const refresh = async () => {
    if (!p.barcode) return;
    setBusy(true);
    try {
      await cacheProduct(await fetchProduct(p.barcode));
      toast('Produktdaten aktualisiert.', 'success');
    } catch (e) {
      toast(messageOf(e, 'Aktualisieren fehlgeschlagen.'), 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <PageHeader eyebrow={p.source === 'own' ? 'Eigenes Produkt' : 'Open Food Facts'} title={p.name}>
        {[p.brand, p.quantity, p.barcode && `Barcode ${p.barcode}`].filter(Boolean).join(' · ')}
      </PageHeader>
      {avoid.length > 0 && (
        <p className="mb-4 rounded-xl bg-danger/10 p-3 text-sm text-danger" role="alert">
          Enthält möglicherweise etwas, das du meidest: {avoid.map(allergenLabel).join(', ')}.
        </p>
      )}
      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="secondary" icon="list" onClick={() => void addToShopping([{ name: p.name.slice(0, 100), amount: null, unit: '', from: '' }]).then((r) => toast(r.added ? 'Auf die Einkaufsliste gesetzt.' : 'Steht schon auf der Liste.', 'success'))}>
          Auf die Einkaufsliste
        </Button>
        <Button variant="ghost" icon="heart" aria-pressed={p.favorite} onClick={() => void setProductFavorite(p.id, !p.favorite)}>
          {p.favorite ? 'Favorit entfernen' : 'Als Favorit'}
        </Button>
        <ButtonLink to={`/ernaehrung/produkte/neu?aus=${encodeURIComponent(p.id)}`} variant="ghost" icon="edit">
          {p.source === 'own' ? 'Bearbeiten' : 'Als eigenes Produkt korrigieren'}
        </ButtonLink>
        {p.source === 'off' && (
          <Button variant="ghost" icon="history" disabled={busy} onClick={() => void refresh()}>
            {busy ? 'Lädt …' : 'Neu laden'}
          </Button>
        )}
        <Button variant="ghost" icon="trash" onClick={() => setDel(true)}>
          Löschen
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader icon="list" title="Zutaten" />
          <p className="text-sm break-words">{p.ingredients || <span className="text-muted">Nicht angegeben.</span>}</p>
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="shield" title="Allergene" />
          <dl className="flex flex-col gap-3 text-sm">
            <div>
              <dt className="text-xs text-faint">Enthält laut {p.source === 'own' ? 'deiner Eingabe' : 'Eintrag'}</dt>
              <dd className="mt-1">{p.allergens === null ? 'Keine Angabe – das heißt nicht, dass es frei von Allergenen ist.' : p.allergens.length === 0 ? 'Keine (von dir so eingetragen)' : p.allergens.map(allergenLabel).join(', ')}</dd>
            </div>
            {p.traces.length > 0 && (
              <div>
                <dt className="text-xs text-faint">Kann Spuren enthalten</dt>
                <dd className="mt-1">{p.traces.map(allergenLabel).join(', ')}</dd>
              </div>
            )}
            {hinted.length > 0 && (
              <div>
                <dt className="text-xs text-faint">Zusätzlich im Zutatentext erkannt (unsicher)</dt>
                <dd className="mt-1">{hinted.map(allergenLabel).join(', ')}</dd>
              </div>
            )}
          </dl>
          <p className="mt-3 text-xs text-warning">Verbindlich ist nur die Packung. Rezepturen ändern sich.</p>
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="info" title="Nährwertangaben" meta="Pro 100 g oder 100 ml, wie auf dem Etikett" />
          <dl className="flex flex-col text-sm">
            {NUTRIENTS.map((n) => (
              <div key={n.id} className={`flex justify-between gap-3 border-b border-line py-2 last:border-0 ${n.label.startsWith('davon') ? 'pl-4 text-muted' : ''}`}>
                <dt>{n.label}</dt>
                <dd className={p.nutrition[n.id] === null ? 'text-faint' : 'font-semibold'}>{fmt(p.nutrition[n.id], n.unit)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-faint">Nur zur Information. Du musst nichts zählen.</p>
        </Card>
        <Card className="min-w-0">
          <CardHeader icon="history" title="Quelle" />
          <p className="text-sm text-muted">
            {p.source === 'own' ? 'Von dir eingetragen' : 'Geladen'} am {formatDateTime(p.fetchedAt)}.
            {p.sourceUpdatedAt && ` Letzte Änderung bei Open Food Facts: ${formatDateTime(p.sourceUpdatedAt)}.`}
          </p>
          {p.note && <p className="mt-2 text-sm">Notiz: {p.note}</p>}
          {p.source === 'off' && (
            <div className="mt-3">
              <OffAttribution />
            </div>
          )}
        </Card>
      </div>
      <Dialog
        open={del}
        onClose={() => setDel(false)}
        title="Produkt löschen?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDel(false)}>
              Abbrechen
            </Button>
            <Button variant="danger" icon="trash" onClick={() => void deleteProduct(p.id).then(() => navigate('/ernaehrung/scan', { replace: true }))}>
              Löschen
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">{p.source === 'own' ? 'Deine Eingaben gehen verloren.' : 'Das Produkt kann jederzeit wieder nachgeschlagen werden.'}</p>
      </Dialog>
    </div>
  );
}

/* ───────────── Own product + label scanner ───────────── */

export function ProductEditorPage() {
  const [params] = useSearchParams();
  const from = params.get('aus') ?? '';
  const source = useProduct(from);
  if (source === undefined) return <Loading />;
  return <ProductEditor key={source?.id ?? 'neu'} source={source} barcode={normalizeBarcode(params.get('barcode') ?? '') ?? ''} />;
}

const DECLARED = [
  { id: 'unknown', label: 'Weiß ich nicht' },
  { id: 'none', label: 'Keine' },
  { id: 'some', label: 'Enthält' },
] as const;
type Declared = (typeof DECLARED)[number]['id'];
const allergenOptions = ALLERGENS.map((a) => ({ id: a.id, label: a.label }));

function ProductEditor({ source, barcode: initialBarcode }: { source: Product | null; barcode: string }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [name, setName] = useState(source?.name ?? '');
  const [brand, setBrand] = useState(source?.brand ?? '');
  const [quantity, setQuantity] = useState(source?.quantity ?? '');
  const [barcode, setBarcode] = useState(source?.barcode ?? initialBarcode);
  const [ingredients, setIngredients] = useState(source?.ingredients ?? '');
  const [declared, setDeclared] = useState<Declared>(!source || source.allergens === null ? 'unknown' : source.allergens.length ? 'some' : 'none');
  const [allergens, setAllergens] = useState<AllergenId[]>(source?.allergens ?? []);
  const [traces, setTraces] = useState<AllergenId[]>(source?.traces ?? []);
  const [nutrition, setNutrition] = useState<NutritionFacts>(source?.nutrition ?? emptyNutrition());
  const [note, setNote] = useState(source?.note ?? '');
  const code = barcode.trim() ? normalizeBarcode(barcode) : null;
  const badCode = barcode.trim() !== '' && code === null;
  const suggestions = detectAllergens(ingredients).filter((a) => !allergens.includes(a));

  const applyText = (text: string) => {
    const ing = parseIngredients(text);
    const facts = parseNutrition(text);
    const found = NUTRIENTS.filter((n) => facts[n.id] !== null);
    if (ing) setIngredients(ing);
    // Only recognised values are filled in; existing entries are kept otherwise.
    if (found.length) setNutrition({ ...nutrition, ...Object.fromEntries(found.map((n) => [n.id, facts[n.id]])) });
    if (!ing && !found.length) toast('Im Text wurden weder „Zutaten“ noch Nährwerte erkannt.', 'info');
    else toast(`Übernommen: ${[ing && 'Zutaten', found.length && `${found.length} Nährwerte`].filter(Boolean).join(' und ')}. Bitte prüfen.`, 'success');
  };
  const save = async () => {
    try {
      const id = await saveOwnProduct(
        { name, brand, quantity, barcode: code, ingredients, allergens: declared === 'unknown' ? null : declared === 'none' ? [] : allergens, traces, nutrition, note },
        source?.id ?? null,
      );
      toast('Produkt gespeichert.', 'success');
      navigate(`/ernaehrung/produkte/${id}`, { replace: true });
    } catch {
      toast('Speichern fehlgeschlagen. Bitte prüfe die Eingaben.', 'error');
    }
  };

  return (
    <div>
      <PageHeader eyebrow="Produkte" title={source?.source === 'own' ? 'Produkt bearbeiten' : 'Eigenes Produkt'}>
        {source?.source === 'off' ? 'Es entsteht eine eigene Version. Die Angaben werden nicht an Open Food Facts gesendet.' : 'Wird nur auf diesem Gerät gespeichert.'}
      </PageHeader>
      <div className="flex flex-col gap-4">
        <LabelScanner onApply={applyText} />
        <Card className="flex flex-col gap-4">
          <TextField label="Name des Produkts" value={name} onChange={setName} maxLength={200} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <TextField label="Marke (optional)" value={brand} onChange={setBrand} maxLength={200} />
            <TextField label="Packungsgröße (optional)" value={quantity} onChange={setQuantity} maxLength={80} placeholder="z. B. 500 g" />
            <TextField label="Barcode (optional)" value={barcode} onChange={setBarcode} maxLength={20} error={badCode ? 'Ungültiger Barcode – bitte Ziffern prüfen.' : undefined} />
          </div>
          <TextArea label="Zutaten (optional)" value={ingredients} onChange={setIngredients} rows={4} maxLength={5000} />
        </Card>
        <Card className="flex flex-col gap-4">
          <CardHeader icon="shield" title="Allergene laut Packung" />
          <Segmented label="Allergene laut Packung" options={DECLARED} value={declared} onChange={setDeclared} />
          {suggestions.length > 0 && (
            <div className="rounded-xl bg-bg/40 p-3 text-sm">
              <p>Im Zutatentext erkannt: {suggestions.map(allergenLabel).join(', ')}</p>
              <Button
                variant="ghost"
                icon="plus"
                onClick={() => {
                  setDeclared('some');
                  setAllergens([...allergens, ...suggestions]);
                }}
              >
                Übernehmen
              </Button>
            </div>
          )}
          {declared === 'some' && <ChipGroup label="Enthält" options={allergenOptions} selected={allergens} onToggle={(a) => setAllergens(toggleIn(allergens, a))} />}
          <ChipGroup label="Kann Spuren enthalten" options={allergenOptions} selected={traces} onToggle={(a) => setTraces(toggleIn(traces, a))} />
        </Card>
        <Card>
          <CardHeader icon="info" title="Nährwerte pro 100 g oder 100 ml" meta="Optional – leere Felder bleiben „nicht angegeben“" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {NUTRIENTS.map((n) => (
              <NumberField key={n.id} label={n.label} unit={n.unit} value={nutrition[n.id]} min={0} max={n.id === 'energyKcal' ? 950 : 100} decimals={2} onChange={(v) => setNutrition({ ...nutrition, [n.id]: v })} />
            ))}
          </div>
        </Card>
        <Card>
          <TextArea label="Notiz (optional)" value={note} onChange={setNote} rows={2} maxLength={500} />
        </Card>
        {declared === 'some' && allergens.length === 0 && <p className="text-sm text-warning">Wähle mindestens ein Allergen oder „Weiß ich nicht“.</p>}
        <div className="flex flex-wrap gap-2">
          <Button icon="check" disabled={!name.trim() || badCode || (declared === 'some' && allergens.length === 0)} onClick={() => void save()}>
            Produkt speichern
          </Button>
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Abbrechen
          </Button>
        </div>
      </div>
    </div>
  );
}

function LabelScanner({ onApply }: { onApply: (text: string) => void }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => () => ctrl.current?.abort(), []);
  const run = async (file: File) => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setError(null);
    setText(null);
    setProgress(0);
    try {
      const t = await recognizeText(file, setProgress, c.signal);
      if (c.signal.aborted) return;
      setText(t);
      if (!t) setError('Auf dem Foto wurde kein Text erkannt. Versuch es näher, gerade und bei gutem Licht.');
    } catch (e) {
      if (!c.signal.aborted) setError(messageOf(e, 'Die Texterkennung ist fehlgeschlagen.'));
    } finally {
      if (ctrl.current === c) setProgress(null);
    }
  };
  return (
    <Card>
      <CardHeader icon="image" title="Etikett lesen" meta="Texterkennung auf dem Gerät, ohne Upload" />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Foto von Zutaten oder Nährwerttabelle
        <input
          type="file"
          accept="image/*"
          className={fileClass}
          disabled={progress !== null}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void run(f);
          }}
        />
      </label>
      <p className="mt-2 text-xs text-faint">Nah und gerade fotografieren, möglichst nur die Liste oder Tabelle. Beim ersten Mal werden einmalig etwa 5 MB von der App-Adresse geladen. Das Foto wird nicht gespeichert.</p>
      {progress !== null && (
        <div className="mt-4">
          <p className="text-sm" role="status">
            {progress > 0 ? `Text wird erkannt: ${Math.round(progress * 100)} %` : 'Texterkennung wird vorbereitet …'}
          </p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
            <div className="h-full bg-accent transition-all" style={{ width: `${progress * 100}%` }} />
          </div>
          <Button
            variant="ghost"
            className="mt-2"
            onClick={() => {
              ctrl.current?.abort();
              ctrl.current = null;
              setProgress(null);
            }}
          >
            Abbrechen
          </Button>
        </div>
      )}
      {error && (
        <p className="mt-3 rounded-xl bg-warning/10 p-3 text-sm" role="alert">
          {error}
        </p>
      )}
      {text && (
        <div className="mt-4 flex flex-col gap-3">
          <TextArea label="Erkannter Text – bitte korrigieren" value={text} onChange={setText} rows={8} hint="Erkennung macht Fehler, zum Beispiel bei Kommas und Ziffern. Vergleiche mit der Packung." />
          <div>
            <Button variant="secondary" icon="check" onClick={() => onApply(text)}>
              In die Felder übernehmen
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
