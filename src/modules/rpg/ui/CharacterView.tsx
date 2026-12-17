import { useEffect, useRef, useState } from 'react';
import { useSettings } from '@/db/hooks';
import type { CharacterLook } from '@/validation/rpg';
import { IconButton } from '@/ui/Button';
import { Avatar2D } from './Avatar2D';
import type { CharacterScene } from './characterScene';
import { useMotionAllowed } from '../useRpg';

/**
 * Character display: 3D (Three.js, loaded on demand) or 2D fallback for the
 * "Performance" graphics level, missing WebGL or any error (ADR-027).
 */
export function CharacterView({ look, label, celebrate = 0, height = 360 }: { look: CharacterLook; label: string; celebrate?: number; height?: number }) {
  const settings = useSettings();
  const motion = useMotionAllowed();
  const want3d = settings.graphics !== 'performance';
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CharacterScene | null>(null);
  const lookRef = useRef(look);
  const drag = useRef<{ x: number } | null>(null);

  useEffect(() => {
    lookRef.current = look;
    sceneRef.current?.setLook(look);
  }, [look]);

  useEffect(() => {
    if (!want3d) return;
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    import('./characterScene')
      .then((m) => {
        const canvas = canvasRef.current;
        const box = boxRef.current;
        if (cancelled || !canvas || !box) return;
        const accent = getComputedStyle(document.documentElement).getPropertyValue('--px-accent').trim() || '#2f7bff';
        const dpr = Math.min(window.devicePixelRatio || 1, settings.graphics === 'ultra' ? 2 : 1.5);
        const scene = m.createCharacterScene(canvas, lookRef.current, { motion, pixelRatio: dpr, accent });
        sceneRef.current = scene;
        const size = () => scene.resize(box.clientWidth, box.clientHeight);
        size();
        observer = new ResizeObserver(size);
        observer.observe(box);
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      observer?.disconnect();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [want3d, motion, settings.graphics]);

  useEffect(() => {
    if (celebrate > 0) sceneRef.current?.play('levelup');
  }, [celebrate]);

  if (!want3d || failed) {
    return (
      <div className="flex items-center justify-center" style={{ height }}>
        <Avatar2D look={look} label={label} className="h-full w-auto" />
      </div>
    );
  }
  return (
    <div className="relative" style={{ height }}>
      <div ref={boxRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`${label} (3D, zum Drehen ziehen)`}
          className={`h-full w-full touch-none ${ready ? '' : 'opacity-0'}`}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!drag.current) return;
            sceneRef.current?.rotateBy((e.clientX - drag.current.x) * 0.012);
            drag.current = { x: e.clientX };
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        />
      </div>
      {!ready && <div className="absolute inset-0 m-auto h-3/4 w-1/2 animate-pulse rounded-full bg-surface/60" aria-hidden="true" />}
      <div className="absolute right-0 bottom-0 flex gap-1">
        <IconButton icon="chevronLeft" label="Charakter nach links drehen" onClick={() => sceneRef.current?.rotateBy(-0.5)} />
        <IconButton icon="chevronRight" label="Charakter nach rechts drehen" onClick={() => sceneRef.current?.rotateBy(0.5)} />
        {motion && <IconButton icon="sparkle" label="Siegerpose zeigen" onClick={() => sceneRef.current?.play('victory')} />}
      </div>
    </div>
  );
}
