import { family } from './builder';

export const ISOMETRIC_LEGS = family(
  {
    family: 'wall-sit',
    category: 'legs',
    pattern: 'squat',
    primary: ['quads'],
    secondary: ['glutes', 'adductors'],
    measure: 'time',
    steps: ['Rücken flach an der Wand.', 'Knie über den Knöcheln, etwa 90° gebeugt.', 'Position halten und ruhig weiteratmen.'],
    mistakes: ['Knie schieben weit über die Zehen.', 'Hände drücken auf die Oberschenkel.'],
    safety: ['Bei Knieschmerzen höher an der Wand bleiben.'],
  },
  [
    ['wall-sit', 'Wandsitzen', 'Wall Sit', 1, 'Unsichtbarer Stuhl an der Wand – Kraftausdauer für die Oberschenkel.', 'Mit dem Rücken an eine Wand lehnen und herunterrutschen, bis die Oberschenkel etwa waagerecht sind.'],
    ['single-leg-wall-sit', 'Einbeiniges Wandsitzen', 'Single-leg Wall Sit', 3, 'Wandsitzen mit einem angehobenen Bein.', 'Wandsitzen einnehmen und einen Fuß vom Boden lösen.', { perSide: true }],
  ],
);

export const ATHLETIC = family(
  {
    family: 'athletic',
    category: 'endurance',
    pattern: 'plyometric',
    primary: ['quads', 'calves'],
    secondary: ['glutes', 'cardio'],
    measure: 'reps',
    steps: ['Kurz und federnd vom Boden abdrücken.', 'Leise und weich landen, Knie zeigen über die Zehen.', 'Vor der nächsten Wiederholung stabil stehen.'],
    mistakes: ['Laute, steife Landung.', 'Knie fallen bei der Landung nach innen.'],
    safety: ['Nur ausgeruht und gut aufgewärmt; Sprungumfang niedrig halten.'],
    chain: false,
  },
  [
    ['pogo-hops', 'Pogo-Sprünge', 'Pogo Hops', 2, 'Kleine, schnelle Sprünge fast nur aus den Fußgelenken – Sprunggelenk-Steifigkeit und Waden.', 'Hüftbreit stehen, Knie fast gestreckt.', { measure: 'time', primary: ['calves'], secondary: ['shins'] }],
    ['lateral-bound', 'Seitsprung einbeinig', 'Lateral Bound', 3, 'Kraftvoll von einem Bein seitlich auf das andere springen und die Landung halten.', 'Auf einem Bein stehen, leicht gebeugt.', { primary: ['glutes', 'glute-med', 'quads'], perSide: true }],
    ['squat-jump-landing', 'Landetechnik-Übung', 'Landing Drill', 1, 'Aus kleinem Sprung sauber in die halbe Kniebeuge landen und halten – lernt verletzungsarmes Landen.', 'Hüftbreit stehen.', { primary: ['quads', 'glutes'], steps: ['Kleiner Sprung nach oben.', 'Weich in die halbe Kniebeuge landen, Knie über den Zehen.', 'Landung zwei Sekunden halten.'] }],
  ],
);

export const FULL_BODY = family(
  {
    family: 'full-body',
    category: 'core',
    pattern: 'anti-extension',
    primary: ['deep-core', 'front-delts'],
    secondary: ['triceps', 'glutes'],
    measure: 'reps',
    steps: ['Körperspannung während der gesamten Bewegung halten.', 'Ruhig und gleichmäßig bewegen.', 'Hüfte möglichst ruhig halten.'],
    mistakes: ['Hüfte schwingt seitlich.', 'Hektische Ausführung.'],
    safety: ['Gewicht so wählen, dass die Technik sauber bleibt.'],
    chain: false,
  },
  [
    ['plank-up-down', 'Plank Up-Down', 'Plank Up-down', 2, 'Abwechselnd vom Unterarmstütz in den hohen Stütz drücken und zurück.', 'Unterarmstütz, Füße etwas breiter als hüftbreit.', { primary: ['triceps', 'deep-core'], secondary: ['front-delts', 'abs'] }],
    ['reverse-plank', 'Umgekehrter Stütz', 'Reverse Plank', 2, 'Rücklings auf gestreckten Armen stützen, Körper gerade – Rückseite und Schulter.', 'Im Langsitz die Hände hinter der Hüfte aufsetzen, Finger zeigen zu den Füßen.', { measure: 'time', primary: ['glutes', 'hamstrings', 'rear-delts'], secondary: ['triceps', 'lower-back'], steps: ['Hüfte anheben, bis der Körper eine Linie bildet.', 'Brust öffnen, Kopf in Verlängerung.', 'Position halten.'] }],
    ['db-renegade-row', 'Renegade Row', 'Renegade Row', 3, 'Im hohen Stütz auf Kurzhanteln abwechselnd rudern, ohne die Hüfte zu drehen.', 'Hoher Stütz mit den Händen auf zwei Kurzhanteln, Füße breit.', { requires: ['dumbbells'], primary: ['upper-back', 'deep-core'], secondary: ['lats', 'obliques', 'triceps'], pattern: 'anti-rotation' }],
    ['db-thruster', 'Thruster', 'Dumbbell Thruster', 3, 'Kniebeuge mit anschließendem Drücken über Kopf in einer fließenden Bewegung.', 'Kurzhanteln auf Schulterhöhe, schulterbreiter Stand.', { requires: ['dumbbells'], pattern: 'squat', category: 'legs', primary: ['quads', 'glutes', 'front-delts'], secondary: ['triceps', 'cardio'], steps: ['In die Kniebeuge gehen.', 'Kraftvoll aufrichten und den Schwung nutzen, um die Gewichte über Kopf zu drücken.', 'Gewichte zurück auf die Schultern und direkt in die nächste Kniebeuge.'] }],
    ['kb-halo', 'Kettlebell Halo', 'Kettlebell Halo', 1, 'Kettlebell eng um den Kopf kreisen – Schulterbeweglichkeit und Rumpfstabilität.', 'Kettlebell kopfüber an den Hörnern vor der Brust halten.', { requires: ['kettlebell'], pattern: 'mobility', category: 'shoulders', primary: ['front-delts', 'upper-back'], secondary: ['deep-core', 'triceps'] }],
    ['kb-half-get-up', 'Halber Turkish Get-up', 'Half Turkish Get-up', 3, 'Aus der Rückenlage mit der Kettlebell über dem Kopf bis in den Sitz mit gestrecktem Arm kommen.', 'Rückenlage, Kettlebell mit gestrecktem Arm über der Schulter, gleichseitiges Knie aufgestellt.', { requires: ['kettlebell'], perSide: true, primary: ['deep-core', 'front-delts'], secondary: ['obliques', 'triceps', 'glutes'], steps: ['Blick auf die Kettlebell.', 'Auf den Unterarm, dann auf die Hand hochrollen.', 'In umgekehrter Reihenfolge zurück.'], safety: ['Erst ohne Gewicht (z. B. mit einem Schuh auf der Faust) üben.'] }],
    ['ring-fallout', 'Ring-Fallout', 'Ring Fallout', 4, 'Aus dem Stütz an tiefen Ringen die Arme nach vorn gleiten lassen – sehr starke Bauchübung.', 'Ringe auf Kniehöhe, kniend oder stehend die Ringe greifen.', { requires: ['rings'], primary: ['abs', 'deep-core'], secondary: ['lats', 'front-delts'], steps: ['Körper gerade, Rippen unten.', 'Arme nach vorn über den Kopf gleiten lassen, so weit der Rücken nicht ins Hohlkreuz fällt.', 'Kraftvoll zurückziehen.'] }],
    ['band-good-morning', 'Good Morning mit Band', 'Band Good Morning', 1, 'Band unter den Füßen und um den Nacken – Hüftbeugen mit leichtem Widerstand.', 'Auf das Band stellen und die Schlaufe hinter den Nacken auf die Schultern legen.', { requires: ['bands'], pattern: 'hinge', category: 'glutes', primary: ['hamstrings', 'glutes'], secondary: ['lower-back'] }],
  ],
);
