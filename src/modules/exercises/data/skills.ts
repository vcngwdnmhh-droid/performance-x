import { family } from './builder';

export const HANDSTAND = family(
  {
    family: 'handstand',
    category: 'skills',
    pattern: 'skill-static',
    primary: ['front-delts', 'side-delts', 'triceps'],
    secondary: ['serratus', 'upper-back', 'deep-core', 'forearms'],
    measure: 'time',
    steps: ['Hände schulterbreit, Finger gespreizt, Druck über die ganze Hand.', 'Schultern aktiv zu den Ohren schieben, Arme gestreckt.', 'Bauch und Gesäß anspannen, Körper möglichst gerade.'],
    mistakes: ['Hohlkreuz („Bananen-Handstand“).', 'Schultern geben nach, Ellbogen beugen sich.'],
    safety: ['Handgelenke immer vorher aufwärmen.', 'Abrollen oder seitliches Aussteigen vorher üben; freie Fläche ohne Hindernisse.', 'Bei Kopfschmerzen oder Schwindel beenden.'],
  },
  [
    ['wall-plank', 'Wand-Plank (Füße an der Wand)', 'Wall Plank', 1, 'Im hohen Stütz die Füße an der Wand hochsetzen – erste Gewöhnung ans Gewicht auf den Händen.', 'Hoher Stütz mit den Füßen an der Wand, dann die Füße auf Hüfthöhe an der Wand hochsetzen.'],
    ['wall-walk', 'Wall Walk', 'Wall Walk', 2, 'Mit den Füßen die Wand hoch- und mit den Händen heranlaufen.', 'Hoher Stütz mit den Füßen an der Wand.', { measure: 'reps', steps: ['Füße schrittweise die Wand hochlaufen, Hände näher zur Wand setzen.', 'Nur so weit gehen, wie es sich sicher anfühlt.', 'Auf dem gleichen Weg zurück.'] }],
    ['chest-to-wall-handstand', 'Handstand mit Bauch zur Wand', 'Chest-to-wall Handstand', 3, 'Über den Wall Walk in den Handstand mit Bauch zur Wand – fördert die gerade Linie.', 'Über einen Wall Walk in den Handstand gehen, Hände 10–20 cm von der Wand.'],
    ['back-to-wall-handstand', 'Handstand mit Rücken zur Wand', 'Back-to-wall Handstand', 3, 'Mit Schwung in den Handstand, die Fersen lehnen an der Wand.', 'Hände etwa eine Handlänge vor der Wand aufsetzen und mit einem Bein hochschwingen.', { safety: ['Erst üben, wenn der Ausstieg seitlich sicher klappt.'] }],
    ['crow-pose', 'Krähe (Crow Pose)', 'Crow Pose', 2, 'Knie auf den Oberarmen, Gewicht auf die Hände verlagern – Balance auf den Händen.', 'Tief hocken, Hände schulterbreit vor die Füße, Knie an die Außenseite der Oberarme.', { steps: ['Oberkörper nach vorn lehnen, Blick nach vorn.', 'Füße nacheinander vom Boden lösen.', 'Gleichgewicht halten.'], safety: ['Ein Kissen vor den Kopf legen.'] }],
    ['frog-stand', 'Frog Stand', 'Frog Stand', 2, 'Knie auf den Ellbogen ablegen und auf den Händen balancieren.', 'Tief hocken, Hände schulterbreit, Knie auf die Außenseite der Ellbogen.', { steps: ['Ellbogen leicht beugen, nach vorn lehnen.', 'Füße abheben und balancieren.', 'Ruhig atmen.'] }],
    ['tuck-handstand-wall', 'Tuck-Handstand an der Wand', 'Wall Tuck Handstand', 4, 'Aus dem Handstand an der Wand die Beine anziehen und kurz frei balancieren.', 'Handstand mit Rücken zur Wand.', { cue: 'Knie zur Brust ziehen und die Füße kurz von der Wand lösen.' }],
    ['freestanding-handstand', 'Freier Handstand', 'Freestanding Handstand', 5, 'Handstand ohne Wand – Balance über die Finger und Handballen.', 'Freie Fläche, Weichboden oder Rasen.', { safety: ['Abrollen oder seitliches Aussteigen muss sicher sitzen.'] }],
  ],
);

export const PLANCHE = family(
  {
    family: 'planche',
    category: 'skills',
    pattern: 'skill-static',
    primary: ['front-delts', 'serratus'],
    secondary: ['chest', 'triceps', 'deep-core', 'forearms'],
    measure: 'time',
    steps: ['Arme gestreckt, Schultern weit vor die Hände.', 'Schulterblätter auseinanderschieben (oberer Rücken leicht rund).', 'Hüfte hoch halten und ruhig atmen.'],
    mistakes: ['Ellbogen werden gebeugt.', 'Schulterblätter fallen zusammen.'],
    safety: ['Die Planche belastet Handgelenke und Ellbogen sehr stark: kurze Sätze, lange Pausen, langsam steigern.', 'Handgelenke vorher gründlich aufwärmen.'],
  },
  [
    ['planche-lean', 'Planche Lean', 'Planche Lean', 2, 'Im hohen Stütz die Schultern nach vorn über die Hände lehnen.', 'Hoher Stütz, Finger leicht nach außen oder hinten gedreht.', { steps: ['Schultern langsam nach vorn schieben, Füße auf den Zehenspitzen.', 'Arme gestreckt lassen.', 'Position halten.'] }],
    ['frog-stand-planche', 'Frog-Stand mit gestreckten Armen', 'Straight-arm Frog Stand', 3, 'Frog Stand mit gestreckten Armen – Brücke zur Tuck-Planche.', 'Tief hocken, Hände schulterbreit, Knie außen an die Oberarme.', { requires: ['parallettes'] }],
    ['tuck-planche', 'Tuck Planche', 'Tuck Planche', 4, 'Knie eng angezogen, Körper waagerecht auf gestreckten Armen.', 'Hände auf Parallettes oder Boden schulterbreit.'],
    ['advanced-tuck-planche', 'Advanced Tuck Planche', 'Advanced Tuck Planche', 5, 'Tuck Planche mit flachem Rücken und geöffneter Hüfte.', 'Aus der Tuck Planche den Rücken flach machen.'],
  ],
);

export const FRONT_LEVER = family(
  {
    family: 'front-lever',
    category: 'skills',
    pattern: 'skill-static',
    primary: ['lats', 'abs'],
    secondary: ['upper-back', 'rear-delts', 'deep-core', 'forearms'],
    measure: 'time',
    requires: ['pullup-bar'],
    steps: ['Arme gestreckt, Schulterblätter nach unten ziehen.', 'Körper nach hinten in die Waagerechte bringen.', 'Position halten und kontrolliert ablassen.'],
    mistakes: ['Ellbogen beugen.', 'Hüfte hängt nach unten.'],
    safety: ['Kurze Sätze mit langen Pausen.', 'Bei Ellbogenschmerzen pausieren.'],
  },
  [
    ['front-lever-raise-tuck', 'Tuck-Front-Lever-Heben', 'Tuck Front Lever Raise', 2, 'Aus dem Hang mit angezogenen Knien den Körper nach hinten in die Waagerechte heben.', 'Aktiv hängen, Knie zur Brust.', { measure: 'reps' }],
    ['tuck-front-lever', 'Tuck Front Lever', 'Tuck Front Lever', 3, 'Körper waagerecht mit eng angezogenen Knien.', 'Aktiv hängen, Knie zur Brust.'],
    ['advanced-tuck-front-lever', 'Advanced Tuck Front Lever', 'Advanced Tuck Front Lever', 4, 'Wie Tuck, aber mit flachem Rücken – längerer Hebel.', 'Aktiv hängen.'],
    ['one-leg-front-lever', 'Front Lever mit einem Bein', 'Single-leg Front Lever', 5, 'Ein Bein gestreckt, eins angezogen.', 'Aktiv hängen.', { perSide: true }],
  ],
);

export const BACK_LEVER = family(
  {
    family: 'back-lever',
    category: 'skills',
    pattern: 'skill-static',
    primary: ['chest', 'front-delts', 'biceps'],
    secondary: ['lower-back', 'deep-core'],
    measure: 'time',
    requiresAny: ['rings', 'pullup-bar'],
    steps: ['Arme gestreckt.', 'Durch die Beine nach hinten drehen, bis der Körper mit dem Bauch nach unten zeigt.', 'Langsam zurück.'],
    mistakes: ['Zu schnell in die Dehnung gehen.', 'Ellbogen beugen.'],
    safety: ['Belastet die Schulter in Dehnung stark – Bewegungsumfang langsam steigern.', 'Unbedingt vorher Schulter aufwärmen.'],
  },
  [
    ['german-hang', 'German Hang', 'German Hang', 3, 'Nach hinten durchgedrehter Hang – Schulterdehnung als Vorbereitung auf den Back Lever.', 'An die Stange oder Ringe hängen, Knie zur Brust ziehen.', { steps: ['Langsam durch die Arme nach hinten drehen.', 'Füße Richtung Boden senken, nur so weit es angenehm ist.', 'Kurz halten und auf dem gleichen Weg zurück.'] }],
    ['skin-the-cat', 'Skin the Cat', 'Skin the Cat', 3, 'Durchdrehen bis in den German Hang und zurück.', 'Aktiv hängen.', { measure: 'reps' }],
    ['tuck-back-lever', 'Tuck Back Lever', 'Tuck Back Lever', 4, 'Waagerechte Bauchlage im Hang mit angezogenen Knien.', 'Über Skin the Cat in die Position kommen.'],
  ],
);

export const MUSCLE_UP = family(
  {
    family: 'muscle-up',
    category: 'skills',
    pattern: 'skill-dynamic',
    primary: ['lats', 'chest', 'triceps'],
    secondary: ['biceps', 'upper-back', 'front-delts', 'abs'],
    measure: 'reps',
    requires: ['pullup-bar'],
    steps: ['Kraftvoll ziehen, bis die Brust über die Stange kommt.', 'Handgelenke über die Stange drehen und den Oberkörper nach vorn bringen.', 'In den Stütz hochdrücken und kontrolliert ablassen.'],
    mistakes: ['Ein Arm vor dem anderen (Chicken Wing).', 'Zu wenig Zughöhe.'],
    safety: ['Erst ab etwa 8 sauberen Klimmzügen und Brust-zur-Stange-Klimmzügen.', 'Belastung für Ellbogen beachten.'],
  },
  [
    ['muscle-up-transition-low', 'Muscle-up-Übergang an tiefer Stange', 'Low-bar Muscle-up Transition', 3, 'Den Übergang mit Füßen am Boden an einer tiefen Stange lernen.', 'Vor eine hüft- bis brusthohe Stange knien oder stellen.', { requires: ['low-bar'] }],
    ['negative-muscle-up', 'Negativer Muscle-up', 'Negative Muscle-up', 4, 'Aus dem Stütz über der Stange langsam durch den Übergang ablassen.', 'Mit Hilfe einer Erhöhung in den Stütz über der Stange kommen.'],
    ['band-assisted-muscle-up', 'Muscle-up mit Band', 'Band-assisted Muscle-up', 4, 'Ein Band unterstützt die schwierige Übergangsphase.', 'Band an der Stange befestigen, Knie oder Fuß in die Schlaufe.', { requires: ['pullup-bar', 'bands'] }],
    ['muscle-up', 'Muscle-up', 'Muscle-up', 5, 'Vom Hang in den Stütz über die Stange – Kraft, Schnelligkeit und Technik.', 'An die Stange hängen, Griff etwa schulterbreit.'],
  ],
);

export const ELBOW_LEVER = family(
  {
    family: 'elbow-lever',
    category: 'skills',
    pattern: 'skill-static',
    primary: ['abs', 'front-delts'],
    secondary: ['triceps', 'forearms', 'lower-back'],
    measure: 'time',
    steps: ['Ellbogen in die Hüfte (seitlich des Bauchnabels) drücken.', 'Gewicht nach vorn verlagern, bis die Füße abheben.', 'Körper waagerecht halten.'],
    mistakes: ['Ellbogen rutschen auseinander.'],
    safety: ['Weiche Unterlage vor dem Gesicht.', 'Handgelenke aufwärmen.'],
  },
  [
    ['elbow-lever-one-leg', 'Elbow Lever mit Fußkontakt', 'Supported Elbow Lever', 3, 'Erste Stufe mit einer Fußspitze am Boden.', 'Hocken, Hände mit Fingern nach hinten oder zur Seite aufsetzen.'],
    ['elbow-lever', 'Elbow Lever', 'Elbow Lever', 4, 'Waagerechter Körper, gestützt auf den Ellbogen.', 'Hände schulterbreit, Finger zur Seite oder nach hinten.'],
  ],
);

/* Shoulder & chest with equipment, non-progression alternatives. */

export const SHOULDER_WEIGHTED = family(
  {
    family: 'shoulder-weighted',
    category: 'shoulders',
    pattern: 'vertical-push',
    primary: ['front-delts', 'side-delts'],
    secondary: ['triceps', 'upper-back', 'deep-core'],
    measure: 'reps',
    steps: ['Rippen nach unten, Gesäß angespannt – kein Hohlkreuz.', 'Gewicht oder Griff senkrecht über den Kopf drücken.', 'Kontrolliert bis auf Schulterhöhe zurück.'],
    mistakes: ['Hohlkreuz beim Drücken.', 'Gewicht vor dem Körper statt darüber.'],
    safety: ['Gewicht so wählen, dass der Rumpf stabil bleibt.'],
    chain: false,
  },
  [
    ['band-overhead-press', 'Schulterdrücken mit Band', 'Band Overhead Press', 1, 'Band unter den Füßen, Enden über den Kopf drücken.', 'Auf das Band stellen, Enden auf Schulterhöhe halten.', { requires: ['bands'] }],
    ['db-shoulder-press', 'Kurzhantel-Schulterdrücken', 'Dumbbell Shoulder Press', 2, 'Kurzhanteln im Stehen oder Sitzen über den Kopf drücken.', 'Kurzhanteln auf Schulterhöhe, Handflächen nach vorn oder zueinander.', { requires: ['dumbbells'] }],
    ['kb-press', 'Kettlebell-Schulterdrücken', 'Kettlebell Press', 2, 'Einarmiges Drücken der Kettlebell über Kopf.', 'Kettlebell in der Rack-Position an der Schulter.', { requires: ['kettlebell'], perSide: true }],
    ['db-lateral-raise', 'Seitheben', 'Dumbbell Lateral Raise', 1, 'Arme seitlich bis auf Schulterhöhe heben – seitliche Schulter.', 'Leichte Kurzhanteln seitlich am Körper.', { requires: ['dumbbells'], pattern: 'isolation', primary: ['side-delts'], secondary: ['upper-back'], steps: ['Ellbogen leicht gebeugt.', 'Arme seitlich bis auf Schulterhöhe heben.', 'Langsam senken.'] }],
    ['band-lateral-raise', 'Seitheben mit Band', 'Band Lateral Raise', 1, 'Seitheben mit Widerstandsband.', 'Auf das Band stellen, Enden seitlich halten.', { requires: ['bands'], pattern: 'isolation', primary: ['side-delts'], secondary: [], steps: ['Arme seitlich bis auf Schulterhöhe heben.', 'Langsam senken.'] }],
    ['db-front-raise', 'Frontheben', 'Dumbbell Front Raise', 1, 'Arme gestreckt nach vorn bis auf Schulterhöhe heben.', 'Leichte Kurzhanteln vor den Oberschenkeln.', { requires: ['dumbbells'], pattern: 'isolation', primary: ['front-delts'], secondary: [], steps: ['Arme leicht gebeugt nach vorn heben.', 'Bis Schulterhöhe.', 'Langsam senken.'] }],
    ['band-external-rotation', 'Außenrotation mit Band', 'Band External Rotation', 1, 'Unterarm gegen das Band nach außen drehen – schützt die Rotatorenmanschette.', 'Band auf Ellbogenhöhe seitlich befestigen, Ellbogen 90° am Körper, ein Handtuch zwischen Ellbogen und Rumpf.', { requires: ['bands'], perSide: true, pattern: 'isolation', primary: ['rear-delts'], secondary: ['upper-back'], steps: ['Ellbogen bleibt am Körper.', 'Unterarm nach außen drehen.', 'Langsam zurück.'] }],
    ['wall-slide', 'Wall Slides', 'Wall Slide', 1, 'Mit Rücken und Armen an der Wand die Arme hochschieben – Haltung und Schulterblattkontrolle.', 'Mit Rücken, Hinterkopf und Armen (in U-Form) an eine Wand lehnen.', { pattern: 'mobility', primary: ['serratus', 'upper-back'], secondary: ['rear-delts'], steps: ['Unteren Rücken flach an der Wand halten.', 'Arme an der Wand nach oben schieben, so weit der Kontakt bleibt.', 'Langsam zurück.'] }],
    ['barbell-overhead-press', 'Schulterdrücken mit Langhantel', 'Barbell Overhead Press', 3, 'Langhantel im Stand über Kopf drücken – Technik mit leichtem Gewicht lernen.', 'Langhantel etwas breiter als schulterbreit auf Schulterhöhe halten.', { requires: ['barbell'], safety: ['Mit leerer Stange beginnen.'] }],
  ],
);

export const CHEST_WEIGHTED = family(
  {
    family: 'chest-weighted',
    category: 'chest',
    pattern: 'horizontal-push',
    primary: ['chest'],
    secondary: ['triceps', 'front-delts'],
    measure: 'reps',
    steps: ['Schulterblätter leicht zusammen und nach unten.', 'Gewicht kontrolliert zur Brust senken.', 'Gleichmäßig nach oben drücken.'],
    mistakes: ['Ellbogen 90° zur Seite.', 'Gewicht fallen lassen.'],
    safety: ['Gewicht so wählen, dass jede Wiederholung kontrolliert ist.'],
    chain: false,
  },
  [
    ['band-chest-press', 'Brustdrücken mit Band', 'Band Chest Press', 1, 'Band hinter dem Rücken, nach vorn drücken.', 'Band auf Brusthöhe hinter dir befestigen oder um den oberen Rücken legen, Enden greifen.', { requires: ['bands'] }],
    ['db-floor-press', 'Bodendrücken mit Kurzhanteln', 'Dumbbell Floor Press', 2, 'Kurzhanteln am Boden liegend drücken – begrenzt den Weg, schont die Schulter.', 'Rückenlage, Knie gebeugt, Kurzhanteln über der Brust.', { requires: ['dumbbells'] }],
    ['db-bench-press', 'Kurzhantel-Bankdrücken', 'Dumbbell Bench Press', 2, 'Kurzhanteln auf der Bank liegend drücken.', 'Rücklings auf eine Bank, Füße am Boden, Kurzhanteln über der Brust.', { requires: ['dumbbells', 'bench'] }],
    ['db-fly', 'Kurzhantel-Flys', 'Dumbbell Fly', 2, 'Arme leicht gebeugt in einem Bogen öffnen und schließen – Brustdehnung.', 'Rücklings auf Bank oder Boden, Kurzhanteln über der Brust, Ellbogen leicht gebeugt.', { requires: ['dumbbells'], pattern: 'isolation', steps: ['Arme in einem weiten Bogen seitlich senken.', 'Nur so tief, wie es die Schulter angenehm erlaubt.', 'Im Bogen zurückführen.'] }],
    ['barbell-bench-press', 'Bankdrücken mit Langhantel', 'Barbell Bench Press', 3, 'Klassisches Bankdrücken – nur mit Sicherung und sauberer Technik.', 'Rücklings auf die Bank, Augen unter der Stange, Griff etwas breiter als schulterbreit.', { requires: ['barbell', 'bench'], safety: ['Immer mit Partner oder Sicherheitsablagen.', 'Kein Maximalversuch.'] }],
  ],
);
