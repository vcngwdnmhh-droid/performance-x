import type { CharacterLook } from '@/validation/rpg';
import { itemById } from '../inventory';

/**
 * Stylised 2D character (SVG) – fallback for "Performance" graphics, missing
 * WebGL or errors (ADR-027). Same look data as the 3D character.
 */
export function Avatar2D({ look, label, className = '' }: { look: CharacterLook; label: string; className?: string }) {
  const top = itemById.get(look.top);
  const bottom = itemById.get(look.bottom);
  const shoes = itemById.get(look.shoes)?.color ?? '#f1f4fa';
  const head = itemById.get(look.headwear);
  const aura = itemById.get(look.aura);
  const topColor = top?.color ?? '#2f7bff';
  const bottomColor = bottom?.color ?? '#111318';
  const sleeves = top?.variant !== 'tank';
  const longLegs = bottom?.variant === 'joggers' || bottom?.variant === 'tights';
  return (
    <svg viewBox="0 0 200 320" role="img" aria-label={label} className={className}>
      {aura?.color && (
        <g aria-hidden="true">
          <ellipse cx="100" cy="300" rx="70" ry="12" fill={aura.color} opacity="0.35" />
          <ellipse cx="100" cy="170" rx="88" ry="150" fill="none" stroke={aura.color} strokeOpacity="0.35" strokeWidth="3" />
        </g>
      )}
      <ellipse cx="100" cy="304" rx="50" ry="7" fill="#000" opacity="0.35" />
      {/* legs */}
      <rect x="74" y="190" width="22" height="100" rx="10" fill={look.skin} />
      <rect x="104" y="190" width="22" height="100" rx="10" fill={look.skin} />
      <rect x="70" y="180" width="60" height={longLegs ? 115 : 52} rx="12" fill={bottomColor} />
      <rect x="99" y="200" width="2" height={longLegs ? 92 : 30} fill="#000" opacity="0.25" />
      {/* shoes */}
      <rect x="66" y="288" width="32" height="14" rx="7" fill={shoes} />
      <rect x="102" y="288" width="32" height="14" rx="7" fill={shoes} />
      {/* arms */}
      <rect x="44" y="96" width="20" height="92" rx="10" fill={look.skin} />
      <rect x="136" y="96" width="20" height="92" rx="10" fill={look.skin} />
      {sleeves && <rect x="42" y="94" width="24" height={top?.variant === 'hoodie' ? 90 : 38} rx="11" fill={topColor} />}
      {sleeves && <rect x="134" y="94" width="24" height={top?.variant === 'hoodie' ? 90 : 38} rx="11" fill={topColor} />}
      {/* torso */}
      <rect x="62" y="90" width="76" height="100" rx="22" fill={topColor} />
      {top?.variant === 'hoodie' && <path d="M78 92 Q100 120 122 92" fill="none" stroke="#000" strokeOpacity="0.25" strokeWidth="4" />}
      {/* neck + head */}
      <rect x="91" y="74" width="18" height="20" rx="6" fill={look.skin} />
      <circle cx="100" cy="52" r="30" fill={look.skin} />
      <circle cx="90" cy="54" r="3" fill="#15171d" />
      <circle cx="110" cy="54" r="3" fill="#15171d" />
      <path d="M92 66 Q100 71 108 66" fill="none" stroke="#15171d" strokeWidth="2" strokeLinecap="round" />
      {/* hair */}
      {look.hairStyle === 'short' && <path d="M70 50 Q72 18 100 18 Q128 18 130 50 Q122 32 100 30 Q78 32 70 50Z" fill={look.hairColor} />}
      {look.hairStyle === 'buzz' && <path d="M72 44 Q76 22 100 22 Q124 22 128 44 Q114 34 100 34 Q86 34 72 44Z" fill={look.hairColor} />}
      {look.hairStyle === 'spiky' && <path d="M70 48 L74 22 L86 32 L92 12 L102 28 L112 12 L118 32 L128 22 L130 48 Q100 30 70 48Z" fill={look.hairColor} />}
      {look.hairStyle === 'long' && (
        <>
          <path d="M70 50 Q72 18 100 18 Q128 18 130 50 Q122 32 100 30 Q78 32 70 50Z" fill={look.hairColor} />
          <rect x="124" y="40" width="12" height="46" rx="6" fill={look.hairColor} />
        </>
      )}
      {/* headwear */}
      {head?.variant === 'headband' && <rect x="70" y="36" width="60" height="8" rx="4" fill={head.color ?? '#2f7bff'} />}
      {head?.variant === 'cap' && (
        <>
          <path d="M70 44 Q72 14 100 14 Q128 14 130 44Z" fill={head.color ?? '#15171d'} />
          <rect x="96" y="38" width="48" height="8" rx="4" fill={head.color ?? '#15171d'} />
        </>
      )}
    </svg>
  );
}
