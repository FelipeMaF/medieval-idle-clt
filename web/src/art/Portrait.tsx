import { useId, type ReactNode } from 'react';
import type { HeroLook, RaceId, Sex } from '@codex/core';
import { darken, lighten, mix } from './looks.ts';

/**
 * Retrato do personagem (cabeça e ombros), desenhado em SVG por camadas:
 * cabelo de trás → ombros → orelhas → rosto → marcas → olhos, nariz, boca → barba → cabelo da frente → chifres.
 * Tudo vem de race, sex e look; nada de imagem externa.
 */
export interface PortraitProps {
  race: RaceId;
  sex: Sex;
  look: HeroLook;
  size?: number;
  className?: string;
  title?: string;
  /** Aproxima o rosto (miniaturas e cartões). */
  zoom?: boolean;
}

interface Head { cheek: number; jaw: number; top: number; chin: number; shoulders: number }

function headOf(race: RaceId, sex: Sex): Head {
  const h: Head = sex === 'feminino'
    ? { cheek: 40, jaw: 20, top: 52, chin: 159, shoulders: 64 }
    : { cheek: 42, jaw: 27, top: 50, chin: 162, shoulders: 70 };
  switch (race) {
    case 'anao': h.cheek += 5; h.jaw += 7; h.chin -= 4; h.shoulders += 12; break;
    case 'orc': h.cheek += 3; h.jaw += 9; h.shoulders += 10; break;
    case 'pequenino': h.cheek += 1; h.jaw -= 2; h.top += 5; h.chin -= 7; h.shoulders -= 8; break;
    case 'elfo': h.cheek -= 2; h.jaw -= 3; h.chin += 2; h.shoulders -= 4; break;
    case 'felino': h.jaw -= 3; break;
    case 'draconiano': h.jaw += 3; h.chin += 2; h.shoulders += 4; break;
    default: break;
  }
  return h;
}

/** Desenha a metade esquerda e repete espelhada na direita. */
function Both({ children }: { children: ReactNode }) {
  return <>{children}<g transform="translate(200 0) scale(-1 1)">{children}</g></>;
}

export function Portrait({ race, sex, look, size = 160, className, title, zoom }: PortraitProps) {
  return (
    <svg className={className} viewBox={zoom ? '28 14 144 158' : '0 0 200 220'} width={size} height={size * 1.1} {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}>
      {title && <title>{title}</title>}
      <PortraitLayers race={race} sex={sex} look={look} />
    </svg>
  );
}

/**
 * As camadas do retrato, sem o <svg> em volta (coordenadas 0..200 × 0..220, rosto centrado em 100,106).
 * headOnly: só a cabeça, sem ombros e pescoço, para usar no herói da cena.
 */
export function PortraitLayers({ race, sex, look, headOnly }: { race: RaceId; sex: Sex; look: HeroLook; headOnly?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const h = headOf(race, sex);
  const L = 100 - h.cheek, R = 100 + h.cheek, jl = 100 - h.jaw, jr = 100 + h.jaw, top = h.top, chin = h.chin;
  const skin = look.skin;
  const shade = darken(skin, 0.25);
  const line = darken(skin, 0.5);
  const hair = look.hairColor;
  const hairDark = darken(hair, 0.25);
  const my = chin - 21; // altura da boca
  const head = `M${L} 104 Q${L} ${top} 100 ${top} Q${R} ${top} ${R} 104 Q${R} 132 ${jr} 150 Q${100 + h.jaw * 0.45} ${chin} 100 ${chin} Q${100 - h.jaw * 0.45} ${chin} ${jl} 150 Q${L} 132 ${L} 104 Z`;

  return (
    <>
      {backHair(look.hair, hair, hairDark, L, R, top)}
      {!headOnly && <>
        {/* ombros e pescoço */}
        <path d={`M${100 - h.shoulders - 30} 220 Q${100 - h.shoulders - 26} 178 84 170 L116 170 Q${100 + h.shoulders + 26} 178 ${100 + h.shoulders + 30} 220 Z`} fill="#6b4a2b" />
        <path d={`M${100 - h.shoulders - 30} 220 Q${100 - h.shoulders - 26} 178 84 170 L116 170 Q${100 + h.shoulders + 26} 178 ${100 + h.shoulders + 30} 220`} fill="none" stroke="#4a3220" strokeWidth={2} />
        <rect x={85} y={138} width={30} height={40} fill={darken(skin, 0.12)} />
        <path d="M85 170 L100 192 L115 170 Z" fill={darken(skin, 0.12)} />
        <path d="M83 170 L100 194 L117 170" fill="none" stroke="#d9a441" strokeWidth={3} />
      </>}
      {ears(race, look.feature, skin, shade, L)}
      <path d={head} fill={skin} stroke={shade} strokeWidth={1.5} />
      {/* bochechas */}
      <ellipse cx={78} cy={my - 16} rx={8} ry={4.5} fill="#e06a6a" opacity={0.13} />
      <ellipse cx={122} cy={my - 16} rx={8} ry={4.5} fill="#e06a6a" opacity={0.13} />
      {race === 'draconiano' && scales(skin, top)}
      {marks(look.marks, look.markColor, skin, top, my)}
      <Eyes kind={look.eyes} color={look.eyeColor} skin={skin} uid={uid} />
      {brows(look.brows, darken(hair, 0.15))}
      {nose(race === 'felino' && look.nose === 'focinho' ? 'gato' : look.nose, skin, line)}
      {beard(look.beard, hair, hairDark, h, L, R, jl, jr)}
      {mouth(look.mouth, skin, line, my)}
      {race === 'orc' && tusks(look.feature, my)}
      {race === 'felino' && <g stroke={lighten(skin, 0.6)} strokeWidth={1.2} opacity={0.8}><Both><path d={`M86 ${my - 12} L62 ${my - 16} M86 ${my - 9} L62 ${my - 7}`} /></Both></g>}
      {scar(look.scar, skin, top, chin)}
      {frontHair(look.hair, hair, hairDark, L, R, top)}
      {horns(race, look.feature, skin, top)}
    </>
  );
}

// ---------- cabelo ----------

function cap(L: number, R: number, top: number) {
  return `M${L - 2} 108 Q${L - 6} ${top - 10} 100 ${top - 12} Q${R + 6} ${top - 10} ${R + 2} 108 Q${R - 4} ${top + 24} ${R - 18} ${top + 20} Q100 ${top + 28} ${L + 18} ${top + 20} Q${L + 4} ${top + 24} ${L - 2} 108 Z`;
}

function backHair(style: string, c: string, dark: string, L: number, R: number, top: number) {
  switch (style) {
    case 'longo':
      return <path d={`M${L - 4} 104 Q${L - 8} ${top - 14} 100 ${top - 14} Q${R + 8} ${top - 14} ${R + 4} 104 L${R + 8} 200 Q${R - 4} 208 ${R - 14} 198 L124 150 L76 150 L${L + 14} 198 Q${L + 4} 208 ${L - 8} 200 Z`} fill={dark} />;
    case 'rabo':
      return <path d={`M118 ${top + 6} Q168 ${top + 10} 162 130 Q158 168 146 178 Q150 120 124 ${top + 20} Z`} fill={dark} />;
    case 'coque':
      return <g><circle cx={100} cy={top - 12} r={18} fill={c} /><circle cx={100} cy={top - 12} r={18} fill="none" stroke={dark} strokeWidth={2} /><path d={`M88 ${top - 16} Q100 ${top - 24} 112 ${top - 8}`} stroke={dark} strokeWidth={2} fill="none" /></g>;
    case 'cacheado':
      return <g fill={c} stroke={dark} strokeWidth={1.5}>{[[L + 2, 80], [L - 2, 106], [L + 4, 132], [R - 2, 80], [R + 2, 106], [R - 4, 132], [L + 14, top + 2], [R - 14, top + 2], [100, top - 8], [86, top - 6], [114, top - 6]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={20} />)}</g>;
    default:
      return null;
  }
}

function frontHair(style: string, c: string, dark: string, L: number, R: number, top: number) {
  const base = <path d={cap(L, R, top)} fill={c} stroke={dark} strokeWidth={1.5} />;
  switch (style) {
    case 'careca':
      return <ellipse cx={86} cy={top + 10} rx={10} ry={5} fill="#fff" opacity={0.18} transform={`rotate(-20 86 ${top + 10})`} />;
    case 'curto':
    case 'coque':
      return base;
    case 'rabo':
      return <g>{base}<rect x={120} y={top + 4} width={10} height={8} rx={2} fill="#7a2a22" transform={`rotate(30 125 ${top + 8})`} /></g>;
    case 'franja':
      return <g>{base}<path d={`M${L + 2} 96 Q${L + 6} ${top + 4} 100 ${top + 2} Q${R - 6} ${top + 4} ${R - 2} 96 Q${R - 12} ${top + 30} ${R - 22} ${top + 26} Q112 ${top + 40} 100 ${top + 28} Q88 ${top + 40} ${L + 22} ${top + 26} Q${L + 12} ${top + 30} ${L + 2} 96 Z`} fill={c} stroke={dark} strokeWidth={1.5} /></g>;
    case 'espetado':
      return <path d={`M${L - 2} 104 L${L - 8} ${top + 12} L${L + 6} ${top - 2} L${L + 8} ${top - 20} L${L + 26} ${top - 8} L92 ${top - 26} L104 ${top - 10} L118 ${top - 24} L${R - 12} ${top - 6} L${R + 6} ${top - 10} L${R + 2} ${top + 12} L${R + 4} 104 Q${R - 4} ${top + 24} ${R - 18} ${top + 20} Q100 ${top + 28} ${L + 18} ${top + 20} Q${L + 4} ${top + 24} ${L - 2} 104 Z`} fill={c} stroke={dark} strokeWidth={1.5} strokeLinejoin="round" />;
    case 'moicano':
      return <g><path d={cap(L, R, top)} fill={c} opacity={0.3} /><path d={`M90 ${top + 20} Q86 ${top - 14} 100 ${top - 34} Q114 ${top - 14} 110 ${top + 20} Q100 ${top + 14} 90 ${top + 20} Z`} fill={c} stroke={dark} strokeWidth={1.5} /></g>;
    case 'longo':
      return <g>{base}<Both><path d={`M${L - 3} 100 Q${L - 6} 140 ${L} 170 L${L + 12} 168 Q${L + 6} 130 ${L + 9} 98 Z`} fill={c} stroke={dark} strokeWidth={1.2} /></Both></g>;
    case 'trancas':
      return <g>{base}<Both>{[0, 1, 2, 3, 4, 5, 6].map((i) => <ellipse key={i} cx={L + 2} cy={116 + i * 13} rx={7} ry={8} fill={c} stroke={dark} strokeWidth={1.2} />)}<rect x={L - 3} y={204} width={10} height={6} rx={2} fill="#d9a441" /></Both></g>;
    case 'cacheado':
      return <g fill={c} stroke={dark} strokeWidth={1.5}>{base}{[[L + 8, top + 18], [L + 24, top + 8], [92, top + 2], [108, top + 2], [R - 24, top + 8], [R - 8, top + 18]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={13} />)}</g>;
    default:
      return base;
  }
}

// ---------- orelhas, chifres, presas ----------

function ears(race: RaceId, feature: string, skin: string, shade: string, L: number) {
  const inner = darken(skin, 0.18);
  if (race === 'elfo') {
    const tip = feature === 'curtas' ? `Q${L - 10} 92 ${L - 16} 76` : `Q${L - 18} 86 ${L - 32} 60`;
    return <Both><path d={`M${L + 4} 100 ${tip} Q${L - 18} 106 ${L + 4} 126 Z`} fill={skin} stroke={shade} strokeWidth={1.5} /><path d={`M${L + 2} 104 Q${L - 6} 96 ${L - 10} 86`} stroke={inner} strokeWidth={2} fill="none" /></Both>;
  }
  if (race === 'orc' || race === 'infernal') {
    return <Both><path d={`M${L + 4} 98 Q${L - 12} 94 ${L - 20} 80 Q${L - 14} 112 ${L + 4} 122 Z`} fill={skin} stroke={shade} strokeWidth={1.5} /></Both>;
  }
  if (race === 'draconiano') {
    return <Both><path d={`M${L + 4} 94 L${L - 24} 82 L${L - 12} 98 L${L - 28} 108 L${L - 12} 116 L${L - 22} 130 L${L + 4} 124 Z`} fill={darken(skin, 0.18)} stroke={shade} strokeWidth={1.5} strokeLinejoin="round" /></Both>;
  }
  if (race === 'felino') {
    const pink = mix(skin, '#e8a0a0', 0.5);
    const outer = feature === 'redondas' ? 'M60 80 Q50 30 94 56 Z' : 'M62 80 L56 22 L96 56 Z';
    const innerD = feature === 'redondas' ? 'M66 74 Q60 42 86 58 Z' : 'M67 72 L63 36 L88 58 Z';
    return <Both><path d={outer} fill={skin} stroke={shade} strokeWidth={1.5} strokeLinejoin="round" /><path d={innerD} fill={pink} />
      {feature === 'tufos' && <path d="M56 22 l-3 -10 M56 22 l3 -11 M56 22 l-7 -6" stroke={darken(skin, 0.4)} strokeWidth={2} strokeLinecap="round" />}</Both>;
  }
  const big = race === 'pequenino';
  return <Both><ellipse cx={L + 2} cy={110} rx={big ? 10 : 8} ry={big ? 15 : 13} fill={skin} stroke={shade} strokeWidth={1.5} /><path d={`M${L + 1} 102 Q${L - 4} 110 ${L + 1} 118`} stroke={inner} strokeWidth={2} fill="none" /></Both>;
}

function horns(race: RaceId, feature: string, skin: string, top: number) {
  if (race === 'infernal') {
    const c = '#2e2426';
    const d = feature === 'curvos' ? `M76 ${top + 14} Q56 ${top - 10} 70 ${top - 32} Q70 ${top - 10} 88 ${top + 8} Z`
      : feature === 'carneiro' ? `M72 ${top + 16} Q42 ${top + 4} 46 ${top + 32} Q50 ${top + 54} 68 ${top + 46} Q56 ${top + 40} 58 ${top + 32} Q62 ${top + 22} 76 ${top + 28} Z`
      : `M78 ${top + 12} Q72 ${top - 4} 76 ${top - 16} Q82 ${top - 2} 88 ${top + 8} Z`;
    return <Both><path d={d} fill={c} stroke="#000" strokeWidth={1} /><path d={d} fill="#fff" opacity={0.08} transform="translate(2 1)" /></Both>;
  }
  if (race === 'draconiano') {
    const bone = '#e8dcc0';
    if (feature === 'crista') {
      return <g fill={darken(skin, 0.25)} stroke={darken(skin, 0.5)} strokeWidth={1}>
        <path d={`M100 ${top + 2} L92 ${top - 8} L100 ${top - 28} L108 ${top - 8} Z`} />
        <Both><path d={`M86 ${top + 4} L78 ${top - 14} L94 ${top - 2} Z`} /></Both>
      </g>;
    }
    const d = feature === 'retos' ? `M74 ${top + 12} L60 ${top - 30} L86 ${top + 6} Z` : `M72 ${top + 14} Q52 ${top} 42 ${top - 24} Q62 ${top - 8} 82 ${top + 8} Z`;
    return <Both><path d={d} fill={bone} stroke="#8a7a5a" strokeWidth={1.2} /></Both>;
  }
  return null;
}

function tusks(feature: string, my: number) {
  if (feature === 'nenhuma') return null;
  const d = feature === 'grandes' ? `M87 ${my + 4} L82 ${my - 16} L93 ${my + 2} Z` : `M89 ${my + 3} L87 ${my - 8} L93 ${my + 2} Z`;
  return <Both><path d={d} fill="#f1ead2" stroke="#9a907a" strokeWidth={1} strokeLinejoin="round" /></Both>;
}

function scales(skin: string, top: number) {
  const c = darken(skin, 0.22);
  const rows: [number, number][] = [];
  for (const [x0, y] of [[70, 116], [74, 124], [70, 132]] as const) for (let i = 0; i < 3; i++) rows.push([x0 + i * 7, y]);
  return <g stroke={c} strokeWidth={1.2} fill="none" opacity={0.8}>
    <Both>{rows.map(([x, y], i) => <path key={i} d={`M${x} ${y} q3.5 -4 7 0`} />)}</Both>
    {[0, 1, 2].map((i) => <path key={i} d={`M${90 + i * 7} ${top + 14} q3.5 -4 7 0`} />)}
  </g>;
}

// ---------- rosto ----------

const EYE_SHAPES: Record<string, { d: string; lid: string; iris: number }> = {
  amendoado: { d: 'M-11 0 Q-2 -8 11 -1 Q2 6 -11 0 Z', lid: 'M-11 0 Q-2 -8 11 -1', iris: 4.8 },
  redondo: { d: 'M-9.5 0 A9.5 7 0 0 1 9.5 0 A9.5 7 0 0 1 -9.5 0 Z', lid: 'M-9.5 0 A9.5 7 0 0 1 9.5 0', iris: 5 },
  estreito: { d: 'M-11 0 Q0 -4.5 11 -1 Q0 3.5 -11 0 Z', lid: 'M-11 0 Q0 -4.5 11 -1', iris: 4 },
  pesado: { d: 'M-11 0 Q-2 -8 11 -1 Q2 6 -11 0 Z', lid: 'M-11.5 -1.5 Q-1 -5 11.5 -1', iris: 4.8 },
  felino: { d: 'M-11 1 Q-2 -8 11 -2 Q2 6 -11 1 Z', lid: 'M-11 1 Q-2 -8 11 -2', iris: 6.2 },
  brilhante: { d: 'M-11 0 Q-2 -8 11 -1 Q2 6 -11 0 Z', lid: 'M-11 0 Q-2 -8 11 -1', iris: 0 },
};

function Eyes({ kind, color, skin, uid }: { kind: string; color: string; skin: string; uid: string }) {
  const e = EYE_SHAPES[kind] ?? EYE_SHAPES.amendoado;
  const one = (side: 'l' | 'r') => {
    const id = `eye${uid}${side}`;
    return (
      <g transform={side === 'l' ? 'translate(82 106)' : 'translate(118 106) scale(-1 1)'}>
        <clipPath id={id}><path d={e.d} /></clipPath>
        {kind === 'brilhante' ? (
          <g><path d={e.d} fill={color} /><path d={e.d} fill={lighten(color, 0.55)} transform="scale(.55)" /></g>
        ) : (
          <g clipPath={`url(#${id})`}>
            <path d={e.d} fill="#f8f4ec" />
            <circle cx={side === 'l' ? 1 : -1} cy={0} r={e.iris} fill={color} />
            {kind === 'felino'
              ? <ellipse cx={side === 'l' ? 1 : -1} cy={0} rx={1.3} ry={5} fill="#111" />
              : <circle cx={side === 'l' ? 1 : -1} cy={0} r={e.iris * 0.48} fill="#111" />}
            <circle cx={side === 'l' ? 2.6 : 0.6} cy={-2} r={1.2} fill="#fff" />
            {kind === 'pesado' && <path d="M-12 -8 L12 -8 L12 -1 Q-1 -5 -12 -1.5 Z" fill={darken(skin, 0.08)} />}
          </g>
        )}
        <path d={e.lid} fill="none" stroke="#2a1e15" strokeWidth={2} strokeLinecap="round" />
      </g>
    );
  };
  return <>{one('l')}{one('r')}</>;
}

const BROW_SHAPES: Record<string, { d: string; w: number }> = {
  fino: { d: 'M-12 -12 Q-1 -18 11 -14', w: 2 },
  reto: { d: 'M-12 -14 L11 -15', w: 3.5 },
  grosso: { d: 'M-12 -12 Q-1 -19 12 -14', w: 5.5 },
  arqueado: { d: 'M-12 -11 Q-4 -22 12 -14', w: 3 },
  bravo: { d: 'M-12 -18 Q0 -16 11 -10', w: 4.5 },
};

function brows(kind: string, c: string) {
  const b = BROW_SHAPES[kind];
  if (!b) return null;
  return (
    <g stroke={c} strokeWidth={b.w} fill="none" strokeLinecap="round">
      <path d={b.d} transform="translate(82 106)" />
      <path d={b.d} transform="translate(118 106) scale(-1 1)" />
    </g>
  );
}

function nose(kind: string, skin: string, line: string) {
  const s = { stroke: line, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (kind) {
    case 'pequeno': return <g><path d="M95 124 Q100 128 105 124" {...s} /></g>;
    case 'largo': return <g><path d="M96 110 Q94 119 90 124 Q94 130 100 128 Q106 130 110 124 Q106 119 104 110" {...s} /></g>;
    case 'adunco': return <path d="M98 104 Q111 116 105 127 Q100 130 95 126" {...s} />;
    case 'arrebitado': return <path d="M98 110 Q97 120 95 123 Q99 127 106 121" {...s} />;
    case 'focinho': return <g><ellipse cx={100} cy={124} rx={10} ry={6.5} fill={darken(skin, 0.12)} /><ellipse cx={96} cy={125} rx={2} ry={1.6} fill={line} /><ellipse cx={104} cy={125} rx={2} ry={1.6} fill={line} /></g>;
    case 'gato': return <g><path d="M94 121 L106 121 L100 128 Z" fill="#d98a8a" stroke={line} strokeWidth={1} strokeLinejoin="round" /><path d="M100 128 V133" {...s} /></g>;
    default: return <path d="M97 108 Q95 120 93 125 Q100 130 107 125" {...s} />;
  }
}

function mouth(kind: string, skin: string, line: string, my: number) {
  const lip = mix(skin, '#a8404a', 0.4);
  const s = { stroke: line, strokeWidth: 2.2, fill: 'none', strokeLinecap: 'round' as const };
  switch (kind) {
    case 'sorriso': return <path d={`M87 ${my - 3} Q100 ${my + 9} 113 ${my - 3}`} {...s} strokeWidth={2.4} />;
    case 'serio': return <path d={`M90 ${my + 1} L110 ${my + 1}`} {...s} />;
    case 'torto': return <path d={`M89 ${my + 1} Q101 ${my + 3} 112 ${my - 5}`} {...s} />;
    case 'cheio': return <g>
      <path d={`M87 ${my} Q94 ${my - 6} 100 ${my - 3} Q106 ${my - 6} 113 ${my} Q100 ${my + 2} 87 ${my} Z`} fill={lip} />
      <path d={`M87 ${my} Q100 ${my + 11} 113 ${my} Q100 ${my + 3} 87 ${my} Z`} fill={lighten(lip, 0.1)} />
      <path d={`M87 ${my} Q100 ${my + 3} 113 ${my}`} stroke={darken(lip, 0.35)} strokeWidth={1.2} fill="none" />
    </g>;
    case 'aberto': return <g>
      <path d={`M88 ${my - 2} Q100 ${my + 13} 112 ${my - 2} Q100 ${my + 1} 88 ${my - 2} Z`} fill="#5a1e22" stroke={line} strokeWidth={1.5} strokeLinejoin="round" />
      <path d={`M91 ${my - 0.5} Q100 ${my + 2} 109 ${my - 0.5} L108 ${my + 2.5} Q100 ${my + 4.5} 92 ${my + 2.5} Z`} fill="#fff" />
    </g>;
    default: return <path d={`M90 ${my} Q100 ${my + 3} 110 ${my}`} {...s} />;
  }
}

function beard(kind: string, c: string, dark: string, h: Head, L: number, R: number, jl: number, jr: number) {
  const chin = h.chin;
  const my = chin - 21;
  const stache = <path d={`M84 ${my - 2} Q88 ${my - 12} 100 ${my - 9} Q112 ${my - 12} 116 ${my - 2} Q108 ${my - 6} 100 ${my - 5} Q92 ${my - 6} 84 ${my - 2} Z`} fill={c} stroke={dark} strokeWidth={1} />;
  const full = (bottom: number) => `M${L + 1} 106 Q${L} 140 ${jl - 2} 154 Q100 ${bottom} ${jr + 2} 154 Q${R} 140 ${R - 1} 106 L${R - 7} 108 Q${R - 8} 136 114 ${my + 5} Q100 ${my + 10} 86 ${my + 5} Q${L + 8} 136 ${L + 7} 108 Z`;
  switch (kind) {
    case 'porfazer':
      return <g fill={c} opacity={0.3}>
        <path d={`M${L + 2} 114 Q${L + 4} 134 ${jl} 150 Q${100 - h.jaw * 0.45} ${chin} 100 ${chin} Q${100 + h.jaw * 0.45} ${chin} ${jr} 150 Q${R - 4} 134 ${R - 2} 114 Q${R - 8} 138 112 ${my + 5} Q100 ${my + 9} 88 ${my + 5} Q${L + 8} 138 ${L + 2} 114 Z`} />
        <ellipse cx={100} cy={my - 6} rx={13} ry={4} />
      </g>;
    case 'bigode': return stache;
    case 'cavanhaque': return <g>{stache}<path d={`M92 ${my + 7} Q100 ${my + 4} 108 ${my + 7} L105 ${chin + 6} Q100 ${chin + 10} 95 ${chin + 6} Z`} fill={c} stroke={dark} strokeWidth={1} /></g>;
    case 'cheia': return <g><path d={full(chin + 20)} fill={c} stroke={dark} strokeWidth={1.2} />{stache}</g>;
    case 'longa': return <g><path d={full(chin + 52)} fill={c} stroke={dark} strokeWidth={1.2} /><path d={`M94 ${chin + 4} Q96 ${chin + 26} 100 ${chin + 44} M106 ${chin + 4} Q104 ${chin + 26} 100 ${chin + 44}`} stroke={dark} strokeWidth={1.2} fill="none" />{stache}</g>;
    case 'trancada': return <g>
      <path d={full(chin + 24)} fill={c} stroke={dark} strokeWidth={1.2} />
      {[-9, 9].map((dx) => <g key={dx}>{[0, 1, 2, 3].map((i) => <ellipse key={i} cx={100 + dx} cy={chin + 14 + i * 10} rx={6} ry={6.5} fill={c} stroke={dark} strokeWidth={1.2} />)}<rect x={100 + dx - 5} y={chin + 50} width={10} height={6} rx={2} fill="#d9a441" /></g>)}
      {stache}
    </g>;
    default: return null;
  }
}

function marks(kind: string, color: string, skin: string, top: number, my: number) {
  switch (kind) {
    case 'sardas':
      return <g fill={darken(skin, 0.3)}>{[[80, 120], [86, 123], [76, 126], [84, 128], [120, 120], [114, 123], [124, 126], [116, 128], [96, 116], [104, 117], [100, 113]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={1.4} />)}</g>;
    case 'sinal': return <circle cx={121} cy={my - 7} r={2.2} fill={darken(skin, 0.55)} />;
    case 'pintura':
      return <g stroke={color} strokeWidth={3} strokeLinecap="round" opacity={0.9}><Both>{[116, 122, 128].map((y) => <path key={y} d={`M${72} ${y} L${88} ${y + 2}`} />)}</Both><path d={`M100 ${top + 18} V${top + 34}`} /></g>;
    case 'tatuagem':
      return <g stroke={color} strokeWidth={2.4} fill="none" strokeLinecap="round" opacity={0.85}>
        <path d="M70 90 Q63 106 71 122 Q77 132 75 146" /><path d="M74 98 Q80 108 76 118" /><circle cx={72} cy={84} r={2} fill={color} /><circle cx={80} cy={136} r={2} fill={color} />
      </g>;
    case 'runas':
      return <g stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.9}>
        <path d={`M86 ${top + 30} l4 -9 l4 9 M100 ${top + 19} v11 M96 ${top + 23} h8 M108 ${top + 21} l6 0 l-3 8`} />
      </g>;
    case 'manchas':
      return <g fill={lighten(skin, 0.35)}><ellipse cx={78} cy={118} rx={7} ry={5} transform="rotate(-20 78 118)" /><ellipse cx={122} cy={top + 34} rx={6} ry={4} /><ellipse cx={106} cy={my + 10} rx={5} ry={3} /></g>;
    default: return null;
  }
}

function scar(kind: string, skin: string, top: number, chin: number) {
  const paths: Record<string, string> = {
    olho: 'M76 88 L87 126',
    bochecha: 'M112 118 L131 133',
    testa: `M84 ${top + 22} Q98 ${top + 16} 112 ${top + 24}`,
    labio: `M106 ${chin - 28} L109 ${chin - 14}`,
    garras: 'M68 104 L84 132 M74 100 L90 128 M80 97 L95 122',
    queixo: `M94 ${chin - 13} L106 ${chin - 3} M106 ${chin - 13} L94 ${chin - 3}`,
  };
  const d = paths[kind];
  if (!d) return null;
  return <g fill="none" strokeLinecap="round">
    <path d={d} stroke={mix(skin, '#f0c8c0', 0.45)} strokeWidth={4} />
    <path d={d} stroke={darken(skin, 0.35)} strokeWidth={1} opacity={0.6} />
  </g>;
}
