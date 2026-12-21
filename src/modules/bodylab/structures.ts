import type { MuscleId } from '@/validation/training';

/**
 * Anatomical structures of the Body Lab. IDs match scripts/build-anatomy.mjs.
 * `muscle` links to the muscle groups used by the exercise library; null means
 * the app has no own group for it (then nothing is claimed about training).
 */
export const LAYERS = [
  { id: 'muscle', label: 'Muskeln' },
  { id: 'bone', label: 'Knochen' },
  { id: 'tendon', label: 'Sehnen & Bänder' },
  { id: 'joint', label: 'Gelenke' },
] as const;
export type LayerId = (typeof LAYERS)[number]['id'];

export interface Structure {
  id: string;
  name: string;
  latin: string;
  layer: LayerId;
  muscle: MuscleId | null;
  text: string;
  /** Lies below other muscles – hidden from outside unless isolated. */
  deep?: boolean;
  /** Drawn by the app as a marker, not a scanned surface. */
  schematic?: boolean;
}

const m = (id: string, name: string, latin: string, muscle: MuscleId | null, text: string, deep = false): Structure => ({ id, name, latin, layer: 'muscle', muscle, text, deep });
const b = (id: string, name: string, latin: string, text: string): Structure => ({ id, name, latin, layer: 'bone', muscle: null, text });
const t = (id: string, name: string, latin: string, text: string): Structure => ({ id, name, latin, layer: 'tendon', muscle: null, text });
const j = (id: string, name: string, latin: string, text: string, schematic = true): Structure => ({ id, name, latin, layer: 'joint', muscle: null, text, schematic });

export const STRUCTURES: readonly Structure[] = [
  m('pectoralis-major', 'Großer Brustmuskel', 'M. pectoralis major', 'chest', 'Führt den Arm vor den Körper und dreht ihn nach innen. Arbeitet bei Liegestützen und Dips mit.'),
  m('pectoralis-minor', 'Kleiner Brustmuskel', 'M. pectoralis minor', 'chest', 'Zieht das Schulterblatt nach vorn und unten. Liegt unter dem großen Brustmuskel.', true),
  m('deltoid-front', 'Vordere Schulter', 'M. deltoideus, Pars clavicularis', 'front-delts', 'Hebt den Arm nach vorn. Wichtig beim Drücken, zum Beispiel bei Pike Push-ups.'),
  m('deltoid-side', 'Seitliche Schulter', 'M. deltoideus, Pars acromialis', 'side-delts', 'Hebt den Arm zur Seite.'),
  m('deltoid-rear', 'Hintere Schulter', 'M. deltoideus, Pars spinalis', 'rear-delts', 'Führt den Arm nach hinten und außen. Arbeitet bei Ruderbewegungen mit.'),
  m('serratus-anterior', 'Sägemuskel', 'M. serratus anterior', 'serratus', 'Zieht das Schulterblatt nach vorn um den Brustkorb und hält es am Körper. Aktiv beim Wegschieben am Ende einer Liegestütze.'),
  m('latissimus-dorsi', 'Breiter Rückenmuskel', 'M. latissimus dorsi', 'lats', 'Zieht den Arm nach unten und hinten – ein Hauptmuskel beim Klimmzug.'),
  m('teres-major', 'Großer Rundmuskel', 'M. teres major', 'lats', 'Unterstützt den breiten Rückenmuskel beim Heranziehen des Arms.'),
  m('trapezius-upper', 'Trapezmuskel, oberer Teil', 'M. trapezius, Pars descendens', 'upper-back', 'Hebt das Schulterblatt und hilft, die Arme über Kopf zu bringen.'),
  m('trapezius-middle', 'Trapezmuskel, mittlerer Teil', 'M. trapezius, Pars transversa', 'upper-back', 'Zieht das Schulterblatt zur Wirbelsäule.'),
  m('trapezius-lower', 'Trapezmuskel, unterer Teil', 'M. trapezius, Pars ascendens', 'upper-back', 'Zieht das Schulterblatt nach unten und stabilisiert es beim Hängen und Stützen.'),
  m('rhomboids', 'Rautenmuskeln', 'Mm. rhomboidei', 'upper-back', 'Ziehen das Schulterblatt nach hinten zur Wirbelsäule. Liegen unter dem Trapezmuskel.', true),
  m('supraspinatus', 'Obergrätenmuskel', 'M. supraspinatus', null, 'Teil der Rotatorenmanschette. Startet das seitliche Anheben des Arms und zentriert das Schultergelenk.', true),
  m('infraspinatus', 'Außendreher der Schulter', 'M. infraspinatus, M. teres minor', null, 'Teil der Rotatorenmanschette. Dreht den Arm nach außen und stabilisiert das Schultergelenk.'),
  m('erector-spinae', 'Rückenstrecker', 'M. erector spinae', 'lower-back', 'Richtet die Wirbelsäule auf und hält sie bei Hüftbeugung und Kniebeuge stabil.', true),
  m('multifidus', 'Tiefe Rückenmuskeln', 'M. multifidus', 'lower-back', 'Kurze Muskeln direkt an der Wirbelsäule, die einzelne Wirbel stabilisieren.', true),
  m('biceps-brachii', 'Bizeps', 'M. biceps brachii', 'biceps', 'Beugt den Ellenbogen und dreht die Handfläche nach oben. Beim Klimmzug im Untergriff besonders gefragt.'),
  m('brachialis', 'Armbeuger', 'M. brachialis', 'biceps', 'Kräftiger Ellenbogenbeuger unter dem Bizeps.', true),
  m('coracobrachialis', 'Hakenarmmuskel', 'M. coracobrachialis', null, 'Kleiner Muskel, der den Arm nach vorn und an den Körper führt.', true),
  m('triceps-brachii', 'Trizeps', 'M. triceps brachii', 'triceps', 'Streckt den Ellenbogen – bei Liegestützen, Dips und Handstand.'),
  m('brachioradialis', 'Oberarmspeichenmuskel', 'M. brachioradialis', 'forearms', 'Beugt den Ellenbogen, vor allem mit dem Daumen nach oben.'),
  m('forearm-flexors', 'Unterarmbeuger', 'Flexoren des Unterarms', 'forearms', 'Schließen die Hand und beugen das Handgelenk. Entscheidend für die Griffkraft.'),
  m('forearm-extensors', 'Unterarmstrecker', 'Extensoren des Unterarms', 'forearms', 'Strecken Handgelenk und Finger und stabilisieren den Griff.'),
  m('rectus-abdominis', 'Gerader Bauchmuskel', 'M. rectus abdominis', 'abs', 'Beugt den Rumpf und verhindert, dass du bei Plank und Hollow Hold ins Hohlkreuz fällst.'),
  m('external-oblique', 'Äußerer schräger Bauchmuskel', 'M. obliquus externus abdominis', 'obliques', 'Dreht und neigt den Rumpf und hält ihn seitlich stabil.'),
  m('internal-oblique', 'Innerer schräger Bauchmuskel', 'M. obliquus internus abdominis', 'obliques', 'Arbeitet mit dem äußeren schrägen Bauchmuskel beim Drehen und Stabilisieren.', true),
  m('transversus-abdominis', 'Querer Bauchmuskel', 'M. transversus abdominis', 'deep-core', 'Tiefster Bauchmuskel. Spannt die Körpermitte wie ein Gürtel.', true),
  m('iliopsoas', 'Hüftbeuger', 'M. iliopsoas', 'hip-flexors', 'Hebt das Bein nach vorn, zum Beispiel beim Knieheben und beim L-Sit.', true),
  m('sartorius', 'Schneidermuskel', 'M. sartorius', 'hip-flexors', 'Längster Muskel des Körpers. Beugt Hüfte und Knie.'),
  m('gluteus-maximus', 'Großer Gesäßmuskel', 'M. gluteus maximus', 'glutes', 'Streckt die Hüfte beim Aufstehen, Springen und Laufen.'),
  m('gluteus-medius', 'Mittlerer und kleiner Gesäßmuskel', 'M. gluteus medius, M. gluteus minimus', 'glute-med', 'Halten das Becken im Einbeinstand gerade und führen das Bein nach außen.'),
  m('tensor-fasciae-latae', 'Schenkelbindenspanner', 'M. tensor fasciae latae', 'glute-med', 'Spannt das Sehnenband an der Außenseite des Oberschenkels.'),
  m('rectus-femoris', 'Gerader Oberschenkelmuskel', 'M. rectus femoris', 'quads', 'Streckt das Knie und beugt zusätzlich die Hüfte.'),
  m('vastus-lateralis', 'Äußerer Schenkelmuskel', 'M. vastus lateralis', 'quads', 'Streckt das Knie. Größter Teil des Quadrizeps.'),
  m('vastus-medialis', 'Innerer Schenkelmuskel', 'M. vastus medialis', 'quads', 'Streckt das Knie und hilft, die Kniescheibe zu führen.'),
  m('vastus-intermedius', 'Mittlerer Schenkelmuskel', 'M. vastus intermedius', 'quads', 'Streckt das Knie. Liegt unter dem geraden Oberschenkelmuskel.', true),
  m('biceps-femoris', 'Schenkelbeuger, außen', 'M. biceps femoris', 'hamstrings', 'Beugt das Knie und streckt die Hüfte.'),
  m('semitendinosus', 'Halbsehnenmuskel', 'M. semitendinosus', 'hamstrings', 'Beugt das Knie und streckt die Hüfte, auf der Innenseite.'),
  m('semimembranosus', 'Plattsehnenmuskel', 'M. semimembranosus', 'hamstrings', 'Beugt das Knie und streckt die Hüfte. Liegt innen unter dem Halbsehnenmuskel.'),
  m('adductors', 'Adduktoren', 'Mm. adductores', 'adductors', 'Ziehen das Bein nach innen und stabilisieren das Becken.'),
  m('gracilis', 'Schlanker Muskel', 'M. gracilis', 'adductors', 'Zieht das Bein nach innen und beugt das Knie leicht.'),
  m('gastrocnemius', 'Zwillingswadenmuskel', 'M. gastrocnemius', 'calves', 'Hebt die Ferse, vor allem bei gestrecktem Knie.'),
  m('soleus', 'Schollenmuskel', 'M. soleus', 'calves', 'Hebt die Ferse, auch bei gebeugtem Knie. Arbeitet beim Stehen und Gehen dauernd mit.'),
  m('deep-calf', 'Tiefe Wadenmuskeln', 'M. tibialis posterior, Zehenbeuger', 'calves', 'Stützen das Fußgewölbe und beugen die Zehen.', true),
  m('tibialis-anterior', 'Vorderer Schienbeinmuskel', 'M. tibialis anterior', 'shins', 'Zieht den Fuß nach oben und bremst ihn beim Aufsetzen.'),
  m('toe-extensors', 'Zehenstrecker', 'M. extensor digitorum longus, M. extensor hallucis longus', 'shins', 'Heben die Zehen und helfen beim Anziehen des Fußes.'),
  m('fibularis', 'Wadenbeinmuskeln', 'Mm. fibulares', null, 'Stabilisieren das Sprunggelenk nach außen.'),

  b('skull', 'Schädel', 'Cranium', 'Schützt das Gehirn und besteht aus mehreren fest verbundenen Knochen.'),
  b('mandible', 'Unterkiefer', 'Mandibula', 'Einziger beweglicher Knochen des Gesichts.'),
  b('cervical-spine', 'Halswirbelsäule', 'Vertebrae cervicales', 'Sieben Wirbel, der beweglichste Teil der Wirbelsäule.'),
  b('thoracic-spine', 'Brustwirbelsäule', 'Vertebrae thoracicae', 'Zwölf Wirbel, an denen die Rippen ansetzen. Dreht und streckt sich beim Überkopfarbeiten mit.'),
  b('lumbar-spine', 'Lendenwirbelsäule', 'Vertebrae lumbales', 'Fünf kräftige Wirbel, die einen großen Teil des Oberkörpers tragen.'),
  b('sacrum', 'Kreuzbein', 'Os sacrum', 'Verbindet die Wirbelsäule mit dem Becken.'),
  b('sternum', 'Brustbein', 'Sternum', 'Vorderer Abschluss des Brustkorbs.'),
  b('ribs', 'Rippen', 'Costae', 'Zwölf Rippenpaare schützen Herz und Lunge.'),
  b('clavicle', 'Schlüsselbein', 'Clavicula', 'Verbindet Brustbein und Schulterblatt.'),
  b('scapula', 'Schulterblatt', 'Scapula', 'Gleitet auf dem Brustkorb und ist die Basis für alle Armbewegungen.'),
  b('humerus', 'Oberarmknochen', 'Humerus', 'Bildet oben das Schulter- und unten das Ellenbogengelenk.'),
  b('radius', 'Speiche', 'Radius', 'Unterarmknochen auf der Daumenseite. Dreht sich beim Wenden der Hand um die Elle.'),
  b('ulna', 'Elle', 'Ulna', 'Unterarmknochen auf der Kleinfingerseite.'),
  b('hand-bones', 'Handknochen', 'Ossa manus', '27 Knochen aus Handwurzel, Mittelhand und Fingern.'),
  b('hip-bone', 'Hüftbein', 'Os coxae', 'Bildet zusammen mit dem Kreuzbein das Becken und die Hüftpfanne.'),
  b('femur', 'Oberschenkelknochen', 'Femur', 'Längster und kräftigster Knochen des Körpers.'),
  b('patella', 'Kniescheibe', 'Patella', 'Verbessert die Hebelwirkung des Quadrizeps.'),
  b('tibia', 'Schienbein', 'Tibia', 'Trägt den größten Teil des Gewichts im Unterschenkel.'),
  b('fibula', 'Wadenbein', 'Fibula', 'Dünner Knochen außen am Unterschenkel, wichtig für das Sprunggelenk.'),
  b('foot-bones', 'Fußknochen', 'Ossa pedis', 'Fußwurzel, Mittelfuß und Zehen bilden das Fußgewölbe.'),

  t('achilles-tendon', 'Achillessehne', 'Tendo calcaneus', 'Stärkste Sehne des Körpers. Überträgt die Kraft der Waden auf die Ferse. Sehnen gewöhnen sich langsamer an Belastung als Muskeln.'),
  t('iliotibial-tract', 'Iliotibialband', 'Tractus iliotibialis', 'Festes Sehnenband außen am Oberschenkel. Stabilisiert Hüfte und Knie.'),
  t('inguinal-ligament', 'Leistenband', 'Lig. inguinale', 'Spannt sich vom Beckenrand zum Schambein.'),
  t('flexor-retinaculum', 'Handwurzelband', 'Retinaculum flexorum', 'Hält die Beugesehnen am Handgelenk in ihrer Bahn.'),
  t('plantar-ligament', 'Langes Sohlenband', 'Lig. plantare longum', 'Stützt das Längsgewölbe des Fußes.'),

  j('intervertebral-discs', 'Bandscheiben', 'Disci intervertebrales', 'Puffer zwischen den Wirbeln. Erlauben kleine Bewegungen und verteilen Druck.', false),
  j('costal-cartilage', 'Rippenknorpel', 'Cartilagines costales', 'Verbindet die oberen Rippen beweglich mit dem Brustbein.', false),
  j('shoulder', 'Schultergelenk', 'Art. humeri', 'Kugelgelenk mit dem größten Bewegungsumfang. Muskeln halten es stabil, vor allem die Rotatorenmanschette.'),
  j('elbow', 'Ellenbogengelenk', 'Art. cubiti', 'Beugt und streckt den Arm und lässt die Hand drehen.'),
  j('wrist', 'Handgelenk', 'Art. radiocarpalis', 'Wird bei Liegestützen und Handstand stark gestreckt. Langsam daran gewöhnen und vorher aufwärmen.'),
  j('hip', 'Hüftgelenk', 'Art. coxae', 'Sehr stabiles Kugelgelenk zwischen Becken und Oberschenkel.'),
  j('knee', 'Kniegelenk', 'Art. genus', 'Größtes Gelenk des Körpers. Beugt und streckt das Bein.'),
  j('ankle', 'Oberes Sprunggelenk', 'Art. talocruralis', 'Hebt und senkt den Fuß. Seine Beweglichkeit beeinflusst, wie tief du in die Kniebeuge kommst.'),
];

const BY_ID = new Map(STRUCTURES.map((s) => [s.id, s]));
export const structureById = (id: string) => BY_ID.get(id);

export function searchStructures(query: string): Structure[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...STRUCTURES];
  return STRUCTURES.filter((s) => `${s.name} ${s.latin}`.toLowerCase().includes(q));
}
