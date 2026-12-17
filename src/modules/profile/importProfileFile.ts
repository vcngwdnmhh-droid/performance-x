import { parseProfileImport, type ProfileInput } from '@/validation/profile';

const MAX_BYTES = 64 * 1024;

/** Reads and validates a private profile JSON file. Throws a German error message. */
export async function readProfileFile(file: File): Promise<ProfileInput> {
  if (file.size > MAX_BYTES) throw new Error('Die Datei ist zu groß für eine Profildatei.');
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    throw new Error('Die Datei enthält kein gültiges JSON.');
  }
  try {
    return parseProfileImport(json);
  } catch {
    throw new Error('Die Datei passt nicht zum Profilformat von PERFORMANCE X.');
  }
}
