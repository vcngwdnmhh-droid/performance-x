import { useState } from 'react';
import { Link } from 'react-router';
import { confirmSkill, unconfirmSkill } from '@/db/rpgRepository';
import { Button } from '@/ui/Button';
import { Badge, Card } from '@/ui/Card';
import { Dialog } from '@/ui/Dialog';
import { Segmented } from '@/ui/Form';
import { Icon } from '@/ui/Icon';
import { PageHeader } from '@/ui/PageHeader';
import { ProgressBar } from '@/ui/Progress';
import { useToast } from '@/ui/Toast';
import { BRANCHES, nodeById, nodeLabel, SKILL_NODES, type BranchId, type NodeStatus } from '../skillTree';
import { useRpgData } from '../useRpg';

const Loading = () => <div className="h-40 animate-pulse rounded-3xl bg-surface/60" aria-busy="true" aria-label="Lädt" />;
const fmtDay = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('de-DE');

/** Depth of a node inside its branch (prerequisites from other branches don't add depth). */
function depth(id: string, branch: BranchId, seen = new Set<string>()): number {
  const node = nodeById.get(id);
  if (!node || seen.has(id)) return 0;
  seen.add(id);
  const own = node.requires.filter((r) => nodeById.get(r)?.branch === branch);
  return own.length ? 1 + Math.max(...own.map((r) => depth(r, branch, seen))) : 0;
}

export function SkillTreePage() {
  const data = useRpgData();
  const [branch, setBranch] = useState<BranchId>('push');
  const [open, setOpen] = useState<string | null>(null);
  if (!data) return <Loading />;
  const skills = data.f.skills;
  const nodes = SKILL_NODES.filter((n) => n.branch === branch);
  const tiers = new Map<number, typeof nodes>();
  for (const n of nodes) {
    const d = depth(n.id, branch);
    tiers.set(d, [...(tiers.get(d) ?? []), n]);
  }
  const reached = [...skills.values()].filter((s) => s.via === 'data' || s.via === 'self').length;
  const sel = open ? skills.get(open) : undefined;
  const b = BRANCHES.find((x) => x.id === branch)!;

  return (
    <div>
      <PageHeader eyebrow="RPG" title="Skill Tree">
        {reached} von {SKILL_NODES.length} Knoten erreicht. Ein Knoten zählt, wenn du den Zielwert in zwei verschiedenen Einheiten schaffst – oder ihn selbst bestätigst.
      </PageHeader>
      <Card className="mb-4">
        <Segmented label="Zweig" options={BRANCHES} value={branch} onChange={setBranch} />
        <p className="mt-3 text-sm text-muted">{b.description}</p>
      </Card>
      <ol className="flex flex-col gap-4">
        {[...tiers.entries()]
          .sort((a, c) => a[0] - c[0])
          .map(([tier, list]) => (
            <li key={tier}>
              <p className="px-eyebrow mb-2">Stufe {tier + 1}</p>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {list.map((n) => {
                  const st = skills.get(n.id)!;
                  return (
                    <li key={n.id}>
                      <button
                        type="button"
                        onClick={() => setOpen(n.id)}
                        className={`flex min-h-16 w-full items-center gap-3 rounded-2xl border p-3 text-left transition ${st.state === 'reached' ? 'border-success/50 bg-success/10' : st.state === 'available' ? 'border-accent/50 bg-accent/8 hover:border-accent' : 'border-line bg-bg/40 opacity-70 hover:opacity-100'}`}
                      >
                        <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${st.state === 'reached' ? 'bg-success/20 text-success' : st.state === 'available' ? 'bg-accent/20 text-accent-2' : 'bg-bg/60 text-faint'}`}>
                          <Icon name={st.state === 'reached' ? 'check' : st.state === 'available' ? 'target' : 'lock'} size={18} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold break-words">{nodeLabel(n, st.exercise)}</span>
                          <span className="block text-xs text-muted">
                            {st.via === 'implied' ? 'abgedeckt durch einen schwereren Knoten' : st.state === 'reached' ? `erreicht${st.reachedOn ? ` am ${fmtDay(st.reachedOn)}` : ''}${st.via === 'self' ? ' · selbst bestätigt' : ''}` : st.best !== null ? `bisher bestes: ${st.best}${st.exercise?.measure === 'time' ? ' s' : ''} · ${st.hits}/2 Einheiten` : st.state === 'available' ? 'bereit' : 'Voraussetzungen fehlen'}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
      </ol>
      {sel && <NodeDialog st={sel} all={skills} onClose={() => setOpen(null)} />}
    </div>
  );
}

function NodeDialog({ st, all, onClose }: { st: NodeStatus; all: Map<string, NodeStatus>; onClose: () => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const ex = st.exercise;
  const unit = ex?.measure === 'time' ? 's' : 'Wdh.';
  const missing = st.node.requires.filter((r) => !all.get(r)?.via);
  const act = async (fn: () => Promise<void>, msg: string) => {
    setBusy(true);
    try {
      await fn();
      toast(msg, 'success');
      onClose();
    } catch {
      toast('Speichern fehlgeschlagen.', 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={nodeLabel(st.node, ex)}
      footer={
        st.via === 'data' || st.via === 'implied' ? (
          <Button onClick={onClose}>Schließen</Button>
        ) : st.via === 'self' ? (
          <Button variant="ghost" disabled={busy} onClick={() => void act(() => unconfirmSkill(st.node.id), 'Bestätigung zurückgenommen.')}>
            Bestätigung zurücknehmen
          </Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose}>
              Schließen
            </Button>
            <Button variant="secondary" disabled={busy} onClick={() => void act(() => confirmSkill(st.node.id), 'Als selbst bestätigt gespeichert.')}>
              Kann ich schon (selbst bestätigen)
            </Button>
          </>
        )
      }
    >
      <div className="flex flex-col gap-4 text-sm">
        <div className="flex flex-wrap gap-2">
          <Badge tone={st.state === 'reached' ? 'success' : st.state === 'available' ? 'accent' : 'muted'}>{st.state === 'reached' ? (st.via === 'self' ? 'selbst bestätigt' : st.via === 'implied' ? 'abgedeckt' : 'erreicht') : st.state === 'available' ? 'bereit' : 'gesperrt'}</Badge>
          <Badge tone="muted">
            Ziel: {st.node.target} {unit} in einem Satz{ex?.perSide ? ' je Seite' : ''}
          </Badge>
        </div>
        <div>
          <ProgressBar value={st.best === null ? 0 : Math.min(1, st.best / st.node.target)} label={`Bestwert ${st.best ?? 'keiner'} von ${st.node.target}`} />
          <p className="mt-1 text-xs text-muted">
            Bisher bestes: {st.best === null ? 'noch keine Daten' : `${st.best} ${unit}`} · Zielwert in {st.hits} von 2 Einheiten geschafft
          </p>
        </div>
        {missing.length > 0 && (
          <div>
            <p className="font-semibold">Empfohlen vorher</p>
            <ul className="mt-1 list-disc pl-5 text-muted">
              {missing.map((r) => {
                const m = all.get(r)!;
                return <li key={r}>{nodeLabel(m.node, m.exercise)}</li>;
              })}
            </ul>
            <p className="mt-1 text-xs text-faint">Nur eine Empfehlung – du entscheidest, was du trainierst.</p>
          </div>
        )}
        {ex && (
          <>
            <p className="text-muted">{ex.description}</p>
            {ex.safety.length > 0 && (
              <div className="rounded-xl border border-warning/40 bg-warning/10 p-3">
                <p className="font-semibold">Sicherheit</p>
                <ul className="mt-1 list-disc pl-5">
                  {ex.safety.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            <Link to={`/uebungen/${ex.id}`} className="font-semibold text-accent-2">
              Ausführung & Progression ansehen
            </Link>
          </>
        )}
        {st.via === 'implied' && <p className="text-xs text-faint">Du hast einen schwereren Knoten darüber geschafft – dieser Schritt gilt als abgedeckt, bringt aber keine eigenen XP.</p>}
        {(st.via === null || st.via === 'self') && <p className="text-xs text-faint">Selbst bestätigte Knoten sind gekennzeichnet und bringen weniger XP als mit Trainingsdaten belegte.</p>}
      </div>
    </Dialog>
  );
}
