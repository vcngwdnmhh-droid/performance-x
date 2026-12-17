import { family } from './builder';

export const PULL_UPS = family(
  {
    family: 'pull-up',
    category: 'back',
    pattern: 'vertical-pull',
    primary: ['lats'],
    secondary: ['biceps', 'upper-back', 'rear-delts', 'forearms'],
    measure: 'reps',
    requires: ['pullup-bar'],
    steps: [
      'Stange etwas breiter als schulterbreit im Obergriff greifen und mit gestreckten Armen hängen.',
      'Schulterblätter nach unten ziehen, Rumpf anspannen, Beine ruhig halten.',
      'Ellbogen Richtung Hüfte ziehen, bis das Kinn über der Stange ist.',
      'Kontrolliert bis zum gestreckten Arm absenken.',
    ],
    mistakes: ['Schwung aus den Beinen (Kipping) statt Kraft.', 'Nur halbe Wiederholungen ohne Streckung unten.', 'Kinn wird über die Stange gereckt, statt den Körper hochzuziehen.'],
    safety: ['Fester Sitz der Stange vor jedem Training prüfen.', 'Bei Schmerzen in Ellbogen oder Schulter abbrechen.'],
  },
  [
    ['band-assisted-pull-up', 'Klimmzug mit Band-Unterstützung', 'Band-assisted Pull-up', 2, 'Ein Widerstandsband unter Fuß oder Knie nimmt einen Teil des Gewichts ab – ganze Bewegung mit weniger Last.', 'Band an der Stange befestigen und einen Fuß oder ein Knie in die Schlaufe stellen.', { requires: ['pullup-bar', 'bands'] }],
    ['jumping-pull-up', 'Klimmzug mit Absprung', 'Jumping Pull-up', 2, 'Mit Absprung nach oben, dann langsam ablassen – lernt die obere Position und baut Kraft auf.', 'Unter eine Stange stellen, die du im Stand oder mit Erhöhung greifen kannst.', { steps: ['Aus leichter Hocke abspringen und mit den Armen bis über die Stange mitziehen.', 'Oben kurz halten, dann langsam bis zum gestreckten Arm absenken.'] }],
    ['negative-pull-up', 'Negativer Klimmzug', 'Negative Pull-up', 2, 'Nur das langsame Absenken aus der oberen Position – die wichtigste Vorstufe zum ersten Klimmzug.', 'Mit Hilfe einer Erhöhung in die obere Position kommen (Kinn über der Stange).', { steps: ['Oben die Schulterblätter nach unten ziehen und Spannung aufbauen.', 'In vier bis sechs Sekunden gleichmäßig bis zum gestreckten Arm absenken.', 'Absteigen und neu ansetzen.'] }],
    ['pull-up', 'Klimmzug', 'Pull-up', 3, 'Die Grundübung für Rücken und Arme mit dem eigenen Körpergewicht.', 'An die Stange hängen, Obergriff etwas breiter als schulterbreit.'],
    ['chin-up', 'Klimmzug im Untergriff (Chin-up)', 'Chin-up', 3, 'Untergriff schulterbreit – mehr Bizeps, für viele etwas leichter als der Obergriff.', 'Stange schulterbreit im Untergriff greifen (Handflächen zeigen zu dir).', { primary: ['lats', 'biceps'] }],
    ['neutral-grip-pull-up', 'Klimmzug im Neutralgriff', 'Neutral-grip Pull-up', 3, 'Handflächen zeigen zueinander – oft am schonendsten für Ellbogen und Schulter.', 'Parallele Griffe der Stange (falls vorhanden) oder Ringe mit zueinander zeigenden Handflächen greifen.', { requiresAny: ['pullup-bar', 'rings'], requires: [] }],
    ['wide-pull-up', 'Breiter Klimmzug', 'Wide-grip Pull-up', 4, 'Sehr breiter Griff – stärkere Betonung des breiten Rückenmuskels, kürzerer Weg, schwerer.', 'Stange etwa eineinhalb Schulterbreiten im Obergriff greifen.'],
    ['pause-pull-up', 'Klimmzug mit Pause oben', 'Pause Pull-up', 4, 'Zwei Sekunden Halt mit dem Kinn über der Stange – Kraft in der schwierigsten Position.', 'An die Stange hängen, Obergriff.', { cue: 'Oben zwei Sekunden halten, dann langsam absenken.' }],
    ['l-sit-pull-up', 'L-Sitz-Klimmzug', 'L-sit Pull-up', 4, 'Klimmzug mit waagerecht gehaltenen Beinen – Rücken und Bauch arbeiten gleichzeitig.', 'An die Stange hängen und die gestreckten Beine waagerecht anheben.', { secondary: ['biceps', 'abs', 'hip-flexors', 'upper-back'] }],
    ['chest-to-bar-pull-up', 'Brust-zur-Stange-Klimmzug', 'Chest-to-bar Pull-up', 4, 'Höher ziehen, bis die Brust die Stange berührt – wichtig als Vorbereitung auf den Muscle-up.', 'An die Stange hängen, Obergriff.', { cue: 'Oberkörper leicht zurücklehnen und die Brust zur Stange ziehen.' }],
    ['archer-pull-up', 'Archer-Klimmzug', 'Archer Pull-up', 5, 'Zu einer Hand ziehen, der andere Arm bleibt gestreckt – Vorstufe zum einarmigen Klimmzug.', 'Stange sehr breit greifen.', { perSide: true, cue: 'Zu einer Hand ziehen, der andere Arm streckt sich auf der Stange; Seiten abwechseln.' }],
    ['explosive-pull-up', 'Explosiver Klimmzug', 'Explosive Pull-up', 5, 'So schnell wie möglich nach oben ziehen, bis die Brust auf Stangenhöhe kommt – Schnellkraft für Muscle-ups.', 'An die Stange hängen, Obergriff.', { cue: 'Aus dem ruhigen Hang explosiv ziehen, oben kurz stabilisieren, kontrolliert absenken.', safety: ['Nur ausgeruht und mit sauberer Grundtechnik trainieren.'] }],
  ],
);

export const HANG = family(
  {
    family: 'hang',
    category: 'grip',
    pattern: 'hang',
    primary: ['forearms'],
    secondary: ['lats', 'upper-back'],
    measure: 'time',
    requires: ['pullup-bar'],
    steps: ['Ruhig atmen und den Körper still halten.', 'Zum Beenden mit beiden Füßen kontrolliert landen.'],
    mistakes: ['Den Körper schwingen lassen.', 'Bis zum völligen Griffversagen hängen und unkontrolliert fallen.'],
    safety: ['Vor dem Loslassen den Boden unter den Füßen sicherstellen.'],
  },
  [
    ['dead-hang', 'Hängen (Dead Hang)', 'Dead Hang', 1, 'Entspanntes Hängen mit gestreckten Armen – Griffkraft und Schulterdehnung.', 'Stange schulterbreit greifen und die Füße vom Boden nehmen, Schultern dürfen sich nach oben bewegen.'],
    ['active-hang', 'Aktives Hängen', 'Active Hang', 1, 'Hängen mit nach unten gezogenen Schulterblättern – Grundlage jedes Klimmzugs.', 'Stange schulterbreit greifen, Füße vom Boden nehmen und die Schultern von den Ohren weg nach unten ziehen.', { primary: ['forearms', 'lats'] }],
    ['towel-hang', 'Hängen am Handtuch', 'Towel Hang', 3, 'Zwei Handtücher über die Stange legen und daran hängen – sehr fordernd für die Griffkraft.', 'Zwei stabile Handtücher über die Stange hängen und je eines fest greifen.', { safety: ['Handtücher auf Risse prüfen; über weicher Unterlage üben.'] }],
    ['flexed-arm-hang', 'Halten in der oberen Klimmzugposition', 'Flexed-arm Hang', 2, 'Mit dem Kinn über der Stange halten – Kraftausdauer für Rücken und Arme.', 'Mit Hilfe einer Erhöhung in die obere Klimmzugposition kommen.', { primary: ['lats', 'biceps'], secondary: ['forearms', 'upper-back'], pattern: 'vertical-pull', category: 'back' }],
    ['one-arm-hang-assisted', 'Einarmiges Hängen mit Unterstützung', 'Assisted One-arm Hang', 3, 'Eine Hand an der Stange, die andere greift locker unterstützend tiefer (z. B. am Handgelenk oder Band).', 'Mit einer Hand die Stange greifen, die andere Hand hält das eigene Handgelenk oder ein Band.', { perSide: true }],
    ['one-arm-hang', 'Einarmiges Hängen', 'One-arm Hang', 4, 'Hängen an einer Hand – hohe Griffkraft und Schulterstabilität.', 'Mit einer Hand die Stange greifen, Schulter aktiv nach unten ziehen.', { perSide: true, safety: ['Nur mit sicherem Hängen an zwei Händen über mindestens 45 Sekunden beginnen.'] }],
  ],
);

export const SCAPULA_PULL = family(
  {
    family: 'scapula-pull',
    category: 'back',
    pattern: 'vertical-pull',
    primary: ['upper-back', 'lats'],
    secondary: ['forearms'],
    measure: 'reps',
    requires: ['pullup-bar'],
    steps: ['Arme bleiben gestreckt.', 'Nur die Schulterblätter nach unten und leicht zusammenziehen, der Körper hebt sich ein paar Zentimeter.', 'Kontrolliert zurück in den entspannten Hang.'],
    mistakes: ['Ellbogen werden gebeugt.', 'Schwung aus den Beinen.'],
    safety: ['Langsam ausführen, vor allem beim Zurückgehen.'],
  },
  [['scapula-pull-up', 'Schulterblatt-Klimmzug', 'Scapula Pull-up', 1, 'Kleine Bewegung, große Wirkung: lernt die Schulterblattarbeit für Klimmzüge und schützt die Schulter.', 'In den Hang an der Stange gehen, Obergriff schulterbreit.']],
);

export const ROWS = family(
  {
    family: 'row',
    category: 'back',
    pattern: 'horizontal-pull',
    primary: ['upper-back', 'lats'],
    secondary: ['biceps', 'rear-delts', 'forearms', 'deep-core'],
    measure: 'reps',
    steps: [
      'Körper in einer Linie halten, Gesäß anspannen.',
      'Brust zum Griff ziehen und die Schulterblätter am Ende zusammenführen.',
      'Kontrolliert bis zum gestreckten Arm zurück.',
    ],
    mistakes: ['Hüfte sinkt ab.', 'Schultern ziehen zu den Ohren hoch.', 'Ruckartige Bewegung.'],
    safety: ['Stabilität von Griff, Stange oder Möbel vor jedem Satz prüfen.'],
  },
  [
    ['table-row', 'Rudern unter dem Tisch', 'Table Row', 1, 'Rudern unter einem stabilen Tisch – Rückenübung ganz ohne Geräte.', 'Rücklings unter einen sehr stabilen Tisch legen und die Tischkante schulterbreit greifen; Knie gebeugt.', { requires: ['furniture'], safety: ['Nur an einem schweren, kippsicheren Tisch; vorher Belastung mit dem Körpergewicht testen.'] }],
    ['towel-door-row', 'Rudern mit Handtuch an der Tür', 'Towel Door Row', 1, 'Handtuch um beide Türklinken einer geschlossenen Tür – leichte Ruderbewegung im Stehen.', 'Tür schließen, Handtuch um beide Klinken legen, Enden greifen und mit gestreckten Armen leicht zurücklehnen.', { requires: ['furniture'], safety: ['Nur an einer stabilen, geschlossenen Tür; die Tür muss sich zu dir hin nicht öffnen können.'] }],
    ['incline-row-high', 'Rudern an hoher Stange', 'High Bar Row', 1, 'Steiler Körperwinkel an einer brusthohen Stange – leichter Einstieg ins Rudern.', 'An eine brusthohe Stange (Reck) gehen, greifen und mit gestrecktem Körper zurücklehnen.', { requires: ['low-bar'] }],
    ['inverted-row', 'Rudern am Reck (Australian Pull-up)', 'Inverted Row', 2, 'Körpergewichts-Rudern unter einer hüfthohen Stange – Gegenstück zum Liegestütz.', 'Unter eine hüfthohe Stange legen, schulterbreit greifen, Fersen am Boden, Körper gestreckt.', { requires: ['low-bar'] }],
    ['ring-row', 'Ring-Rudern', 'Ring Row', 2, 'Rudern an Ringen – die Schwierigkeit lässt sich über den Körperwinkel genau einstellen.', 'Ringe auf Hüft- bis Brusthöhe einhängen, greifen und zurücklehnen.', { requires: ['rings'], cue: 'Am Ende die Hände leicht nach außen drehen.' }],
    ['inverted-row-feet-elevated', 'Rudern am Reck mit erhöhten Füßen', 'Feet-elevated Inverted Row', 3, 'Füße erhöht, Körper waagerecht – deutlich schwerer.', 'Füße auf eine Erhöhung legen, sodass der Körper waagerecht unter der Stange liegt.', { requires: ['low-bar', 'furniture'] }],
    ['archer-row', 'Archer-Rudern', 'Archer Row', 4, 'Zu einer Hand rudern, der andere Arm bleibt gestreckt – Vorstufe zum einarmigen Rudern.', 'Unter eine Stange oder Ringe legen und breit greifen.', { requiresAny: ['low-bar', 'rings'], perSide: true }],
    ['one-arm-ring-row', 'Einarmiges Ring-Rudern', 'One-arm Ring Row', 4, 'Rudern an einem Ring – starke Anti-Rotations-Arbeit für den Rumpf.', 'Einen Ring mit einer Hand greifen, Körper gestreckt, Schultern parallel zum Boden.', { requires: ['rings'], perSide: true }],
  ],
);

export const WEIGHTED_ROWS = family(
  {
    family: 'weighted-row',
    category: 'back',
    pattern: 'horizontal-pull',
    primary: ['upper-back', 'lats'],
    secondary: ['biceps', 'rear-delts'],
    measure: 'reps',
    steps: ['Rücken gerade halten, Blick schräg nach unten.', 'Gewicht oder Griff zur unteren Rippe ziehen, Ellbogen nah am Körper.', 'Kontrolliert ablassen, bis der Arm gestreckt ist.'],
    mistakes: ['Runder Rücken.', 'Schwung aus dem Oberkörper.'],
    safety: ['Gewicht so wählen, dass der Rücken die ganze Zeit gerade bleibt.'],
    chain: false,
  },
  [
    ['band-row', 'Rudern mit Band', 'Band Row', 1, 'Band vor dem Körper befestigen und zu sich ziehen – gelenkschonend und überall möglich.', 'Band in Brusthöhe befestigen oder sitzend um die Füße legen, Enden greifen.', { requires: ['bands'] }],
    ['db-one-arm-row', 'Einarmiges Kurzhantelrudern', 'One-arm Dumbbell Row', 2, 'Klassisches Rudern mit Abstützen auf einer Bank oder Erhöhung.', 'Eine Hand und ein Knie auf eine Bank oder stabile Erhöhung, Kurzhantel in der freien Hand.', { requires: ['dumbbells'], perSide: true }],
    ['kb-row', 'Kettlebell-Rudern', 'Kettlebell Row', 2, 'Einarmiges Rudern mit der Kettlebell im Ausfallschritt.', 'Ausfallschrittstellung, Unterarm auf dem vorderen Oberschenkel, Kettlebell in der anderen Hand.', { requires: ['kettlebell'], perSide: true }],
    ['db-bent-over-row', 'Vorgebeugtes Rudern mit Kurzhanteln', 'Bent-over Dumbbell Row', 3, 'Beidarmiges Rudern im vorgebeugten Stand.', 'Hüftbreit stehen, Knie leicht gebeugt, Oberkörper mit geradem Rücken etwa 45° vorbeugen.', { requires: ['dumbbells'], secondary: ['biceps', 'rear-delts', 'lower-back', 'hamstrings'] }],
    ['barbell-row', 'Langhantelrudern', 'Barbell Row', 4, 'Rudern mit der Langhantel – nur mit sauberer Technik und angemessenem Gewicht.', 'Hüftbreit stehen, Langhantel schulterbreit greifen, Oberkörper mit geradem Rücken etwa 45° vorbeugen.', { requires: ['barbell'], secondary: ['biceps', 'rear-delts', 'lower-back', 'hamstrings'], safety: ['Technik zuerst mit leichtem Gewicht oder der leeren Stange lernen.'] }],
  ],
);

export const REAR_DELT = family(
  {
    family: 'rear-delt',
    category: 'shoulders',
    pattern: 'horizontal-pull',
    primary: ['rear-delts', 'upper-back'],
    secondary: [],
    measure: 'reps',
    steps: ['Arme leicht gebeugt fixieren.', 'Arme in einem Bogen nach außen-hinten führen, bis die Schulterblätter zusammenkommen.', 'Langsam zurück.'],
    mistakes: ['Schultern ziehen zu den Ohren.', 'Zu viel Gewicht und Schwung.'],
    safety: ['Leicht beginnen – die hinteren Schultermuskeln sind klein.'],
    chain: false,
  },
  [
    ['band-pull-apart', 'Band Pull-apart', 'Band Pull-apart', 1, 'Band vor der Brust auseinanderziehen – stärkt die Haltung, gut zum Aufwärmen.', 'Band schulterbreit vor der Brust greifen, Arme gestreckt.', { requires: ['bands'] }],
    ['band-face-pull', 'Face Pull mit Band', 'Band Face Pull', 2, 'Band auf Gesichtshöhe zum Gesicht ziehen und die Arme nach außen drehen – Schultergesundheit.', 'Band auf Kopfhöhe befestigen, Enden im Obergriff greifen.', { requires: ['bands'], steps: ['Ellbogen hoch halten.', 'Band Richtung Stirn ziehen und am Ende die Hände nach hinten-oben drehen.', 'Kontrolliert zurück.'] }],
    ['db-reverse-fly', 'Reverse Flys mit Kurzhanteln', 'Dumbbell Reverse Fly', 2, 'Vorgebeugt die Arme seitlich anheben – für die hintere Schulter.', 'Mit geradem Rücken vorbeugen, leichte Kurzhanteln hängen unter den Schultern.', { requires: ['dumbbells'] }],
    ['prone-y-t-raise', 'Y-T-Heben in Bauchlage', 'Prone Y-T Raise', 1, 'In Bauchlage die Arme in Y- und T-Form anheben – Haltung und Schulterblattkontrolle ohne Geräte.', 'Auf den Bauch legen, Stirn auf einem Handtuch, Arme in Y-Form nach vorn.', { steps: ['Daumen zeigen nach oben, Arme gestreckt einige Zentimeter anheben und kurz halten.', 'Ablegen, Arme seitlich in T-Form bringen und erneut anheben.', 'Abwechselnd wiederholen.'] }],
    ['reverse-snow-angel', 'Reverse Snow Angels', 'Reverse Snow Angel', 1, 'In Bauchlage die Arme knapp über dem Boden von der Hüfte über den Kopf führen.', 'Auf den Bauch legen, Arme neben der Hüfte, Handflächen nach unten.', { steps: ['Brust und Arme leicht anheben.', 'Arme in einem großen Bogen über die Seite nach vorn über den Kopf führen.', 'Auf dem gleichen Weg zurück.'] }],
  ],
);

export const BICEPS = family(
  {
    family: 'biceps',
    category: 'biceps',
    pattern: 'isolation',
    primary: ['biceps'],
    secondary: ['forearms'],
    measure: 'reps',
    steps: ['Ellbogen bleiben seitlich am Körper.', 'Unterarme nach oben beugen, ohne den Oberkörper zurückzulehnen.', 'Langsam bis zur fast vollständigen Streckung senken.'],
    mistakes: ['Schwung mit dem Rücken.', 'Ellbogen wandern nach vorn.'],
    safety: ['Gewicht so wählen, dass jede Wiederholung kontrolliert ist.'],
    chain: false,
  },
  [
    ['band-curl', 'Bizepscurl mit Band', 'Band Curl', 1, 'Band unter den Füßen, Enden nach oben beugen.', 'Mit beiden Füßen auf das Band stellen, Enden im Untergriff.', { requires: ['bands'] }],
    ['db-curl', 'Kurzhantel-Bizepscurl', 'Dumbbell Curl', 1, 'Die klassische Bizepsübung mit Kurzhanteln.', 'Aufrecht stehen, Kurzhanteln im Untergriff seitlich am Körper.', { requires: ['dumbbells'] }],
    ['db-hammer-curl', 'Hammercurl', 'Hammer Curl', 1, 'Curl im Neutralgriff – trainiert zusätzlich Oberarm- und Unterarmmuskeln.', 'Kurzhanteln mit zueinander zeigenden Handflächen seitlich halten.', { requires: ['dumbbells'], primary: ['biceps', 'forearms'] }],
    ['towel-isometric-curl', 'Isometrischer Handtuch-Curl', 'Towel Isometric Curl', 1, 'Mit einem Fuß im Handtuch gegen den Widerstand ziehen und halten – ganz ohne Gewichte.', 'Ein Handtuch unter einen Fuß legen, Enden greifen, Ellbogen etwa 90° gebeugt.', { measure: 'time', steps: ['Mit dem Bizeps kräftig nach oben ziehen, der Fuß hält dagegen.', 'Spannung gleichmäßig halten und ruhig weiteratmen.'] }],
    ['chin-up-hold', 'Halten im Untergriff (Chin-up Hold)', 'Chin-up Hold', 2, 'Halten mit dem Kinn über der Stange im Untergriff – Bizeps unter hoher Spannung.', 'Mit Hilfe einer Erhöhung im Untergriff in die obere Position kommen.', { requires: ['pullup-bar'], measure: 'time', primary: ['biceps', 'lats'], steps: ['Schultern nach unten ziehen, Kinn über der Stange.', 'Ruhig halten und zum Beenden langsam absenken.'] }],
    ['bodyweight-curl', 'Körpergewichts-Curl', 'Bodyweight Curl', 3, 'An einer tiefen Stange oder Ringen den Körper nur durch Beugen der Ellbogen heranziehen.', 'Unter eine Stange oder Ringe legen, Untergriff, Körper gestreckt.', { requiresAny: ['low-bar', 'rings'], steps: ['Oberarme ruhig halten.', 'Nur in den Ellbogen beugen und die Stirn zu den Händen ziehen.', 'Kontrolliert zurück.'] }],
  ],
);

export const GRIP = family(
  {
    family: 'grip',
    category: 'forearms',
    pattern: 'isolation',
    primary: ['forearms'],
    secondary: [],
    measure: 'reps',
    steps: ['Unterarme ablegen oder ruhig halten.', 'Nur das Handgelenk bewegen.', 'Langsam zurück in die Ausgangsposition.'],
    mistakes: ['Zu schweres Gewicht mit ruckartiger Bewegung.'],
    safety: ['Bei Handgelenkschmerzen pausieren.'],
    chain: false,
  },
  [
    ['db-wrist-curl', 'Handgelenkbeugen', 'Wrist Curl', 1, 'Unterarme auf den Oberschenkeln, Kurzhanteln im Untergriff mit dem Handgelenk anheben.', 'Sitzen, Unterarme auf den Oberschenkeln, Handgelenke über den Knien.', { requires: ['dumbbells'] }],
    ['db-reverse-wrist-curl', 'Handgelenkstrecken', 'Reverse Wrist Curl', 1, 'Gleiche Bewegung im Obergriff – für die Streckmuskeln, Ausgleich zu viel Greifen.', 'Sitzen, Unterarme auf den Oberschenkeln, Obergriff.', { requires: ['dumbbells'] }],
    ['band-finger-extension', 'Fingerstrecken mit Gummiband', 'Finger Extension', 1, 'Ein Gummiband um die Finger legen und die Finger spreizen – Ausgleich für die Greifmuskeln.', 'Kleines Gummiband oder Widerstandsband um die gestreckten Finger einer Hand legen.', { requires: ['bands'], perSide: true, steps: ['Finger gegen den Widerstand weit spreizen.', 'Langsam zurückführen.'] }],
    ['farmers-carry', 'Farmer’s Walk', 'Farmer’s Carry', 2, 'Schwere Gewichte in beiden Händen aufrecht tragen – Griff, Rumpf und Haltung.', 'Kurzhanteln oder Kettlebells neben den Füßen mit geradem Rücken aufheben.', { requiresAny: ['dumbbells', 'kettlebell'], measure: 'time', pattern: 'carry', primary: ['forearms', 'upper-back'], secondary: ['deep-core', 'glutes'], steps: ['Aufrecht stehen, Schultern nach unten und hinten.', 'Mit kurzen, kontrollierten Schritten gehen.', 'Zum Abstellen in die Knie gehen, Rücken gerade.'], category: 'grip' }],
    ['suitcase-carry', 'Einseitiges Tragen (Suitcase Carry)', 'Suitcase Carry', 2, 'Gewicht nur auf einer Seite tragen, ohne sich zur Seite zu neigen – Rumpfstabilität.', 'Eine Kurzhantel oder Kettlebell seitlich aufheben.', { requiresAny: ['dumbbells', 'kettlebell'], measure: 'time', perSide: true, pattern: 'carry', primary: ['obliques', 'forearms'], secondary: ['deep-core', 'glute-med'], steps: ['Aufrecht bleiben, Schultern waagerecht.', 'Kontrolliert gehen, dann Seite wechseln.'], category: 'core' }],
  ],
);
