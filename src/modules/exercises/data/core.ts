import { family } from './builder';

export const PLANKS = family(
  {
    family: 'plank',
    category: 'core',
    pattern: 'anti-extension',
    primary: ['abs', 'deep-core'],
    secondary: ['front-delts', 'glutes', 'serratus'],
    measure: 'time',
    steps: ['Kopf, Rumpf und Beine bilden eine Linie.', 'Bauch und Gesäß anspannen, Rippen nach unten.', 'Ruhig weiteratmen und die Position halten.'],
    mistakes: ['Hüfte hängt durch (Hohlkreuz).', 'Gesäß ragt nach oben.', 'Luft anhalten.'],
    safety: ['Beenden, wenn die Körperlinie nicht mehr gehalten werden kann.', 'Bei Rückenschmerzen abbrechen.'],
  },
  [
    ['knee-plank', 'Unterarmstütz auf Knien', 'Knee Plank', 1, 'Kürzerer Hebel für den Einstieg in den Unterarmstütz.', 'Unterarmstütz, Knie auf einer weichen Unterlage, Hüfte gestreckt.'],
    ['high-plank', 'Stütz mit gestreckten Armen', 'High Plank', 1, 'Plank auf gestreckten Armen – auch Ausgangsposition des Liegestützes.', 'Hände unter den Schultern, Arme gestreckt, Füße hüftbreit.'],
    ['plank', 'Unterarmstütz (Plank)', 'Forearm Plank', 2, 'Der klassische Unterarmstütz für die gesamte Rumpfmuskulatur.', 'Ellbogen unter den Schultern, Unterarme parallel, Zehen aufgestellt.'],
    ['plank-shoulder-tap', 'Plank mit Schultertippen', 'Plank Shoulder Tap', 2, 'Im hohen Stütz abwechselnd die gegenüberliegende Schulter berühren, ohne dass die Hüfte kippt.', 'Hoher Stütz, Füße etwas breiter als hüftbreit.', { measure: 'reps', pattern: 'anti-rotation', primary: ['abs', 'obliques', 'deep-core'], cue: 'Eine Hand tippt die gegenüberliegende Schulter, Hüfte bleibt ruhig; Seiten abwechseln.' }],
    ['plank-reach', 'Plank mit Armstrecken', 'Plank Reach', 3, 'Im Unterarmstütz abwechselnd einen Arm nach vorn strecken.', 'Unterarmstütz, Füße etwas breiter.', { measure: 'reps', pattern: 'anti-rotation', cue: 'Einen Arm nach vorn strecken, zwei Sekunden halten, absetzen; Seiten abwechseln.' }],
    ['rkc-plank', 'RKC-Plank', 'RKC Plank', 3, 'Unterarmstütz mit maximaler Spannung: Ellbogen zu den Zehen ziehen – kurz, aber sehr intensiv.', 'Unterarmstütz, Hände zu Fäusten, Ellbogen etwas vor den Schultern.', { cue: 'Ellbogen gedanklich zu den Zehen ziehen, Gesäß und Oberschenkel maximal anspannen; 10–20 Sekunden genügen.' }],
    ['long-lever-plank', 'Langhebel-Plank', 'Long-lever Plank', 4, 'Ellbogen weit vor den Schultern – deutlich höhere Belastung des Bauchs.', 'Unterarmstütz, Ellbogen eine Handbreit vor den Schultern.'],
  ],
);

export const SIDE_PLANKS = family(
  {
    family: 'side-plank',
    category: 'core',
    pattern: 'anti-rotation',
    primary: ['obliques', 'deep-core'],
    secondary: ['glute-med', 'side-delts'],
    measure: 'time',
    perSide: true,
    steps: ['Ellbogen unter der Schulter.', 'Hüfte anheben, sodass Kopf, Hüfte und Füße eine Linie bilden.', 'Position halten, dann Seite wechseln.'],
    mistakes: ['Hüfte sinkt ab.', 'Oberkörper dreht nach vorn oder hinten.'],
    safety: ['Bei Schulterschmerzen auf die Knievariante wechseln.'],
  },
  [
    ['knee-side-plank', 'Seitstütz auf Knien', 'Knee Side Plank', 1, 'Seitstütz mit gebeugten Knien.', 'Seitenlage, Knie gebeugt, auf den Unterarm stützen.'],
    ['side-plank', 'Seitstütz', 'Side Plank', 2, 'Seitlicher Unterarmstütz für die seitliche Bauchmuskulatur.', 'Seitenlage, Beine gestreckt übereinander, auf den Unterarm stützen.'],
    ['side-plank-hip-dip', 'Seitstütz mit Hüftsenken', 'Side Plank Hip Dip', 3, 'Im Seitstütz die Hüfte kontrolliert senken und anheben.', 'Seitstütz einnehmen.', { measure: 'reps', cue: 'Hüfte langsam fast bis zum Boden senken und wieder über die Linie hinaus anheben.' }],
    ['side-plank-leg-raise', 'Seitstütz mit Beinheben', 'Side Plank Leg Raise', 4, 'Im Seitstütz das obere Bein anheben – zusätzlich fürs seitliche Gesäß.', 'Seitstütz einnehmen.', { primary: ['obliques', 'glute-med'], cue: 'Oberes Bein gestreckt anheben und halten.' }],
  ],
);

export const HOLLOW = family(
  {
    family: 'hollow',
    category: 'abs',
    pattern: 'anti-extension',
    primary: ['abs', 'deep-core'],
    secondary: ['hip-flexors'],
    measure: 'time',
    steps: ['Unteren Rücken fest in den Boden drücken.', 'Schulterblätter und Beine vom Boden lösen.', 'Position halten, ohne dass der untere Rücken abhebt.'],
    mistakes: ['Unterer Rücken hebt ab.', 'Kinn wird stark zur Brust gezogen.'],
    safety: ['Hebel verkürzen, sobald der Rücken abhebt.'],
  },
  [
    ['tuck-hollow-hold', 'Hollow Hold gehockt', 'Tuck Hollow Hold', 1, 'Hollow Body mit angezogenen Knien – kurzer Hebel.', 'Rückenlage, Knie zur Brust ziehen, Hände an die Schienbeine.'],
    ['hollow-hold-one-leg', 'Hollow Hold mit einem gestreckten Bein', 'Single-leg Hollow Hold', 2, 'Ein Bein gestreckt, eins angezogen – Zwischenstufe.', 'Rückenlage, ein Bein angezogen, das andere gestreckt knapp über dem Boden.', { perSide: true }],
    ['hollow-hold', 'Hollow Hold', 'Hollow Body Hold', 3, 'Die Grundposition des Turnens: gestreckter Körper wie eine Banane.', 'Rückenlage, Arme gestreckt über dem Kopf, Beine gestreckt.'],
    ['hollow-rock', 'Hollow Rock', 'Hollow Rock', 4, 'Aus dem Hollow Hold vor und zurück schaukeln, ohne die Form zu verlieren.', 'Hollow Hold einnehmen.', { measure: 'reps', cue: 'Körper bleibt starr, schaukeln von den Schultern zur Hüfte.' }],
  ],
);

export const ARCH = family(
  {
    family: 'arch',
    category: 'back',
    pattern: 'hinge',
    primary: ['lower-back', 'glutes'],
    secondary: ['upper-back', 'hamstrings'],
    measure: 'time',
    steps: ['Blick zum Boden, Nacken lang.', 'Gesäß anspannen und Brust sowie Beine leicht anheben.', 'Position halten.'],
    mistakes: ['Kopf in den Nacken legen.', 'Zu stark ins Hohlkreuz ziehen.'],
    safety: ['Nur moderate Höhe; bei Rückenschmerzen beenden.'],
  },
  [
    ['superman-hold', 'Superman', 'Superman Hold', 1, 'In Bauchlage Arme und Beine anheben – stärkt den gesamten Rückenstrecker.', 'Bauchlage, Arme gestreckt nach vorn.'],
    ['arch-hold', 'Arch Hold', 'Arch Body Hold', 2, 'Gegenstück zum Hollow Hold: gespannte Bogenposition in Bauchlage.', 'Bauchlage, Arme über dem Kopf, Beine gestreckt.', { cue: 'Gesamten Körper in einem flachen Bogen anspannen.' }],
    ['superman-swimmer', 'Superman-Schwimmen', 'Superman Swimmer', 2, 'In der Superman-Position wechselseitig Arm und Bein heben.', 'Bauchlage, Arme gestreckt nach vorn.', { measure: 'reps', cue: 'Rechten Arm und linkes Bein anheben, dann wechseln.' }],
    ['back-extension-floor', 'Rückenstrecken am Boden', 'Floor Back Extension', 1, 'Oberkörper aus der Bauchlage langsam anheben – Hände an den Schläfen.', 'Bauchlage, Fingerspitzen an den Schläfen, Füße am Boden.', { measure: 'reps', steps: ['Oberkörper einige Zentimeter anheben.', 'Kurz halten.', 'Langsam ablegen.'] }],
  ],
);

export const ANTI_ROTATION = family(
  {
    family: 'stability',
    category: 'core',
    pattern: 'anti-rotation',
    primary: ['deep-core', 'abs'],
    secondary: ['obliques', 'glutes'],
    measure: 'reps',
    steps: ['Rumpf stabil halten, unterer Rücken neutral.', 'Bewegung langsam ausführen.', 'Langsam ausatmen, während sich Arm oder Bein bewegt.'],
    mistakes: ['Hohlkreuz.', 'Hektische Bewegung.'],
    safety: ['Bewegungsumfang verkleinern, wenn der Rücken nicht stabil bleibt.'],
    chain: false,
  },
  [
    ['dead-bug', 'Dead Bug', 'Dead Bug', 1, 'In Rückenlage gegengleich Arm und Bein strecken – trainiert Rumpfstabilität und schützt den Rücken.', 'Rückenlage, Arme senkrecht nach oben, Knie 90° über der Hüfte.', { cue: 'Rechten Arm und linkes Bein strecken, zurückführen, Seite wechseln.' }],
    ['bird-dog', 'Bird Dog', 'Bird Dog', 1, 'Im Vierfüßlerstand gegengleich Arm und Bein strecken.', 'Vierfüßlerstand, Hände unter den Schultern, Knie unter der Hüfte.', { cue: 'Rechten Arm und linkes Bein waagerecht strecken, kurz halten, Seite wechseln.', secondary: ['glutes', 'lower-back', 'rear-delts'] }],
    ['bear-hold', 'Bear Hold', 'Bear Hold', 2, 'Im Vierfüßlerstand die Knie wenige Zentimeter anheben und halten.', 'Vierfüßlerstand, Zehen aufgestellt.', { measure: 'time', steps: ['Knie zwei bis drei Zentimeter anheben.', 'Rücken flach wie ein Tisch, ruhig atmen.'] }],
    ['band-pallof-press', 'Pallof Press', 'Pallof Press', 2, 'Band seitlich befestigen und vor der Brust nach vorn drücken – Anti-Rotation pur.', 'Band auf Brusthöhe seitlich befestigen, seitlich dazu stehen, Griff an der Brust.', { requires: ['bands'], perSide: true, steps: ['Arme langsam nach vorn strecken, der Rumpf widersteht der Drehung.', 'Zwei Sekunden halten.', 'Zurück zur Brust.'] }],
    ['bird-dog-crunch', 'Bird Dog mit Ellbogen-Knie', 'Bird Dog Crunch', 2, 'Bird Dog mit anschließendem Zusammenführen von Ellbogen und Knie unter dem Körper.', 'Vierfüßlerstand.', { perSide: true, cue: 'Strecken, dann Ellbogen und Knie unter dem Bauch zusammenführen.' }],
  ],
);

export const CRUNCH = family(
  {
    family: 'flexion',
    category: 'abs',
    pattern: 'flexion',
    primary: ['abs'],
    secondary: ['obliques', 'hip-flexors'],
    measure: 'reps',
    steps: ['Unteren Rücken kontrolliert halten.', 'Bewegung mit dem Bauch einleiten, nicht mit Schwung.', 'Langsam zurück.'],
    mistakes: ['Am Nacken ziehen.', 'Schwung holen.'],
    safety: ['Nacken entspannt lassen.'],
  },
  [
    ['crunch', 'Crunch', 'Crunch', 1, 'Oberkörper aus der Rückenlage leicht einrollen.', 'Rückenlage, Knie gebeugt, Fingerspitzen an den Schläfen.'],
    ['reverse-crunch', 'Reverse Crunch', 'Reverse Crunch', 1, 'Becken zur Brust einrollen – unterer Bauch.', 'Rückenlage, Knie 90° gebeugt über der Hüfte, Arme neben dem Körper.', { cue: 'Becken vom Boden lösen und zur Brust rollen.' }],
    ['bicycle-crunch', 'Fahrrad-Crunch', 'Bicycle Crunch', 2, 'Ellbogen gegengleich zum Knie führen – seitlicher Bauch.', 'Rückenlage, Hände an den Schläfen, Beine angehoben.', { primary: ['abs', 'obliques'], pattern: 'rotation', cue: 'Langsam, nicht strampeln.' }],
    ['lying-leg-raise', 'Beinheben im Liegen', 'Lying Leg Raise', 2, 'Gestreckte Beine aus der Rückenlage anheben.', 'Rückenlage, Hände unter dem Gesäß.', { primary: ['abs', 'hip-flexors'], cue: 'Unterer Rücken bleibt am Boden; nur so tief absenken, wie das gelingt.' }],
    ['flutter-kicks', 'Flutter Kicks', 'Flutter Kicks', 2, 'Gestreckte Beine knapp über dem Boden abwechselnd auf und ab bewegen.', 'Rückenlage, Hände unter dem Gesäß, Beine leicht angehoben.', { measure: 'time', primary: ['abs', 'hip-flexors'] }],
    ['v-up-tuck', 'Tuck-V-Up', 'Tuck V-up', 2, 'Gleichzeitig Oberkörper und angezogene Knie zusammenführen.', 'Rückenlage, Arme über dem Kopf, Beine gestreckt.', { cue: 'Knie zur Brust ziehen und den Oberkörper aufrichten, Balance auf dem Gesäß.' }],
    ['russian-twist', 'Russian Twist', 'Russian Twist', 2, 'Im Sitzen mit leicht zurückgelehntem Oberkörper von Seite zu Seite drehen.', 'Sitzen, Knie gebeugt, Oberkörper mit geradem Rücken zurücklehnen.', { pattern: 'rotation', primary: ['obliques', 'abs'], cue: 'Drehung kommt aus dem Brustkorb, nicht nur aus den Armen.' }],
    ['v-up', 'V-Up', 'V-up', 3, 'Gestreckte Beine und Oberkörper gleichzeitig zu einem V anheben.', 'Rückenlage, Arme über dem Kopf, Beine gestreckt.'],
    ['windshield-wiper-floor', 'Scheibenwischer am Boden', 'Floor Windshield Wiper', 3, 'Senkrechte Beine kontrolliert zu den Seiten senken.', 'Rückenlage, Arme seitlich, Beine senkrecht nach oben.', { pattern: 'rotation', primary: ['obliques', 'abs'], cue: 'Beine nur so weit senken, wie die Schultern am Boden bleiben.' }],
    ['dragon-flag-negative', 'Dragon Flag negativ', 'Dragon Flag Negative', 5, 'Gestreckten Körper nur auf den Schultern langsam absenken – sehr fortgeschritten.', 'Rückenlage auf einer Bank, hinter dem Kopf festhalten, Körper senkrecht nach oben bringen.', { requires: ['bench'], safety: ['Nur mit sehr gutem Hollow Hold; Nacken nicht belasten.'], pattern: 'anti-extension' }],
  ],
);

export const HANGING_CORE = family(
  {
    family: 'hanging-core',
    category: 'abs',
    pattern: 'flexion',
    primary: ['abs', 'hip-flexors'],
    secondary: ['forearms', 'lats'],
    measure: 'reps',
    requires: ['pullup-bar'],
    steps: ['Aktiv hängen, Schulterblätter nach unten.', 'Bewegung ohne Schwung ausführen.', 'Langsam absenken und Pendeln vermeiden.'],
    mistakes: ['Schwung aus dem Pendeln.', 'Beine fallen unkontrolliert.'],
    safety: ['Griff vor dem Satz prüfen; bei Griffermüdung beenden.'],
  },
  [
    ['hanging-knee-raise', 'Knieheben im Hang', 'Hanging Knee Raise', 2, 'Knie im Hang zur Brust ziehen.', 'An die Stange hängen, Obergriff schulterbreit.'],
    ['hanging-leg-raise', 'Beinheben im Hang', 'Hanging Leg Raise', 3, 'Gestreckte Beine im Hang bis auf Hüfthöhe oder höher anheben.', 'An die Stange hängen, Obergriff schulterbreit.'],
    ['hanging-oblique-knee-raise', 'Seitliches Knieheben im Hang', 'Hanging Oblique Knee Raise', 3, 'Knie im Hang abwechselnd zu den Seiten ziehen.', 'An die Stange hängen.', { primary: ['obliques', 'abs'], pattern: 'rotation' }],
    ['toes-to-bar', 'Toes to Bar', 'Toes to Bar', 4, 'Fußspitzen im Hang bis zur Stange bringen.', 'An die Stange hängen, Obergriff schulterbreit.'],
    ['hanging-windshield-wiper', 'Scheibenwischer im Hang', 'Hanging Windshield Wiper', 5, 'Beine im Hang oben halten und von Seite zu Seite schwenken.', 'An die Stange hängen, Beine bis zur Stange heben.', { primary: ['obliques', 'abs'], pattern: 'rotation' }],
  ],
);

export const L_SIT = family(
  {
    family: 'l-sit',
    category: 'skills',
    pattern: 'skill-static',
    primary: ['abs', 'hip-flexors', 'triceps'],
    secondary: ['deep-core', 'serratus', 'quads'],
    measure: 'time',
    steps: ['Arme gestreckt, Schultern aktiv nach unten drücken.', 'Gesäß vom Boden lösen.', 'Position halten, ruhig atmen.'],
    mistakes: ['Schultern sinken zu den Ohren.', 'Rundrücken und Beine fallen ab.'],
    safety: ['Handgelenke vorher aufwärmen.'],
  },
  [
    ['foot-supported-l-sit', 'L-Sitz mit Fußkontakt', 'Foot-supported L-sit', 1, 'Hände neben der Hüfte, Gesäß hoch, Füße bleiben am Boden.', 'Sitzen, Hände neben der Hüfte, Beine gestreckt.', { requiresAny: ['parallettes', 'furniture', 'dip-bars'] }],
    ['tuck-l-sit', 'Tuck L-Sitz', 'Tuck L-sit', 2, 'Stütz mit angezogenen Knien.', 'Zwischen Parallettes, Barren oder zwei stabile Stühle setzen, Hände greifen.', { requiresAny: ['parallettes', 'furniture', 'dip-bars'] }],
    ['one-leg-l-sit', 'L-Sitz mit einem Bein', 'Single-leg L-sit', 3, 'Ein Bein gestreckt, eins angezogen.', 'Wie beim Tuck L-Sitz, dann ein Bein strecken.', { requiresAny: ['parallettes', 'furniture', 'dip-bars'], perSide: true }],
    ['l-sit', 'L-Sitz', 'L-sit', 4, 'Gestreckte Beine waagerecht im Stütz – Kraft, Spannung und Kompression.', 'Hände auf Parallettes, Barren oder flach am Boden neben der Hüfte.', { requiresAny: [] }],
    ['hanging-l-sit', 'L-Sitz im Hang', 'Hanging L-sit', 4, 'Gestreckte Beine waagerecht im Hang halten.', 'An die Stange hängen und die gestreckten Beine waagerecht heben.', { requires: ['pullup-bar'], primary: ['abs', 'hip-flexors'], secondary: ['forearms', 'lats'] }],
  ],
);

export const MOUNTAIN = family(
  {
    family: 'mountain',
    category: 'core',
    pattern: 'locomotion',
    primary: ['abs', 'hip-flexors'],
    secondary: ['front-delts', 'cardio', 'quads'],
    measure: 'time',
    steps: ['Hände unter den Schultern, Körper gerade.', 'Knie abwechselnd zur Brust ziehen.', 'Hüfte bleibt tief, Tempo nur so hoch, wie die Form hält.'],
    mistakes: ['Gesäß ragt nach oben.', 'Schultern weit hinter den Händen.'],
    safety: ['Tempo reduzieren, wenn die Technik nachlässt.'],
  },
  [
    ['mountain-climber-slow', 'Bergsteiger langsam', 'Slow Mountain Climber', 1, 'Langsame Variante zum Lernen der Stützposition.', 'Hoher Stütz.'],
    ['mountain-climber', 'Bergsteiger', 'Mountain Climber', 2, 'Zügiges Knieziehen im Stütz – Rumpf und Kondition.', 'Hoher Stütz.'],
    ['cross-mountain-climber', 'Bergsteiger diagonal', 'Cross-body Mountain Climber', 3, 'Knie diagonal zum gegenüberliegenden Ellbogen ziehen.', 'Hoher Stütz.', { primary: ['abs', 'obliques', 'hip-flexors'] }],
  ],
);
