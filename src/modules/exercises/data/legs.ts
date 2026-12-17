import { family } from './builder';

export const SQUATS = family(
  {
    family: 'squat',
    category: 'legs',
    pattern: 'squat',
    primary: ['quads', 'glutes'],
    secondary: ['adductors', 'hamstrings', 'deep-core'],
    measure: 'reps',
    steps: [
      'Füße etwa schulterbreit, Zehen leicht nach außen.',
      'Hüfte nach hinten-unten bewegen, Knie zeigen in Richtung der Zehen.',
      'So tief gehen, wie es mit geradem Rücken und ganzem Fuß am Boden möglich ist.',
      'Durch die ganze Fußsohle drücken und aufrichten.',
    ],
    mistakes: ['Knie fallen nach innen.', 'Fersen heben ab.', 'Rücken rundet sich unten stark.'],
    safety: ['Tiefe nur so weit, wie es schmerzfrei geht.', 'Bei Knieschmerzen Tiefe reduzieren oder Übung wechseln.'],
  },
  [
    ['assisted-squat', 'Kniebeuge mit Halt', 'Assisted Squat', 1, 'Kniebeuge mit Festhalten an Türrahmen, Stange oder Band – zum Lernen der Tiefe.', 'Vor einen stabilen Halt stellen und ihn mit beiden Händen locker greifen.'],
    ['box-squat', 'Kniebeuge auf einen Stuhl', 'Box Squat', 1, 'Bis zum Antippen eines Stuhls absenken – sichere Tiefe zum Lernen.', 'Mit dem Rücken vor einen stabilen Stuhl oder eine Bank stellen.', { requires: ['furniture'], cue: 'Gesäß tippt kurz auf die Sitzfläche, ohne sich fallen zu lassen.' }],
    ['bodyweight-squat', 'Kniebeuge', 'Bodyweight Squat', 1, 'Die Grundübung für die Beine mit dem eigenen Körpergewicht.', 'Aufrecht stehen, Arme nach vorn oder vor der Brust.'],
    ['sumo-squat', 'Sumo-Kniebeuge', 'Sumo Squat', 1, 'Sehr breiter Stand – mehr Arbeit für Gesäß und Innenseite der Oberschenkel.', 'Füße deutlich breiter als schulterbreit, Zehen etwa 45° nach außen.', { primary: ['quads', 'adductors', 'glutes'] }],
    ['pause-squat', 'Kniebeuge mit Pause', 'Pause Squat', 2, 'Zwei bis drei Sekunden Pause in der tiefsten Position.', 'Aufrecht stehen, Arme vor der Brust.', { cue: 'Unten mit Spannung halten, dann aufrichten.' }],
    ['tempo-squat', 'Tempo-Kniebeuge (3-1-1)', 'Tempo Squat', 2, 'Langsam absenken, kurz halten, zügig aufrichten – mehr Spannungszeit.', 'Aufrecht stehen, Arme vor der Brust.', { cue: 'Drei Sekunden absenken, eine Sekunde halten, in einer Sekunde aufrichten.' }],
    ['goblet-squat', 'Goblet Squat', 'Goblet Squat', 2, 'Kniebeuge mit Gewicht vor der Brust – hilft beim aufrechten Oberkörper.', 'Kurzhantel oder Kettlebell senkrecht vor der Brust halten.', { requiresAny: ['dumbbells', 'kettlebell'] }],
    ['jump-squat', 'Sprungkniebeuge', 'Jump Squat', 3, 'Aus der Kniebeuge kraftvoll hochspringen – Schnellkraft.', 'Aufrecht stehen, Füße schulterbreit.', { pattern: 'plyometric', cue: 'Explosiv abspringen, weich auf den Fußballen landen und direkt in die nächste Kniebeuge gehen.', secondary: ['calves', 'hamstrings', 'cardio'], safety: ['Weich landen; nicht auf hartem Untergrund in großer Zahl.'] }],
    ['cossack-squat', 'Cossack Squat', 'Cossack Squat', 3, 'Seitliche, einbeinige Kniebeuge im breiten Stand – Kraft und Beweglichkeit.', 'Sehr breit stehen, Zehen leicht nach außen.', { perSide: true, pattern: 'lunge', primary: ['quads', 'adductors', 'glutes'], cue: 'Gewicht auf ein Bein verlagern und tief beugen; das andere Bein bleibt gestreckt mit der Ferse am Boden.' }],
    ['barbell-back-squat', 'Langhantel-Kniebeuge', 'Barbell Back Squat', 4, 'Kniebeuge mit der Langhantel auf dem oberen Rücken – nur mit sauberer Technik und Sicherung.', 'Stange im Rack auf den oberen Rücken legen, herausheben und schulterbreit hinstellen.', { requires: ['barbell'], safety: ['Nur mit Sicherheitsablagen oder Partner; Technik mit leerer Stange lernen.', 'Kein Training bis zum Muskelversagen.'] }],
  ],
);

export const SINGLE_LEG = family(
  {
    family: 'single-leg',
    category: 'legs',
    pattern: 'lunge',
    primary: ['quads', 'glutes'],
    secondary: ['hamstrings', 'glute-med', 'adductors', 'deep-core'],
    measure: 'reps',
    perSide: true,
    steps: [
      'Oberkörper aufrecht, Blick nach vorn.',
      'Kontrolliert absenken, das vordere Knie zeigt über die Zehen.',
      'Über die Ferse und den Mittelfuß des vorderen Beins zurück nach oben drücken.',
    ],
    mistakes: ['Knie fällt nach innen.', 'Oberkörper kippt stark nach vorn.', 'Schritt zu kurz.'],
    safety: ['Bei Gleichgewichtsproblemen neben einer Wand üben.'],
  },
  [
    ['split-squat', 'Split Squat', 'Split Squat', 1, 'Ausfallschritt am Platz – leichter Einstieg in das einbeinige Training.', 'Schrittstellung, Füße hüftbreit versetzt, hintere Ferse angehoben.'],
    ['reverse-lunge', 'Ausfallschritt nach hinten', 'Reverse Lunge', 2, 'Schritt nach hinten – kniefreundlicher als nach vorn.', 'Aufrecht stehen, Füße hüftbreit.', { cue: 'Großer Schritt nach hinten, hinteres Knie Richtung Boden, zurück in den Stand.' }],
    ['forward-lunge', 'Ausfallschritt nach vorn', 'Forward Lunge', 2, 'Klassischer Ausfallschritt mit Abbremsen nach vorn.', 'Aufrecht stehen, Füße hüftbreit.', { cue: 'Großer Schritt nach vorn, abbremsen, hinteres Knie Richtung Boden, zurückdrücken.' }],
    ['lateral-lunge', 'Seitlicher Ausfallschritt', 'Lateral Lunge', 2, 'Schritt zur Seite – Innenseite der Oberschenkel und Hüftbeweglichkeit.', 'Aufrecht stehen, Füße zusammen.', { primary: ['quads', 'adductors', 'glutes'], cue: 'Großer Schritt zur Seite, Hüfte nach hinten, das andere Bein bleibt gestreckt.' }],
    ['step-up', 'Step-up', 'Step-up', 2, 'Auf eine stabile Erhöhung steigen – alltagsnah und gelenkschonend.', 'Vor eine stabile Stufe oder Bank in Kniehöhe stellen.', { requires: ['furniture'], cue: 'Ganzen Fuß aufsetzen und vor allem mit dem oberen Bein hochdrücken.' }],
    ['walking-lunge', 'Gehende Ausfallschritte', 'Walking Lunge', 3, 'Ausfallschritte im Gehen – Kraft, Gleichgewicht und Koordination.', 'Freie Strecke von einigen Metern wählen.', { cue: 'Aus dem Ausfallschritt direkt den nächsten Schritt nach vorn setzen.' }],
    ['curtsy-lunge', 'Curtsy Lunge', 'Curtsy Lunge', 3, 'Diagonal nach hinten kreuzen – betont das seitliche Gesäß.', 'Aufrecht stehen, Füße hüftbreit.', { primary: ['glutes', 'glute-med', 'quads'], cue: 'Ein Bein diagonal hinter das andere setzen und absenken; Hüfte bleibt nach vorn gerichtet.' }],
    ['bulgarian-split-squat', 'Bulgarian Split Squat', 'Bulgarian Split Squat', 3, 'Hinterer Fuß erhöht – eine der wirkungsvollsten Beinübungen ohne Gewichte.', 'Mit dem Rücken vor eine Bank stellen, Fußrist des hinteren Beins darauf ablegen, vorderer Fuß gut einen Schritt vor.', { requires: ['furniture'] }],
    ['db-reverse-lunge', 'Ausfallschritt nach hinten mit Kurzhanteln', 'Dumbbell Reverse Lunge', 3, 'Ausfallschritt mit zusätzlichem Gewicht.', 'Kurzhanteln seitlich halten, aufrecht stehen.', { requires: ['dumbbells'] }],
    ['skater-squat', 'Skater Squat', 'Skater Squat', 4, 'Einbeinige Kniebeuge, bei der das hintere Knie fast den Boden berührt.', 'Auf einem Bein stehen, das andere Bein gebeugt hinten, Arme nach vorn.', { cue: 'Absenken, bis das hintere Knie knapp über einer weichen Unterlage ist.' }],
    ['pistol-squat-box', 'Pistol Squat auf eine Box', 'Box Pistol Squat', 4, 'Einbeinige Kniebeuge bis auf eine Erhöhung – Vorstufe zur Pistol.', 'Auf einem Bein vor einer Bank oder einem Stuhl stehen, anderes Bein nach vorn gestreckt.', { requires: ['furniture'] }],
    ['shrimp-squat', 'Shrimp Squat', 'Shrimp Squat', 5, 'Einbeinige Kniebeuge, das hintere Bein wird mit der Hand gehalten.', 'Auf einem Bein stehen, den anderen Fuß hinter dem Körper mit der Hand fassen.', { safety: ['Unter dem Knie eine weiche Unterlage.'] }],
    ['pistol-squat', 'Pistol Squat', 'Pistol Squat', 5, 'Volle einbeinige Kniebeuge mit nach vorn gestrecktem Bein.', 'Auf einem Bein stehen, das andere Bein gestreckt nach vorn anheben, Arme nach vorn.', { safety: ['Nur, wenn die Box-Variante sicher gelingt.'] }],
  ],
);

export const HINGE = family(
  {
    family: 'hinge',
    category: 'glutes',
    pattern: 'hinge',
    primary: ['glutes', 'hamstrings'],
    secondary: ['lower-back', 'deep-core'],
    measure: 'reps',
    steps: ['Rücken bleibt neutral (nicht rund, kein Hohlkreuz).', 'Bewegung kommt aus der Hüfte.', 'Oben das Gesäß bewusst anspannen.'],
    mistakes: ['Runder Rücken.', 'Bewegung aus dem unteren Rücken statt aus der Hüfte.'],
    safety: ['Bei Rückenschmerzen sofort beenden.'],
  },
  [
    ['glute-bridge', 'Glute Bridge', 'Glute Bridge', 1, 'Hüftheben aus der Rückenlage – Gesäß aktivieren, Rücken entlasten.', 'Rückenlage, Knie gebeugt, Füße hüftbreit nah am Gesäß.', { steps: ['Bauch leicht anspannen.', 'Hüfte anheben, bis Knie, Hüfte und Schultern eine Linie bilden.', 'Oben kurz halten und langsam absenken.'] }],
    ['hip-hinge-drill', 'Hüftbeugen-Technikübung', 'Hip Hinge Drill', 1, 'Mit einem Stab oder Besenstiel am Rücken die Hüftbeugung lernen.', 'Einen Stab längs am Rücken halten: Hinterkopf, oberer Rücken und Gesäß berühren ihn.', { steps: ['Knie leicht beugen.', 'Hüfte nach hinten schieben, Oberkörper neigt sich, alle drei Kontaktpunkte bleiben am Stab.', 'Durch Vorschieben der Hüfte aufrichten.'] }],
    ['single-leg-glute-bridge', 'Einbeinige Glute Bridge', 'Single-leg Glute Bridge', 2, 'Hüftheben auf einem Bein – doppelte Last fürs Gesäß.', 'Rückenlage, ein Fuß aufgestellt, das andere Bein gestreckt angehoben.', { perSide: true, steps: ['Hüfte gerade anheben, ohne zur Seite zu kippen.', 'Oben halten, langsam absenken.'] }],
    ['hip-thrust', 'Hip Thrust', 'Hip Thrust', 2, 'Hüftheben mit Schultern auf einer Bank – größerer Bewegungsumfang.', 'Oberer Rücken an einer stabilen Bank, Füße aufgestellt.', { requires: ['furniture'], steps: ['Kinn leicht zur Brust.', 'Hüfte nach oben drücken, bis der Oberkörper waagerecht ist.', 'Kontrolliert absenken.'] }],
    ['single-leg-rdl', 'Einbeiniges Kreuzheben ohne Gewicht', 'Single-leg Romanian Deadlift', 2, 'Auf einem Bein nach vorn neigen – Hamstrings, Gesäß und Gleichgewicht.', 'Auf einem Bein stehen, Knie leicht gebeugt.', { perSide: true, steps: ['Oberkörper nach vorn neigen, freies Bein gestreckt nach hinten.', 'Hüfte bleibt waagerecht, Rücken gerade.', 'Aus dem Gesäß zurück aufrichten.'], secondary: ['lower-back', 'glute-med', 'deep-core'] }],
    ['db-rdl', 'Rumänisches Kreuzheben mit Kurzhanteln', 'Dumbbell Romanian Deadlift', 2, 'Kurzhanteln an den Beinen entlang absenken – kräftigt die hintere Kette.', 'Hüftbreit stehen, Kurzhanteln vor den Oberschenkeln.', { requires: ['dumbbells'], steps: ['Knie leicht beugen und fixieren.', 'Hüfte nach hinten schieben, Gewichte nah an den Beinen absenken, bis Dehnung in den Oberschenkelrückseiten spürbar ist.', 'Hüfte nach vorn schieben und aufrichten.'] }],
    ['kb-deadlift', 'Kettlebell-Kreuzheben', 'Kettlebell Deadlift', 2, 'Kettlebell zwischen den Füßen anheben – die Grundbewegung fürs sichere Heben.', 'Kettlebell zwischen den Füßen, hüftbreiter Stand.', { requires: ['kettlebell'], steps: ['Hüfte nach hinten, Rücken gerade, Griff fassen.', 'Durch die Füße drücken und aufrichten.', 'Mit gleicher Technik absetzen.'], primary: ['glutes', 'hamstrings', 'quads'] }],
    ['kb-swing', 'Kettlebell Swing', 'Kettlebell Swing', 3, 'Explosive Hüftstreckung mit der Kettlebell – Kraft und Kondition.', 'Etwas breiter als hüftbreit stehen, Kettlebell vor den Füßen.', { requires: ['kettlebell'], steps: ['Kettlebell zwischen den Beinen nach hinten schwingen, Hüfte nach hinten.', 'Hüfte explosiv nach vorn strecken, die Kettlebell schwingt bis etwa Brusthöhe.', 'Arme sind nur Seile – die Kraft kommt aus der Hüfte.'], safety: ['Rücken gerade halten; erst Kreuzheben lernen.'] }],
    ['sliding-leg-curl', 'Leg Curl auf rutschigem Untergrund', 'Sliding Leg Curl', 3, 'Aus der Brückenposition Fersen heranziehen – Hamstrings ohne Gerät.', 'Rückenlage, Fersen auf Handtüchern auf glattem Boden (oder Socken).', { steps: ['Hüfte anheben.', 'Fersen in Richtung Gesäß ziehen, Hüfte bleibt oben.', 'Langsam wieder strecken.'], primary: ['hamstrings', 'glutes'] }],
    ['db-good-morning', 'Good Morning mit Gewicht', 'Good Morning', 3, 'Gewicht vor der Brust, Oberkörper mit geradem Rücken vorneigen.', 'Kurzhantel oder Kettlebell vor der Brust halten, Knie leicht gebeugt.', { requiresAny: ['dumbbells', 'kettlebell'] }],
    ['nordic-curl-negative', 'Nordic Curl negativ', 'Nordic Curl Negative', 4, 'Kniend den Oberkörper langsam nach vorn sinken lassen – sehr starke Hamstring-Übung.', 'Auf eine weiche Unterlage knien, Fersen unter einem schweren Möbelstück fixieren.', { requires: ['furniture'], steps: ['Hüfte gestreckt halten.', 'So langsam wie möglich nach vorn sinken lassen.', 'Mit den Händen abfangen und mit Hilfe der Hände zurückdrücken.'], primary: ['hamstrings'], safety: ['Nur wenige Wiederholungen; erzeugt starken Muskelkater.'] }],
    ['barbell-deadlift', 'Kreuzheben mit Langhantel', 'Barbell Deadlift', 4, 'Klassisches Kreuzheben – nur mit sauberer Technik und angemessenem Gewicht.', 'Hüftbreit stehen, Stange über dem Mittelfuß, schulterbreit greifen.', { requires: ['barbell'], primary: ['glutes', 'hamstrings', 'lower-back'], secondary: ['quads', 'upper-back', 'forearms'], safety: ['Technik mit leichtem Gewicht lernen, kein Maximalversuch.'] }],
  ],
);

export const CALVES = family(
  {
    family: 'calves',
    category: 'calves',
    pattern: 'isolation',
    primary: ['calves'],
    secondary: [],
    measure: 'reps',
    steps: ['Fersen kontrolliert so hoch wie möglich anheben.', 'Oben kurz halten.', 'Langsam absenken.'],
    mistakes: ['Wippen mit Schwung.', 'Nur halbe Bewegung.'],
    safety: ['Zum Gleichgewicht an einer Wand festhalten.'],
  },
  [
    ['calf-raise', 'Wadenheben', 'Calf Raise', 1, 'Beidbeiniges Wadenheben im Stand.', 'Hüftbreit stehen, eine Hand an der Wand.'],
    ['calf-raise-step', 'Wadenheben auf der Stufe', 'Step Calf Raise', 2, 'Fersen über einer Stufenkante – größerer Bewegungsumfang.', 'Mit den Fußballen auf eine Stufe stellen, Fersen frei.', { requires: ['furniture'], cue: 'Fersen unten unter Stufenhöhe senken.' }],
    ['single-leg-calf-raise', 'Einbeiniges Wadenheben', 'Single-leg Calf Raise', 3, 'Wadenheben auf einem Bein.', 'Auf einem Bein stehen, eine Hand an der Wand.', { perSide: true }],
    ['tibialis-raise', 'Fußspitzen heben', 'Tibialis Raise', 1, 'Mit dem Rücken an der Wand die Fußspitzen anheben – Schienbeinmuskel und Kniegesundheit.', 'Mit dem Rücken an die Wand lehnen, Füße etwa einen Fuß vor der Wand.', { primary: ['shins'], steps: ['Fersen bleiben am Boden.', 'Fußspitzen so hoch wie möglich ziehen.', 'Langsam absenken.'] }],
  ],
);

export const HIP_STABILITY = family(
  {
    family: 'hip-stability',
    category: 'glutes',
    pattern: 'isolation',
    primary: ['glute-med'],
    secondary: ['glutes', 'deep-core'],
    measure: 'reps',
    perSide: true,
    steps: ['Becken stabil halten, nicht nach hinten kippen.', 'Bewegung langsam und kontrolliert.', 'Am Ende kurz halten.'],
    mistakes: ['Becken dreht mit.', 'Bewegung zu schnell.'],
    safety: ['Bei Hüftschmerzen Bewegungsumfang verkleinern.'],
    chain: false,
  },
  [
    ['clamshell', 'Clamshell', 'Clamshell', 1, 'In Seitenlage das obere Knie öffnen – seitliches Gesäß, gut für Knie und Hüfte.', 'Seitenlage, Knie gebeugt, Füße zusammen, Kopf auf dem Arm.'],
    ['side-lying-leg-raise', 'Seitliches Beinheben', 'Side-lying Leg Raise', 1, 'Gestrecktes Bein in Seitenlage anheben.', 'Seitenlage, beide Beine gestreckt übereinander.'],
    ['fire-hydrant', 'Fire Hydrant', 'Fire Hydrant', 1, 'Im Vierfüßlerstand das gebeugte Bein seitlich anheben.', 'Vierfüßlerstand, Hände unter den Schultern, Knie unter der Hüfte.'],
    ['banded-lateral-walk', 'Seitliches Gehen mit Band', 'Banded Lateral Walk', 2, 'Mit Band über den Knien seitlich gehen – Hüftstabilität.', 'Ein Miniband über den Knien oder Knöcheln, leichte Kniebeugeposition.', { requires: ['bands'], steps: ['Spannung im Band halten.', 'Kleine Schritte zur Seite, ohne die Füße zusammenzuführen.', 'Nach der Hälfte der Wiederholungen die Richtung wechseln.'] }],
    ['copenhagen-plank-short', 'Copenhagen Plank (kurzer Hebel)', 'Short Copenhagen Plank', 3, 'Seitstütz mit dem Knie auf einer Bank – kräftigt die Adduktoren.', 'Seitstütz auf dem Unterarm, das obere Knie liegt auf einer Bank.', { requires: ['furniture'], measure: 'time', primary: ['adductors', 'obliques'], pattern: 'anti-rotation', steps: ['Hüfte anheben, sodass der Körper eine Linie bildet.', 'Unteres Bein locker neben der Bank.', 'Position halten.'] }],
  ],
);
