import { family } from './builder';

export const PUSH_UPS = family(
  {
    family: 'push-up',
    category: 'chest',
    pattern: 'horizontal-push',
    primary: ['chest'],
    secondary: ['triceps', 'front-delts', 'serratus', 'deep-core'],
    measure: 'reps',
    steps: [
      'Hände etwa schulterbreit aufsetzen, Finger zeigen nach vorn. Gesäß und Bauch anspannen, sodass Kopf, Rumpf und Beine eine Linie bilden.',
      'Kontrolliert absenken, bis die Brust nahe an die Stützfläche kommt. Die Ellbogen zeigen dabei etwa 30–45° schräg nach hinten.',
      'Gleichmäßig hochdrücken, bis die Arme gestreckt sind. Oben die Schulterblätter leicht auseinanderschieben.',
    ],
    mistakes: [
      'Hüfte hängt durch oder ragt nach oben – die Körperlinie geht verloren.',
      'Ellbogen zeigen 90° zur Seite und belasten die Schulter unnötig.',
      'Nur halber Bewegungsumfang, Kopf wird nach vorn geschoben.',
    ],
    safety: ['Bei Schmerzen in Schulter oder Handgelenk abbrechen und eine leichtere Variante wählen.', 'Handgelenke vorher kurz mobilisieren.'],
  },
  [
    ['wall-push-up', 'Wand-Liegestütz', 'Wall Push-up', 1, 'Einstiegsvariante im Stehen: wenig Gewicht auf den Armen, ideal zum Erlernen der Körperspannung.', 'Mit etwa einer Armlänge Abstand vor eine Wand stellen und die Hände in Brusthöhe an die Wand legen.'],
    ['knee-push-up', 'Knie-Liegestütz', 'Knee Push-up', 1, 'Liegestütz mit Knien am Boden. Verkürzt den Hebel, die Bewegung bleibt dieselbe.', 'In den Stütz gehen und die Knie hinter der Hüfte auf eine weiche Unterlage setzen; Hüfte gestreckt lassen.'],
    ['incline-push-up-high', 'Liegestütz an hoher Erhöhung', 'High Incline Push-up', 1, 'Hände auf Tischhöhe – deutlich leichter als am Boden, aber schon mit ganzer Körperlinie.', 'Hände auf eine stabile Erhöhung in etwa Hüfthöhe stützen (z. B. stabiler Tisch, Fensterbank), Füße nach hinten setzen.', { requires: ['furniture'] }],
    ['incline-push-up', 'Liegestütz an Erhöhung', 'Incline Push-up', 2, 'Hände auf Kniehöhe. Brückenübung zwischen Knie- und normalem Liegestütz.', 'Hände auf einen stabilen Stuhl, eine Bank oder Stufe in Kniehöhe setzen, Füße nach hinten.', { requires: ['furniture'] }],
    ['push-up', 'Liegestütz', 'Push-up', 2, 'Die klassische Grundübung für Brust, Trizeps und vordere Schulter mit Ganzkörperspannung.', 'In den hohen Stütz gehen: Hände unter den Schultern, Füße hüftbreit, Zehen aufgestellt.'],
    ['wide-push-up', 'Breiter Liegestütz', 'Wide Push-up', 2, 'Breiterer Griff verlagert die Belastung stärker auf die Brust und verkürzt den Weg.', 'Hände etwa eineinhalb Schulterbreiten auseinander aufsetzen, Finger leicht nach außen gedreht.'],
    ['close-grip-push-up', 'Enger Liegestütz', 'Close-grip Push-up', 3, 'Enger Griff mit Ellbogen nah am Körper – mehr Trizeps-Arbeit.', 'Hände knapp innerhalb der Schulterbreite aufsetzen; Ellbogen während der Bewegung am Körper führen.', { primary: ['triceps', 'chest'] }],
    ['diamond-push-up', 'Diamant-Liegestütz', 'Diamond Push-up', 3, 'Daumen und Zeigefinger bilden eine Raute unter der Brust. Sehr trizepslastig.', 'Hände unter dem Brustbein zusammenführen, sodass Daumen und Zeigefinger eine Raute bilden.', { primary: ['triceps', 'chest'], safety: ['Wenn die Handgelenke schmerzen, auf den engen Liegestütz ausweichen.'] }],
    ['decline-push-up', 'Liegestütz mit erhöhten Füßen', 'Decline Push-up', 3, 'Füße erhöht – mehr Gewicht auf den Armen und mehr Arbeit für obere Brust und Schulter.', 'Füße auf eine stabile Erhöhung in Kniehöhe legen, Hände am Boden unter den Schultern.', { requires: ['furniture'], secondary: ['front-delts', 'triceps', 'serratus', 'deep-core'] }],
    ['pause-push-up', 'Liegestütz mit Pause', 'Pause Push-up', 3, 'Zwei Sekunden Halt in der tiefsten Position – nimmt den Schwung und stärkt den schwierigsten Punkt.', 'Normale Liegestützposition einnehmen.', { cue: 'Unten zwei Sekunden halten, ohne abzulegen, dann hochdrücken.' }],
    ['tempo-push-up', 'Tempo-Liegestütz (3-1-1)', 'Tempo Push-up', 3, 'Drei Sekunden absenken, kurz halten, zügig hoch – mehr Spannungszeit bei gleicher Wiederholungszahl.', 'Normale Liegestützposition einnehmen.', { cue: 'Absenken auf drei Sekunden zählen, eine Sekunde unten halten, in einer Sekunde hochdrücken.' }],
    ['deficit-push-up', 'Defizit-Liegestütz', 'Deficit Push-up', 3, 'Auf Parallettes oder Griffen – die Brust kann tiefer als die Hände sinken, größerer Bewegungsumfang.', 'Hände auf Parallettes oder Liegestützgriffe setzen.', { requires: ['parallettes'], safety: ['Nur so tief gehen, wie es die Schulter schmerzfrei erlaubt.'] }],
    ['spiderman-push-up', 'Spiderman-Liegestütz', 'Spiderman Push-up', 3, 'Beim Absenken ein Knie seitlich zum Ellbogen ziehen – zusätzliche Arbeit für Rumpf und Hüftbeweglichkeit.', 'Normale Liegestützposition einnehmen.', { cue: 'Beim Absenken das Knie außen Richtung Ellbogen führen, beim Hochdrücken zurücksetzen; Seiten abwechseln.', secondary: ['triceps', 'obliques', 'hip-flexors', 'front-delts'] }],
    ['hindu-push-up', 'Hindu-Liegestütz', 'Hindu Push-up', 3, 'Fließende Bewegung vom herabschauenden Hund in die Kobra – Schulterkraft und Beweglichkeit.', 'Aus dem Liegestütz die Hüfte hoch in ein umgekehrtes V schieben.', { steps: ['Brust in einem Bogen dicht über dem Boden nach vorn schieben und die Hüfte absenken.', 'In der Kobraposition die Arme strecken, dann über den gleichen Weg oder direkt zurück ins V schieben.'], primary: ['chest', 'front-delts'], secondary: ['triceps', 'lower-back', 'serratus'] }],
    ['ring-push-up', 'Ring-Liegestütz', 'Ring Push-up', 3, 'Instabile Ringe fordern zusätzliche Stabilisierung der Schulter.', 'Ringe knapp über dem Boden einhängen und in den Stütz gehen.', { requires: ['rings'], cue: 'Oben die Ringe leicht nach außen drehen und die Arme ganz strecken.' }],
    ['archer-push-up', 'Archer-Liegestütz', 'Archer Push-up', 4, 'Ein Arm arbeitet, der andere bleibt gestreckt zur Seite – Vorstufe zum einarmigen Liegestütz.', 'Hände sehr breit aufsetzen.', { cue: 'Zu einer Seite absenken, der andere Arm bleibt gestreckt; Seiten abwechseln.', perSide: true }],
    ['pseudo-planche-push-up', 'Pseudo-Planche-Liegestütz', 'Pseudo Planche Push-up', 4, 'Hände auf Hüfthöhe, Körper nach vorn gelehnt – starke Belastung der vorderen Schulter, Planche-Vorbereitung.', 'Hände neben der Hüfte aufsetzen, Finger zur Seite oder nach hinten gedreht, Schultern deutlich vor die Hände lehnen.', { primary: ['front-delts', 'chest'], safety: ['Handgelenke vorher gründlich aufwärmen; Vorlage langsam steigern.'] }],
    ['typewriter-push-up', 'Typewriter-Liegestütz', 'Typewriter Push-up', 4, 'Unten seitlich von einer Hand zur anderen schieben – hohe Kraftausdauer im tiefen Bereich.', 'Breite Liegestützposition einnehmen.', { cue: 'Unten den Oberkörper seitlich über eine Hand schieben, dann zur anderen, erst danach hochdrücken.' }],
    ['explosive-push-up', 'Explosiver Liegestütz', 'Explosive Push-up', 4, 'So schnell hochdrücken, dass die Hände kurz abheben – Schnellkraft.', 'Normale Liegestützposition einnehmen.', { cue: 'Kraftvoll hochdrücken, sodass die Hände kurz abheben, weich mit leicht gebeugten Ellbogen landen.', pattern: 'plyometric', safety: ['Nur ausgeruht trainieren; bei unsauberer Landung abbrechen.'] }],
    ['one-arm-incline-push-up', 'Einarmiger Liegestütz an Erhöhung', 'One-arm Incline Push-up', 4, 'Einarmig an einer Erhöhung – Vorstufe zum einarmigen Liegestütz am Boden.', 'Eine Hand mittig auf eine stabile Erhöhung setzen, Füße breit, freie Hand auf den Rücken.', { requires: ['furniture'], perSide: true, cue: 'Hüfte und Schultern parallel zum Boden halten.' }],
    ['clap-push-up', 'Klatsch-Liegestütz', 'Clap Push-up', 5, 'Explosiver Liegestütz mit Klatschen in der Flugphase.', 'Normale Liegestützposition einnehmen.', { cue: 'Explosiv abdrücken, einmal klatschen und mit gebeugten Ellbogen weich landen.', pattern: 'plyometric', safety: ['Auf weicher Unterlage üben; nicht im ermüdeten Zustand.'] }],
    ['one-arm-push-up', 'Einarmiger Liegestütz', 'One-arm Push-up', 5, 'Ein Arm trägt das ganze Gewicht – sehr hohe Anforderung an Kraft und Rumpfstabilität.', 'Füße breiter als schulterbreit, eine Hand unter der Brust, freie Hand auf den Rücken.', { perSide: true, cue: 'Rotation des Rumpfes vermeiden; lieber weniger tief, aber sauber.' }],
  ],
);

export const SCAPULA_PUSH = family(
  {
    family: 'scapula-push',
    category: 'shoulders',
    pattern: 'horizontal-push',
    primary: ['serratus'],
    secondary: ['chest', 'deep-core'],
    measure: 'reps',
    steps: [
      'Arme bleiben die ganze Zeit gestreckt.',
      'Schulterblätter zusammenziehen, sodass der Oberkörper etwas zwischen die Arme sinkt.',
      'Dann aktiv vom Boden wegdrücken, bis der obere Rücken leicht rund wird.',
    ],
    mistakes: ['Ellbogen werden gebeugt – dann ist es ein Mini-Liegestütz.', 'Hüfte bewegt sich mit statt nur die Schulterblätter.'],
    safety: ['Langsam und kontrolliert ausführen; kein Schwung.'],
  },
  [
    ['scapula-push-up-knee', 'Schulterblatt-Liegestütz auf Knien', 'Knee Scapula Push-up', 1, 'Leichte Variante zum Erlernen der Schulterblattbewegung.', 'Knie-Liegestützposition einnehmen.'],
    ['scapula-push-up', 'Schulterblatt-Liegestütz', 'Scapula Push-up', 1, 'Isolierte Bewegung der Schulterblätter im Stütz – kräftigt den Sägemuskel und schützt die Schulter.', 'Hohen Stütz einnehmen, Hände unter den Schultern.'],
  ],
);

export const PIKE = family(
  {
    family: 'pike',
    category: 'shoulders',
    pattern: 'vertical-push',
    primary: ['front-delts', 'side-delts'],
    secondary: ['triceps', 'upper-back', 'serratus'],
    measure: 'reps',
    steps: [
      'Hüfte hoch schieben, bis der Körper ein umgekehrtes V bildet; Kopf zwischen den Armen.',
      'Ellbogen nach hinten-außen beugen und den Kopf vor den Händen Richtung Boden senken (Hände und Kopf bilden ein Dreieck).',
      'Zurück hochdrücken, bis die Arme gestreckt sind und die Schultern zu den Ohren schieben.',
    ],
    mistakes: ['Kopf landet zwischen den Händen statt davor.', 'Ellbogen zeigen weit zur Seite.', 'Hüfte sinkt ab, sodass ein normaler Liegestütz entsteht.'],
    safety: ['Kopf nicht auf dem Boden abstützen.', 'Bei Nacken- oder Schulterschmerzen abbrechen.'],
  },
  [
    ['pike-push-up', 'Pike Push-up', 'Pike Push-up', 2, 'Liegestütz in Hechtposition – überträgt das Drücken über Kopf auf das eigene Körpergewicht.', 'Aus dem Stütz die Füße etwas zu den Händen laufen, Beine möglichst gestreckt.'],
    ['elevated-pike-push-up', 'Pike Push-up mit erhöhten Füßen', 'Elevated Pike Push-up', 3, 'Füße erhöht: mehr Gewicht auf den Schultern – Vorstufe zum Handstand-Liegestütz.', 'Füße auf eine stabile Erhöhung legen und die Hüfte über die Schultern bringen.', { requires: ['furniture'] }],
    ['wall-hspu-negative', 'Handstand-Liegestütz negativ an der Wand', 'Wall Handstand Push-up Negative', 4, 'Nur das langsame Absenken im Handstand an der Wand – baut Kraft für den vollen Handstand-Liegestütz auf.', 'Mit dem Rücken zur Wand in den Handstand gehen, Hände etwa 20 cm von der Wand.', { steps: ['Ganzkörperspannung aufbauen, Blick zwischen die Hände.', 'In drei bis fünf Sekunden kontrolliert absenken, bis der Kopf leicht den Boden (weiche Unterlage) berührt.', 'Aus dem Handstand herauskommen und neu ansetzen.'], safety: ['Weiche Unterlage unter den Kopf legen.', 'Nur mit sicherem Wandhandstand üben.'] }],
    ['wall-hspu', 'Handstand-Liegestütz an der Wand', 'Wall Handstand Push-up', 5, 'Voller Handstand-Liegestütz an der Wand – sehr hohe Schulterkraft.', 'Mit dem Rücken zur Wand in den Handstand gehen, Hände etwa 20 cm von der Wand.', { steps: ['Ganzkörperspannung aufbauen.', 'Kontrolliert absenken, bis der Kopf die weiche Unterlage leicht berührt.', 'Ohne Schwung zurück in den Handstand drücken.'], safety: ['Weiche Unterlage unter den Kopf legen.', 'Nie mit Schwung aus dem Nacken drücken.'] }],
  ],
);

export const PIKE_HOLD = family(
  {
    family: 'pike-hold',
    category: 'skills',
    pattern: 'skill-static',
    primary: ['front-delts', 'side-delts'],
    secondary: ['triceps', 'serratus', 'upper-back', 'hamstrings'],
    measure: 'time',
    steps: [
      'Arme gestreckt, Schultern aktiv Richtung Ohren schieben.',
      'Hüfte möglichst senkrecht über die Schultern bringen und Gewicht auf die Hände verlagern.',
      'Ruhig atmen und die Position für die vorgegebene Zeit halten.',
    ],
    mistakes: ['Schultern sinken ein, der Kopf hängt.', 'Rücken stark gerundet, Gewicht bleibt auf den Füßen.'],
    safety: ['Bei Schwindel aufrichten und kurz pausieren.', 'Handgelenke vorher aufwärmen.'],
  },
  [
    ['pike-hold', 'Pike Hold', 'Pike Hold', 2, 'Statisches Halten in der Hechtposition mit Gewicht über den Händen – Vorbereitung auf den Handstand.', 'Aus dem Stütz die Füße nah an die Hände laufen, bis die Hüfte hoch über den Schultern steht.'],
    ['elevated-pike-hold', 'Pike Hold mit erhöhten Füßen', 'Elevated Pike Hold', 3, 'Mit erhöhten Füßen kommt mehr Körpergewicht auf die Schultern.', 'Füße auf eine Erhöhung legen, Hände so weit heranlaufen, dass der Oberkörper fast senkrecht ist.', { requires: ['furniture'] }],
  ],
);

export const DIPS = family(
  {
    family: 'dip',
    category: 'triceps',
    pattern: 'vertical-push',
    primary: ['triceps', 'chest'],
    secondary: ['front-delts'],
    measure: 'reps',
    steps: [
      'Schultern nach unten und weg von den Ohren drücken, Arme gestreckt.',
      'Kontrolliert absenken, bis die Oberarme etwa parallel zum Boden sind; Oberkörper leicht nach vorn.',
      'Kraftvoll hochdrücken, bis die Arme wieder gestreckt sind.',
    ],
    mistakes: ['Schultern rutschen zu den Ohren hoch.', 'Zu tief absenken – Schulter wird überdehnt.', 'Schwung mit den Beinen.'],
    safety: ['Tiefe nach Schulterbefinden begrenzen.', 'Bei Schmerz vorne in der Schulter abbrechen.'],
  },
  [
    ['dip-support-hold', 'Stütz an Barren', 'Parallel Bar Support Hold', 1, 'Halten im oberen Stütz – Grundlage für Dips und viele Skills.', 'Zwischen die Barren stellen, hochstützen, Arme gestreckt.', { measure: 'time', steps: ['Schultern aktiv nach unten drücken, Körper gerade.', 'Position ruhig halten.'], pattern: 'skill-static', requires: ['dip-bars'] }],
    ['bench-dip', 'Dips an der Bank', 'Bench Dip', 2, 'Trizepsübung mit Händen hinter dem Körper auf einer Erhöhung – Füße am Boden.', 'Mit dem Rücken zu einer stabilen Erhöhung setzen, Hände schulterbreit an die Kante, Gesäß vor die Kante schieben, Knie gebeugt.', { requires: ['furniture'], safety: ['Nicht tiefer als 90° im Ellbogen – sonst hohe Belastung der vorderen Schulter.'] }],
    ['dip-negative', 'Negative Dips', 'Negative Dip', 2, 'Nur das langsame Absenken am Barren – Vorstufe zum vollen Dip.', 'Hochspringen oder -steigen in den Stütz am Barren.', { requires: ['dip-bars'], cue: 'In vier bis fünf Sekunden absenken, unten die Füße absetzen und neu beginnen.' }],
    ['bench-dip-elevated', 'Dips an der Bank mit erhöhten Füßen', 'Feet-elevated Bench Dip', 3, 'Füße auf einer zweiten Erhöhung – mehr Gewicht auf den Armen.', 'Hände an einer, Füße auf einer zweiten stabilen Erhöhung, Beine gestreckt.', { requires: ['furniture'], safety: ['Nicht tiefer als 90° im Ellbogen.'] }],
    ['parallel-bar-dip', 'Barren-Dips', 'Parallel Bar Dip', 3, 'Volle Dips am Barren – eine der effektivsten Übungen für Trizeps und untere Brust.', 'In den Stütz am Barren gehen.', { requires: ['dip-bars'] }],
    ['ring-support-hold', 'Stütz an Ringen', 'Ring Support Hold', 3, 'Stützhalten an instabilen Ringen – Grundlage für Ring-Dips und Muscle-up.', 'Ringe in Hüfthöhe einhängen und hochstützen.', { measure: 'time', requires: ['rings'], pattern: 'skill-static', steps: ['Arme gestreckt, Ringe nah am Körper, Daumen leicht nach außen drehen.', 'Ruhig halten, ohne dass die Ringe wackeln.'] }],
    ['ring-dip', 'Ring-Dips', 'Ring Dip', 4, 'Dips an Ringen – deutlich anspruchsvoller durch die Instabilität.', 'In den Stütz an den Ringen gehen.', { requires: ['rings'], cue: 'Ringe während der Bewegung nah am Körper halten.' }],
  ],
);

export const TRICEPS_ISO = family(
  {
    family: 'triceps-iso',
    category: 'triceps',
    pattern: 'isolation',
    primary: ['triceps'],
    secondary: [],
    measure: 'reps',
    steps: [
      'Oberarme bleiben während der Bewegung möglichst ruhig.',
      'Nur im Ellbogen beugen, bis der Unterarm etwa senkrecht zum Oberarm steht oder tiefer.',
      'Arm kontrolliert strecken, ohne das Ellbogengelenk ruckartig durchzuschlagen.',
    ],
    mistakes: ['Oberarme schwingen mit.', 'Zu schweres Gewicht mit Schwung.'],
    safety: ['Gewicht so wählen, dass jede Wiederholung kontrolliert bleibt.'],
    chain: false,
  },
  [
    ['band-triceps-pushdown', 'Trizepsdrücken mit Band', 'Band Triceps Pushdown', 1, 'Band oben befestigen und nach unten drücken – gelenkschonende Trizepsübung.', 'Band über Kopfhöhe befestigen (z. B. an der Klimmzugstange), Enden greifen, Ellbogen am Körper.', { requires: ['bands'] }],
    ['db-triceps-kickback', 'Trizeps-Kickback', 'Dumbbell Triceps Kickback', 1, 'Vorgebeugt den Unterarm nach hinten strecken.', 'Oberkörper vorbeugen, eine Hand stützt sich ab, Oberarm parallel zum Körper.', { requires: ['dumbbells'], perSide: true }],
    ['db-overhead-triceps-extension', 'Trizepsstrecken über Kopf', 'Overhead Triceps Extension', 2, 'Kurzhantel hinter dem Kopf absenken – dehnt den langen Trizepskopf.', 'Eine Kurzhantel mit beiden Händen über den Kopf heben.', { requires: ['dumbbells'], safety: ['Rippen unten halten, kein Hohlkreuz.'] }],
    ['db-lying-triceps-extension', 'Liegendes Trizepsdrücken', 'Lying Triceps Extension', 2, 'Im Liegen die Kurzhanteln neben die Stirn senken und strecken.', 'Rücklings auf Boden oder Bank, Kurzhanteln über der Brust.', { requires: ['dumbbells'] }],
    ['sphinx-push-up', 'Sphinx-Liegestütz', 'Sphinx Push-up', 3, 'Aus dem Unterarmstütz auf gestreckte Arme drücken – reine Trizepsarbeit mit Körpergewicht.', 'Unterarmstütz mit den Händen etwas vor den Schultern.', { steps: ['Körperspannung wie im Plank halten.', 'Durch die Handflächen drücken und die Ellbogen strecken, bis die Arme gestreckt sind.', 'Kontrolliert zurück auf die Unterarme senken.'] }],
    ['bodyweight-triceps-extension', 'Trizepsstrecken mit Körpergewicht', 'Bodyweight Triceps Extension', 3, 'Hände auf einer Erhöhung, Stirn senkt sich zu den Händen – wie liegendes Trizepsdrücken mit eigenem Gewicht.', 'Hände auf eine stabile Erhöhung in Hüfthöhe, Körper schräg wie beim Liegestütz.', { requires: ['furniture'], steps: ['Ellbogen beugen, bis die Stirn zu den Händen kommt; Ellbogen zeigen nach vorn.', 'Arme strecken und dabei die Körperlinie halten.'] }],
  ],
);
