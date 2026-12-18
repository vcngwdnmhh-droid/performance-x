import type { Occasion, Recipe, RecipeDiet, Tool, Unit } from '@/validation/nutrition';

/**
 * Built-in recipes (own texts). IDs are stable – favourites and plans refer to
 * them. No calorie or nutrient claims: portions are normal household portions.
 */

type Ing = [key: string, name: string, amount: number | null, unit: Unit, alternative?: string];
type Step = [text: string, keys?: string, timerMin?: number];
interface Def {
  occ: Occasion[];
  diet: RecipeDiet;
  tools: Tool[];
  /** [preparation, cooking/resting] in minutes */
  min: [number, number];
  serves: number;
  keeps: number;
  freeze?: boolean;
}

const CREATED = '2026-12-18T00:00:00.000Z';

function r(id: string, title: string, description: string, d: Def, ingredients: Ing[], steps: Step[]): Recipe {
  return {
    id: `rb_${id}`,
    title,
    description,
    occasions: d.occ,
    diet: d.diet,
    tools: d.tools,
    servings: d.serves,
    prepMin: d.min[0],
    cookMin: d.min[1],
    ingredients: ingredients.map(([key, name, amount, unit, alternative = '']) => ({ id: key, name, amount, unit, alternative })),
    steps: steps.map(([text, keys = '', timerMin], i) => ({ id: `s${i + 1}`, text, timerMin: timerMin ?? null, ingredientIds: keys.split(' ').filter(Boolean) })),
    keepsDays: d.keeps,
    freezable: d.freeze ?? false,
    origin: 'builtin',
    createdAt: CREATED,
    updatedAt: CREATED,
    schemaVersion: 1,
  };
}

export const BUILTIN_RECIPES: readonly Recipe[] = [
  r('overnight-oats', 'Overnight Oats mit Beeren', 'Abends in fünf Minuten angerührt, morgens fertig – auch zum Mitnehmen im Glas.', { occ: ['breakfast', 'school', 'prep', 'pre'], diet: 'vegetarian', tools: ['cold'], min: [5, 240], serves: 1, keeps: 3 },
    [['oats', 'Haferflocken', 70, 'g'], ['milk', 'Milch', 150, 'ml', 'Haferdrink oder Sojadrink'], ['yog', 'Naturjoghurt', 100, 'g', 'Sojajoghurt'], ['berry', 'Beeren (frisch oder TK)', 100, 'g', 'Apfel oder Banane'], ['honey', 'Honig', 1, 'TL', 'Ahornsirup'], ['seed', 'Leinsamen', 1, 'EL', 'Chiasamen']],
    [['Haferflocken, Leinsamen, Milch und Joghurt in einem verschließbaren Glas verrühren.', 'oats seed milk yog'], ['Mindestens vier Stunden, am besten über Nacht, in den Kühlschrank stellen.', ''], ['Umrühren, bei Bedarf etwas Milch zugeben. Beeren und Honig darauf verteilen.', 'berry honey']]),
  r('porridge-banane', 'Warmer Bananen-Porridge', 'Sättigendes Frühstück, gut verträglich vor dem Training.', { occ: ['breakfast', 'pre'], diet: 'vegetarian', tools: ['pot'], min: [3, 6], serves: 1, keeps: 1 },
    [['oats', 'Zarte Haferflocken', 70, 'g'], ['milk', 'Milch', 250, 'ml', 'Haferdrink oder Wasser'], ['banana', 'Banane', 1, 'Stück'], ['cin', 'Zimt', 1, 'Prise'], ['nut', 'Walnüsse', 1, 'Handvoll', 'Sonnenblumenkerne']],
    [['Haferflocken und Milch in einen kleinen Topf geben und unter Rühren aufkochen.', 'oats milk'], ['Bei kleiner Hitze cremig köcheln lassen, dabei öfter umrühren.', '', 4], ['Banane in Scheiben schneiden. Die Hälfte unterrühren, den Rest mit Walnüssen und Zimt darauf geben.', 'banana nut cin']]),
  r('ruehrei-brot', 'Rührei mit Tomaten auf Vollkornbrot', 'Schnell, herzhaft und gut nach dem Training.', { occ: ['breakfast', 'dinner', 'post'], diet: 'vegetarian', tools: ['pan'], min: [5, 6], serves: 1, keeps: 0 },
    [['egg', 'Eier', 3, 'Stück', 'Naturtofu, zerbröselt'], ['bread', 'Vollkornbrot', 2, 'Scheiben'], ['tom', 'Kirschtomaten', 100, 'g', 'Paprika'], ['milk', 'Milch', 2, 'EL'], ['oil', 'Rapsöl', 1, 'TL'], ['chive', 'Schnittlauch', 1, 'EL'], ['salt', 'Salz und Pfeffer', null, '']],
    [['Tomaten halbieren. Eier mit Milch, Salz und Pfeffer verquirlen.', 'tom egg milk salt'], ['Öl in der Pfanne erhitzen und die Tomaten kurz anbraten.', 'oil tom', 2], ['Eier zugeben und bei mittlerer Hitze langsam zusammenschieben, bis sie vollständig gestockt sind.', 'egg', 3], ['Auf dem Brot anrichten und mit Schnittlauch bestreuen.', 'bread chive']]),
  r('joghurt-bowl', 'Joghurt-Bowl mit Obst und Müsli', 'Ohne Kochen, in fünf Minuten fertig.', { occ: ['breakfast', 'snack', 'post'], diet: 'vegetarian', tools: ['cold'], min: [5, 0], serves: 1, keeps: 0 },
    [['yog', 'Skyr', 250, 'g', 'Naturjoghurt oder Sojajoghurt'], ['muesli', 'Müsli ohne Zuckerzusatz', 60, 'g', 'Haferflocken'], ['fruit', 'Obst der Saison', 150, 'g'], ['nut', 'Mandeln', 1, 'EL', 'Kürbiskerne'], ['honey', 'Honig', 1, 'TL']],
    [['Obst waschen und klein schneiden.', 'fruit'], ['Skyr in eine Schüssel geben, Müsli, Obst und Mandeln darauf verteilen und mit Honig beträufeln.', 'yog muesli fruit nut honey']]),
  r('pfannkuchen-hafer', 'Hafer-Bananen-Pfannkuchen', 'Wenige Zutaten, schmeckt warm und kalt.', { occ: ['breakfast', 'snack'], diet: 'vegetarian', tools: ['pan'], min: [8, 15], serves: 2, keeps: 2, freeze: true },
    [['oats', 'Haferflocken', 120, 'g'], ['banana', 'Reife Banane', 2, 'Stück'], ['egg', 'Eier', 2, 'Stück'], ['milk', 'Milch', 120, 'ml', 'Haferdrink'], ['bp', 'Backpulver', 1, 'TL'], ['oil', 'Rapsöl', 1, 'EL'], ['fruit', 'Apfelmus', 4, 'EL', 'Beeren']],
    [['Haferflocken, Bananen, Eier, Milch und Backpulver fein pürieren oder die Bananen zerdrücken und alles verrühren. Kurz quellen lassen.', 'oats banana egg milk bp', 5], ['Etwas Öl in der Pfanne erhitzen. Kleine Pfannkuchen von beiden Seiten goldbraun backen.', 'oil', 3], ['Mit Apfelmus servieren.', 'fruit']]),
  r('huettenkaese-brot', 'Vollkornbrot mit Hüttenkäse und Gurke', 'Schneller Snack nach Feierabend oder Training.', { occ: ['snack', 'breakfast', 'post', 'school'], diet: 'vegetarian', tools: ['cold'], min: [5, 0], serves: 1, keeps: 0 },
    [['bread', 'Vollkornbrot', 2, 'Scheiben'], ['cheese', 'Hüttenkäse', 150, 'g', 'Hummus'], ['cuc', 'Gurke', 0.25, 'Stück', 'Tomate'], ['seed', 'Sonnenblumenkerne', 1, 'EL'], ['salt', 'Salz, Pfeffer und Kräuter', null, '']],
    [['Gurke in Scheiben schneiden.', 'cuc'], ['Brot mit Hüttenkäse bestreichen, Gurke und Kerne darauf geben und würzen.', 'bread cheese cuc seed salt']]),
  r('haehnchen-wrap', 'Hähnchen-Wrap mit Joghurtsoße', 'Lässt sich gut in Folie gewickelt mitnehmen – bis zum Essen kühl halten.', { occ: ['lunch', 'work', 'school', 'post'], diet: 'meat', tools: ['pan'], min: [12, 10], serves: 2, keeps: 1 },
    [['wrap', 'Vollkorn-Wraps', 4, 'Stück'], ['chick', 'Hähnchenbrust', 300, 'g', 'Räuchertofu'], ['salad', 'Salat', 2, 'Handvoll'], ['pep', 'Paprika', 1, 'Stück'], ['corn', 'Mais', 1, 'Dose'], ['yog', 'Naturjoghurt', 150, 'g', 'Sojajoghurt'], ['oil', 'Rapsöl', 1, 'EL'], ['spice', 'Paprikapulver', 2, 'TL'], ['salt', 'Salz und Pfeffer', null, '']],
    [['Hähnchen in Streifen schneiden, mit Paprikapulver, Salz und Pfeffer würzen. Brett, Messer und Hände danach heiß waschen.', 'chick spice salt'], ['Öl erhitzen und das Hähnchen rundum braten, bis es innen nicht mehr rosa ist.', 'oil chick', 8], ['Paprika in Streifen schneiden, Mais abtropfen lassen. Joghurt mit Salz und Pfeffer verrühren.', 'pep corn yog salt'], ['Wraps mit Joghurt bestreichen, belegen und fest einrollen. Zum Mitnehmen das Fleisch vorher abkühlen lassen.', 'wrap salad pep corn chick yog']]),
  r('hummus-wrap', 'Hummus-Wrap mit Gemüse', 'Vegan, ohne Kochen und werkstatttauglich.', { occ: ['lunch', 'work', 'school', 'snack'], diet: 'vegan', tools: ['cold'], min: [10, 0], serves: 1, keeps: 1 },
    [['wrap', 'Vollkorn-Wraps', 2, 'Stück'], ['hum', 'Hummus', 100, 'g'], ['car', 'Karotte', 1, 'Stück'], ['cuc', 'Gurke', 0.25, 'Stück'], ['salad', 'Salat', 1, 'Handvoll'], ['bean', 'Kichererbsen', 0.5, 'Dose', 'Falafel']],
    [['Karotte raspeln, Gurke in Streifen schneiden, Kichererbsen abspülen.', 'car cuc bean'], ['Wraps mit Hummus bestreichen, mit Gemüse und Kichererbsen belegen und einrollen.', 'wrap hum salad car cuc bean']]),
  r('nudelsalat', 'Bunter Nudelsalat mit Feta', 'Hält im Kühlschrank und passt in jede Brotdose.', { occ: ['lunch', 'work', 'school', 'prep'], diet: 'vegetarian', tools: ['pot'], min: [15, 12], serves: 4, keeps: 2 },
    [['pasta', 'Vollkornnudeln', 350, 'g'], ['feta', 'Feta', 200, 'g', 'Weiße Bohnen'], ['tom', 'Kirschtomaten', 250, 'g'], ['pep', 'Paprika', 1, 'Stück'], ['cuc', 'Gurke', 1, 'Stück'], ['corn', 'Mais', 1, 'Dose'], ['oil', 'Olivenöl', 4, 'EL'], ['vin', 'Apfelessig', 2, 'EL'], ['salt', 'Salz, Pfeffer und Kräuter', null, '']],
    [['Nudeln in Salzwasser nach Packungsangabe kochen, abgießen und kalt abspülen.', 'pasta salt', 10], ['Gemüse waschen und klein schneiden, Feta würfeln, Mais abtropfen lassen.', 'tom pep cuc corn feta'], ['Öl, Essig, Salz, Pfeffer und Kräuter verrühren und alles vermischen.', 'oil vin salt'], ['Für später sofort in saubere Dosen füllen und kühl stellen.', '']]),
  r('haehnchen-reis', 'Hähnchen-Reis-Pfanne mit Gemüse', 'Klassiker für Meal Prep und nach dem Training.', { occ: ['lunch', 'dinner', 'prep', 'post', 'work'], diet: 'meat', tools: ['pan', 'pot'], min: [15, 20], serves: 4, keeps: 2, freeze: true },
    [['rice', 'Naturreis', 320, 'g', 'Basmatireis'], ['chick', 'Hähnchenbrust', 500, 'g', 'Tofu oder Kichererbsen'], ['broc', 'Brokkoli', 400, 'g'], ['car', 'Karotte', 3, 'Stück'], ['pep', 'Paprika', 2, 'Stück'], ['soy', 'Sojasoße', 4, 'EL'], ['oil', 'Rapsöl', 2, 'EL'], ['ging', 'Ingwer, gerieben', 1, 'TL']],
    [['Reis nach Packungsangabe kochen.', 'rice', 20], ['Gemüse klein schneiden. Hähnchen separat würfeln und danach Brett und Messer heiß waschen.', 'broc car pep chick'], ['Hähnchen in heißem Öl braten, bis es innen nicht mehr rosa ist, dann herausnehmen.', 'oil chick', 7], ['Gemüse mit einem Schluck Wasser bissfest braten.', 'broc car pep', 6], ['Alles mit Ingwer und Sojasoße mischen. Reste flach in Dosen füllen und innerhalb von zwei Stunden kühlen.', 'soy ging']]),
  r('chili-sin-carne', 'Chili sin Carne', 'Großer Topf mit Bohnen – schmeckt am nächsten Tag noch besser.', { occ: ['dinner', 'lunch', 'prep', 'work'], diet: 'vegan', tools: ['pot'], min: [15, 30], serves: 4, keeps: 3, freeze: true },
    [['bean', 'Kidneybohnen', 2, 'Dose'], ['corn', 'Mais', 1, 'Dose'], ['tom', 'Stückige Tomaten', 2, 'Dose'], ['lent', 'Rote Linsen', 120, 'g'], ['onion', 'Zwiebel', 2, 'Stück'], ['garl', 'Knoblauch', 2, 'Zehe'], ['pep', 'Paprika', 2, 'Stück'], ['oil', 'Olivenöl', 2, 'EL'], ['spice', 'Chili, Kreuzkümmel und Paprikapulver', null, ''], ['rice', 'Reis', 280, 'g', 'Kartoffeln']],
    [['Zwiebeln, Knoblauch und Paprika würfeln und im Öl anbraten.', 'onion garl pep oil', 5], ['Gewürze kurz mitrösten. Tomaten, Linsen und 200 ml Wasser zugeben.', 'spice tom lent'], ['Zugedeckt köcheln lassen und ab und zu umrühren.', '', 15], ['Bohnen und Mais abspülen, zugeben und weiter köcheln lassen.', 'bean corn', 10], ['Währenddessen den Reis nach Packungsangabe kochen und dazu servieren.', 'rice', 15]]),
  r('bolognese-linsen', 'Linsen-Bolognese', 'Vegane Nudelsoße, die sich gut einfrieren lässt.', { occ: ['dinner', 'lunch', 'prep'], diet: 'vegan', tools: ['pot'], min: [12, 28], serves: 4, keeps: 3, freeze: true },
    [['lent', 'Rote Linsen', 220, 'g'], ['pasta', 'Vollkorn-Spaghetti', 400, 'g'], ['tom', 'Passierte Tomaten', 700, 'g'], ['car', 'Karotte', 2, 'Stück'], ['onion', 'Zwiebel', 1, 'Stück'], ['garl', 'Knoblauch', 2, 'Zehe'], ['paste', 'Tomatenmark', 2, 'EL'], ['oil', 'Olivenöl', 2, 'EL'], ['herb', 'Italienische Kräuter, Salz und Pfeffer', null, '']],
    [['Zwiebel, Knoblauch und Karotten fein würfeln und im Öl anbraten.', 'onion garl car oil', 5], ['Tomatenmark kurz mitrösten. Linsen, passierte Tomaten und 300 ml Wasser zugeben.', 'paste lent tom'], ['Bei kleiner Hitze köcheln lassen, bis die Linsen weich sind.', '', 18], ['Spaghetti nach Packungsangabe kochen.', 'pasta', 10], ['Soße mit Kräutern, Salz und Pfeffer abschmecken und servieren.', 'herb']]),
  r('thunfisch-nudeln', 'Tomaten-Nudeln mit Thunfisch', 'Fast alles aus dem Vorrat, in 20 Minuten auf dem Tisch.', { occ: ['dinner', 'lunch', 'post'], diet: 'fish', tools: ['pot', 'pan'], min: [5, 15], serves: 2, keeps: 1 },
    [['pasta', 'Vollkornnudeln', 220, 'g'], ['tuna', 'Thunfisch', 1, 'Dose', 'Weiße Bohnen'], ['tom', 'Stückige Tomaten', 1, 'Dose'], ['onion', 'Zwiebel', 1, 'Stück'], ['oil', 'Olivenöl', 1, 'EL'], ['salt', 'Salz, Pfeffer und Basilikum', null, '']],
    [['Nudeln nach Packungsangabe kochen.', 'pasta', 10], ['Zwiebel würfeln und im Öl glasig braten.', 'onion oil', 4], ['Tomaten zugeben und einkochen lassen.', 'tom', 6], ['Thunfisch abtropfen lassen, unterheben, würzen und mit den Nudeln mischen.', 'tuna pasta salt']]),
  r('ofenkartoffeln-quark', 'Ofenkartoffeln mit Kräuterquark', 'Wenig Arbeit, der Ofen macht den Rest.', { occ: ['dinner', 'lunch', 'post'], diet: 'vegetarian', tools: ['oven'], min: [12, 40], serves: 2, keeps: 1 },
    [['pot', 'Kartoffeln', 800, 'g'], ['quark', 'Magerquark', 400, 'g', 'Sojaquark'], ['milk', 'Milch', 3, 'EL'], ['oil', 'Olivenöl', 2, 'EL'], ['herb', 'Schnittlauch und Petersilie', 1, 'Bund'], ['cuc', 'Gurke', 0.5, 'Stück'], ['salt', 'Salz und Pfeffer', null, '']],
    [['Ofen auf 200 °C Ober-/Unterhitze vorheizen. Kartoffeln gründlich waschen und in Spalten schneiden.', 'pot'], ['Mit Öl und Salz mischen, auf ein Blech geben und goldbraun backen. Nach der Hälfte wenden.', 'oil salt pot', 40], ['Gurke fein würfeln, Kräuter hacken und mit Quark, Milch, Salz und Pfeffer verrühren.', 'cuc herb quark milk salt'], ['Kartoffeln mit dem Quark servieren. Vorsicht, das Blech ist heiß.', '']]),
  r('lachs-ofengemuese', 'Lachs mit Ofengemüse', 'Alles auf einem Blech.', { occ: ['dinner', 'post'], diet: 'fish', tools: ['oven'], min: [15, 35], serves: 2, keeps: 1 },
    [['sal', 'Lachsfilet', 300, 'g', 'Feta'], ['pot', 'Kartoffeln', 500, 'g'], ['zuc', 'Zucchini', 1, 'Stück'], ['car', 'Karotte', 3, 'Stück'], ['oil', 'Olivenöl', 2, 'EL'], ['lem', 'Zitrone', 0.5, 'Stück'], ['herb', 'Rosmarin, Salz und Pfeffer', null, '']],
    [['Ofen auf 200 °C Ober-/Unterhitze vorheizen. Gemüse in mundgerechte Stücke schneiden.', 'pot zuc car'], ['Gemüse mit Öl, Rosmarin, Salz und Pfeffer mischen und auf dem Blech vorbacken.', 'oil herb', 20], ['Lachs mit Zitrone beträufeln, auf das Gemüse legen und mitbacken, bis er sich leicht zerteilen lässt.', 'sal lem', 14]]),
  r('kichererbsen-curry', 'Kichererbsen-Curry mit Kokosmilch', 'Mild, cremig und vegan.', { occ: ['dinner', 'lunch', 'prep', 'work'], diet: 'vegan', tools: ['pot'], min: [12, 20], serves: 4, keeps: 3, freeze: true },
    [['chick', 'Kichererbsen', 2, 'Dose'], ['coco', 'Kokosmilch', 1, 'Dose'], ['tom', 'Stückige Tomaten', 1, 'Dose'], ['spin', 'Blattspinat (TK)', 300, 'g', 'Brokkoli'], ['onion', 'Zwiebel', 1, 'Stück'], ['garl', 'Knoblauch', 2, 'Zehe'], ['oil', 'Rapsöl', 1, 'EL'], ['curry', 'Currypulver', 2, 'EL'], ['rice', 'Reis', 300, 'g']],
    [['Reis nach Packungsangabe kochen.', 'rice', 15], ['Zwiebel und Knoblauch würfeln, im Öl anbraten und das Currypulver kurz mitrösten.', 'onion garl oil curry', 4], ['Tomaten, Kokosmilch und abgespülte Kichererbsen zugeben und köcheln lassen.', 'tom coco chick', 10], ['Spinat zugeben und erhitzen, bis er aufgetaut und heiß ist.', 'spin', 5]]),
  r('linsensuppe', 'Rote-Linsen-Suppe', 'Wärmt im Winter und passt in die Thermoskanne.', { occ: ['lunch', 'dinner', 'work', 'prep'], diet: 'vegan', tools: ['pot'], min: [10, 20], serves: 4, keeps: 3, freeze: true },
    [['lent', 'Rote Linsen', 250, 'g'], ['car', 'Karotte', 4, 'Stück'], ['pot', 'Kartoffeln', 300, 'g'], ['onion', 'Zwiebel', 1, 'Stück'], ['broth', 'Gemüsebrühe', 1200, 'ml'], ['oil', 'Rapsöl', 1, 'EL'], ['cumin', 'Kreuzkümmel', 1, 'TL'], ['lem', 'Zitronensaft', 1, 'EL']],
    [['Zwiebel, Karotten und Kartoffeln würfeln und im Öl anschwitzen.', 'onion car pot oil', 4], ['Linsen, Kreuzkümmel und Brühe zugeben und weich kochen.', 'lent cumin broth', 16], ['Nach Wunsch pürieren und mit Zitronensaft abschmecken. Für die Thermoskanne kochend heiß einfüllen.', 'lem']]),
  r('couscous-salat', 'Couscous-Salat mit Kichererbsen', 'Couscous muss nur quellen – kein Herd nötig, ein Wasserkocher reicht.', { occ: ['lunch', 'work', 'school', 'prep'], diet: 'vegan', tools: ['cold'], min: [15, 5], serves: 3, keeps: 2 },
    [['cous', 'Couscous', 250, 'g', 'Bulgur'], ['chick', 'Kichererbsen', 1, 'Dose'], ['tom', 'Tomate', 3, 'Stück'], ['cuc', 'Gurke', 1, 'Stück'], ['pars', 'Petersilie', 1, 'Bund'], ['oil', 'Olivenöl', 3, 'EL'], ['lem', 'Zitrone', 1, 'Stück'], ['salt', 'Salz und Pfeffer', null, '']],
    [['Couscous mit 300 ml kochendem Wasser übergießen und abgedeckt quellen lassen.', 'cous', 5], ['Gemüse und Petersilie klein schneiden, Kichererbsen abspülen.', 'tom cuc pars chick'], ['Couscous auflockern und mit Gemüse, Öl, Zitronensaft, Salz und Pfeffer mischen.', 'oil lem salt']]),
  r('gemuese-omelett', 'Gemüse-Omelett mit Käse', 'Gut, um Gemüse unterzubringen.', { occ: ['dinner', 'breakfast', 'post'], diet: 'vegetarian', tools: ['pan'], min: [8, 10], serves: 1, keeps: 0 },
    [['egg', 'Eier', 3, 'Stück'], ['pep', 'Paprika', 0.5, 'Stück'], ['mush', 'Champignons', 80, 'g'], ['cheese', 'Geriebener Käse', 30, 'g'], ['bread', 'Vollkornbrot', 2, 'Scheiben'], ['oil', 'Rapsöl', 1, 'TL'], ['salt', 'Salz und Pfeffer', null, '']],
    [['Paprika und Champignons klein schneiden und im Öl anbraten.', 'pep mush oil', 4], ['Eier verquirlen, würzen und darübergießen.', 'egg salt'], ['Käse darüberstreuen und zugedeckt stocken lassen, bis das Ei oben fest ist.', 'cheese', 5], ['Mit Brot servieren.', 'bread']]),
  r('hafer-dattel-kugeln', 'Hafer-Dattel-Kugeln', 'Snack für unterwegs oder eine Stunde vor dem Training.', { occ: ['snack', 'pre', 'school', 'work', 'prep'], diet: 'vegan', tools: ['cold'], min: [15, 30], serves: 4, keeps: 7, freeze: true },
    [['oats', 'Haferflocken', 150, 'g'], ['date', 'Datteln, entsteint', 150, 'g'], ['pb', 'Erdnussmus', 3, 'EL', 'Sonnenblumenkernmus'], ['coc', 'Kakaopulver', 1, 'EL'], ['water', 'Wasser', 2, 'EL']],
    [['Datteln mit dem Wasser fein pürieren oder sehr klein hacken und zerdrücken.', 'date water'], ['Haferflocken, Erdnussmus und Kakao unterkneten.', 'oats pb coc'], ['Zu etwa 16 Kugeln rollen und im Kühlschrank fest werden lassen.', '', 30]]),
  r('bananen-shake', 'Bananen-Hafer-Shake', 'Zum Trinken, wenn nach dem Training noch kein Hunger da ist.', { occ: ['snack', 'post', 'breakfast'], diet: 'vegetarian', tools: ['cold'], min: [5, 0], serves: 1, keeps: 0 },
    [['milk', 'Milch', 300, 'ml', 'Sojadrink'], ['banana', 'Banane', 1, 'Stück'], ['oats', 'Haferflocken', 40, 'g'], ['pb', 'Erdnussmus', 1, 'EL', 'Mandelmus']],
    [['Alle Zutaten in einem Mixer cremig pürieren und frisch trinken.', 'milk banana oats pb']]),
  r('ei-sandwich', 'Sandwich mit Ei und Salat', 'Für Werkstatt und Schule – kühl transportieren.', { occ: ['work', 'school', 'lunch'], diet: 'vegetarian', tools: ['pot'], min: [8, 10], serves: 1, keeps: 0 },
    [['bread', 'Vollkornbrot', 4, 'Scheiben'], ['egg', 'Eier', 2, 'Stück', 'Käse'], ['cream', 'Frischkäse', 2, 'EL', 'Hummus'], ['salad', 'Salat', 1, 'Handvoll'], ['tom', 'Tomate', 1, 'Stück'], ['salt', 'Salz und Pfeffer', null, '']],
    [['Eier in kochendem Wasser hart kochen.', 'egg', 10], ['Eier abschrecken, pellen und in Scheiben schneiden, Tomate ebenso.', 'egg tom'], ['Brot mit Frischkäse bestreichen, belegen, würzen und zusammenklappen.', 'bread cream salad egg tom salt']]),
  r('apfel-erdnuss', 'Apfelspalten mit Erdnussmus', 'In zwei Minuten fertig.', { occ: ['snack', 'pre', 'school'], diet: 'vegan', tools: ['cold'], min: [3, 0], serves: 1, keeps: 0 },
    [['apple', 'Apfel', 1, 'Stück', 'Banane'], ['pb', 'Erdnussmus', 2, 'EL', 'Sonnenblumenkernmus']],
    [['Apfel waschen, entkernen und in Spalten schneiden.', 'apple'], ['Mit Erdnussmus zum Dippen servieren.', 'pb']]),
  r('gebratener-reis', 'Gebratener Reis mit Ei', 'Macht aus gekühltem Reis vom Vortag eine Mahlzeit.', { occ: ['dinner', 'lunch', 'post'], diet: 'vegetarian', tools: ['pan'], min: [8, 10], serves: 2, keeps: 0 },
    [['rice', 'Gekochter Reis, gekühlt', 450, 'g'], ['egg', 'Eier', 3, 'Stück', 'Naturtofu'], ['pea', 'Erbsen (TK)', 150, 'g'], ['car', 'Karotte', 2, 'Stück'], ['onion', 'Frühlingszwiebel', 2, 'Stück'], ['soy', 'Sojasoße', 2, 'EL'], ['oil', 'Rapsöl', 2, 'EL']],
    [['Karotten fein würfeln, Frühlingszwiebeln in Ringe schneiden.', 'car onion'], ['Gemüse im Öl anbraten.', 'oil car pea onion', 4], ['Reis zugeben und unter Rühren braten, bis er durch und durch heiß ist.', 'rice', 4], ['Reis zur Seite schieben, Eier daneben stocken lassen und alles mit Sojasoße mischen.', 'egg soy', 2]]),
  r('ofengemuese-feta', 'Ofengemüse mit Feta und Bulgur', 'Ein Blech voll Farbe, schmeckt auch kalt am nächsten Tag.', { occ: ['dinner', 'prep', 'work', 'lunch'], diet: 'vegetarian', tools: ['oven', 'pot'], min: [15, 30], serves: 3, keeps: 2 },
    [['bulg', 'Bulgur', 220, 'g', 'Reis'], ['feta', 'Feta', 200, 'g', 'Kichererbsen'], ['zuc', 'Zucchini', 2, 'Stück'], ['pep', 'Paprika', 2, 'Stück'], ['onion', 'Rote Zwiebel', 1, 'Stück'], ['tom', 'Kirschtomaten', 250, 'g'], ['oil', 'Olivenöl', 3, 'EL'], ['herb', 'Oregano, Salz und Pfeffer', null, '']],
    [['Ofen auf 200 °C Ober-/Unterhitze vorheizen. Gemüse grob schneiden.', 'zuc pep onion tom'], ['Mit Öl und Kräutern mischen, Feta darüberbröseln und backen.', 'oil herb feta', 28], ['Bulgur nach Packungsangabe garen und mit dem Gemüse servieren.', 'bulg', 12]]),
  r('hafer-muffins', 'Hafer-Muffins zum Vorbereiten', 'Einmal backen, mehrere Tage ein Frühstück oder Snack zum Mitnehmen.', { occ: ['breakfast', 'snack', 'school', 'prep', 'pre'], diet: 'vegetarian', tools: ['oven'], min: [12, 22], serves: 6, keeps: 3, freeze: true },
    [['oats', 'Haferflocken', 250, 'g'], ['banana', 'Reife Banane', 3, 'Stück'], ['egg', 'Eier', 2, 'Stück'], ['yog', 'Naturjoghurt', 200, 'g'], ['bp', 'Backpulver', 2, 'TL'], ['berry', 'Heidelbeeren (TK)', 150, 'g', 'Apfelstücke'], ['cin', 'Zimt', 1, 'TL']],
    [['Ofen auf 180 °C Ober-/Unterhitze vorheizen und eine Muffinform einfetten oder auslegen.', ''], ['Bananen zerdrücken und mit Eiern und Joghurt verrühren. Haferflocken, Backpulver und Zimt unterrühren.', 'banana egg yog oats bp cin'], ['Heidelbeeren unterheben, Teig auf zwölf Mulden verteilen und backen.', 'berry', 22], ['Vollständig auskühlen lassen, dann in einer Dose kühl stellen oder einfrieren.', '']]),
];

const BY_ID = new Map(BUILTIN_RECIPES.map((x) => [x.id, x]));
export const builtinRecipe = (id: string) => BY_ID.get(id);
