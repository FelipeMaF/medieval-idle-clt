import type { Hero as HeroDef, HeroLook } from '@codex/core';
import { PortraitLayers } from './Portrait.tsx';
import { defaultLook } from './looks.ts';

const DEFAULT_LOOK: HeroLook = defaultLook('humano', 'masculino');
import { useEffect, useRef } from 'react';

/**
 * Cena 2D animada da vila (teste de estilo). Tudo é SVG desenhado no código, em camadas:
 * céu → colinas e castelo → casas → barracas e árvores → praça e fonte → frente.
 * Parallax leve pelo mouse/inclinação e animações em CSS (nuvens, fumaça, bandeiras, água, partículas).
 * É um placeholder: a ideia é trocar cada camada por arte de verdade sem mudar a estrutura.
 */
export type HeroTool = 'stick' | 'sword' | 'pickaxe' | 'axe' | 'rod' | 'hoe' | 'hammer' | 'saw' | 'spoon' | 'pick' | 'staff' | 'holystaff' | 'bow' | 'mace' | null;
/** Roupa do herói. Por enquanto uma por classe; no futuro, montada a partir do equipamento. */
export type Outfit = 'guerreiro' | 'mago' | 'arqueiro' | 'clerigo';
/** Como o braço se mexe trabalhando: golpe de cima para baixo, vai e vem (serrote), mexer (panela), parado (vara). */
export type HeroAnim = 'swing' | 'saw' | 'stir' | 'hold' | 'push' | 'pick' | 'shove' | 'cast' | 'shoot';
/** Uma cena por lugar/ação. Cada uma é feita de camadas (fundo, meio, objeto da ação, frente) para trocar por arte depois. */
export type SceneId =
  | 'vila' | 'mina' | 'bosque' | 'lago' | 'plantacao' | 'serraria' | 'forja' | 'cozinha' | 'alquimia' | 'cacada' | 'fazenda'
  | 'p-porta' | 'p-cadeado' | 'p-rio' | 'p-placa' | 'p-trave' | 'p-acampamento';

const HOUSES = [
  { x: 120, w: 170, h: 170, roof: '#8a4528' },
  { x: 300, w: 140, h: 210, roof: '#6e5636' },
  { x: 455, w: 190, h: 160, roof: '#93502c' },
  { x: 960, w: 180, h: 190, roof: '#6e5636' },
  { x: 1150, w: 150, h: 220, roof: '#8a4528' },
  { x: 1315, w: 190, h: 165, roof: '#7b4a2a' },
];
const STALLS = [
  { x: 210, c1: '#b8402f', c2: '#f1e3c0' },
  { x: 400, c1: '#2f6f8f', c2: '#f1e3c0' },
  { x: 1060, c1: '#4e7d32', c2: '#f1e3c0' },
  { x: 1250, c1: '#b8862f', c2: '#f1e3c0' },
];
const TREES = [40, 700, 880, 1530];
const MOTES = Array.from({ length: 18 }, (_, i) => ({ x: (i * 97) % 1600, y: 380 + ((i * 53) % 260), d: 6 + (i % 5) * 2, delay: -(i * 1.3) }));

function House({ x, w, h, roof, i }: (typeof HOUSES)[number] & { i: number }) {
  const base = 470;
  const top = base - h;
  return (
    <g>
      {/* chaminé e fumaça */}
      <rect x={x + w * 0.68} y={top - 62} width={18} height={50} fill="#5d4b3b" />
      {[0, 1, 2].map((k) => (
        <circle key={k} className="smoke" cx={x + w * 0.68 + 9} cy={top - 66} r={10} style={{ animationDelay: `${-(k * 1.4 + i * 0.7)}s` }} />
      ))}
      <rect x={x} y={top} width={w} height={h} fill="#e6d2a6" />
      {/* enxaimel */}
      <g stroke="#5b3a1e" strokeWidth={7} fill="none">
        <rect x={x} y={top} width={w} height={h} />
        <line x1={x} y1={top + h * 0.45} x2={x + w} y2={top + h * 0.45} />
        <line x1={x + w / 3} y1={top} x2={x + w / 3} y2={base} />
        <line x1={x + (2 * w) / 3} y1={top} x2={x + (2 * w) / 3} y2={base} />
        <line x1={x} y1={top} x2={x + w / 3} y2={top + h * 0.45} />
        <line x1={x + w} y1={top} x2={x + (2 * w) / 3} y2={top + h * 0.45} />
      </g>
      <polygon points={`${x - 22},${top + 4} ${x + w / 2},${top - 95} ${x + w + 22},${top + 4}`} fill={roof} />
      <polygon points={`${x - 22},${top + 4} ${x + w / 2},${top - 95} ${x + w / 2},${top - 80} ${x - 4},${top + 4}`} fill="#000" opacity={0.15} />
      {/* janelas com luz */}
      <rect className="window" x={x + w / 3 + 12} y={top + 22} width={w / 3 - 24} height={h * 0.45 - 40} rx={4} style={{ animationDelay: `${-i}s` }} />
      <rect x={x + 14} y={top + h * 0.45 + 18} width={w / 3 - 26} height={h * 0.55 - 18} rx={6} fill="#4a2f1a" />
      <rect className="window" x={x + (2 * w) / 3 + 12} y={top + h * 0.45 + 22} width={w / 3 - 24} height={h * 0.3} rx={4} style={{ animationDelay: `${-i * 1.7}s` }} />
    </g>
  );
}

function Stall({ x, c1, c2 }: (typeof STALLS)[number]) {
  const y = 520;
  const stripes = Array.from({ length: 6 }, (_, k) => k);
  return (
    <g>
      <rect x={x + 4} y={y} width={8} height={70} fill="#4a2f1a" />
      <rect x={x + 128} y={y} width={8} height={70} fill="#4a2f1a" />
      <rect x={x - 4} y={y + 46} width={148} height={26} fill="#6b4524" />
      {/* mercadorias */}
      {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={x + 18 + k * 26} cy={y + 42} r={9} fill={['#d9a441', '#c0552f', '#7da34a', '#d9a441', '#a0522d'][k]} />)}
      <g className="awning" style={{ transformOrigin: `${x + 70}px ${y - 30}px` }}>
        {stripes.map((k) => (
          <polygon key={k} fill={k % 2 ? c2 : c1}
            points={`${x - 10 + k * 26.7},${y - 30} ${x - 10 + (k + 1) * 26.7},${y - 30} ${x - 10 + (k + 1) * 26.7},${y + 2} ${x - 10 + k * 26.7},${y + 6}`} />
        ))}
      </g>
    </g>
  );
}

function Tree({ x }: { x: number }) {
  return (
    <g>
      <rect x={x - 10} y={440} width={20} height={130} fill="#4b3320" />
      <g className="sway" style={{ transformOrigin: `${x}px 560px` }}>
        <circle cx={x} cy={420} r={70} fill="#3f6b2c" />
        <circle cx={x - 45} cy={455} r={48} fill="#355d25" />
        <circle cx={x + 45} cy={450} r={52} fill="#4a7a33" />
        <circle cx={x + 10} cy={380} r={45} fill="#558a3a" />
      </g>
    </g>
  );
}

function Fountain() {
  const cx = 800, by = 600;
  return (
    <g>
      <ellipse cx={cx} cy={by + 18} rx={170} ry={34} fill="#6f6a60" />
      <ellipse cx={cx} cy={by + 8} rx={160} ry={30} fill="#8d877b" />
      <ellipse cx={cx} cy={by + 6} rx={140} ry={22} fill="#3f7fa0" />
      {[0, 1, 2].map((k) => <ellipse key={k} className="ripple" cx={cx} cy={by + 6} rx={40} ry={8} style={{ animationDelay: `${-k}s` }} />)}
      <rect x={cx - 12} y={by - 110} width={24} height={116} fill="#8d877b" />
      <ellipse cx={cx} cy={by - 108} rx={60} ry={12} fill="#8d877b" />
      <ellipse cx={cx} cy={by - 110} rx={52} ry={8} fill="#4b8fb0" />
      <rect x={cx - 6} y={by - 160} width={12} height={52} fill="#8d877b" />
      {/* jatos d'água */}
      {[-1, 1].map((s) => (
        <path key={s} className="jet" d={`M${cx} ${by - 160} q ${s * 50} -40 ${s * 75} 48`} />
      ))}
      {[-1, 1].map((s) => (
        <path key={`b${s}`} className="jet" d={`M${cx + s * 50} ${by - 108} q ${s * 40} -10 ${s * 70} 108`} style={{ animationDelay: '-.4s' }} />
      ))}
    </g>
  );
}

/** Peça vestida: de qual conjunto (classe) e de qual tier. */
export interface WornPiece { set: Outfit; tier: number }
export type WornGear = Partial<Record<'capacete' | 'peitoral' | 'luvas' | 'botas', WornPiece>>;

/** Cor do metal/material por tier (T1 couro, T2 cobre, T3 ferro, T4 ouro, T5 mitril). */
const TIER_METAL = ['#8a5a30', '#b87333', '#8b8f96', '#d9a441', '#9fd3d6'];
const metal = (t: number) => TIER_METAL[Math.min(Math.max(t, 1), 5) - 1];

/** Cores de cada conjunto. O guerreiro usa o metal do tier. */
function setColors(p: WornPiece) {
  switch (p.set) {
    case 'mago': return { main: '#4b3f9e', dark: '#2c2a5e', trim: '#d9a441', cape: '#2c2a5e' };
    case 'arqueiro': return { main: '#6b8f3e', dark: '#3f5a26', trim: '#8a5a30', cape: '#2f5a2c' };
    case 'clerigo': return { main: '#ece6d6', dark: '#cfc6b0', trim: '#d9a441', cape: '#6fa0c8' };
    default: return { main: metal(p.tier), dark: darkenHex(metal(p.tier), 0.25), trim: '#a9adb3', cape: '#7a2a22' };
  }
}
function darkenHex(c: string, t: number) {
  const n = parseInt(c.slice(1), 16);
  const f = (v: number) => Math.round(v * (1 - t)).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

/**
 * Herói em camadas: corpo (pele + saia de palha) e, por cima, cada peça equipada
 * (botas, peitoral, luvas, capacete) desenhada pelo conjunto e tier dela.
 * Cada peça desenha só a parte do corpo dela: o peitoral não traz calça, botas nem capa.
 */
function Hero({ tool, scene, working, anim, x = 640, flip = false, hero, gear = {} }: { tool: HeroTool; scene?: SceneId; working: boolean; anim: HeroAnim; x?: number; flip?: boolean; hero?: HeroDef; gear?: WornGear }) {
  const strike = tool === 'stick' ? scene && STICK_STRIKE[scene] : tool ? STRIKE[tool] : undefined;
  const skin = hero?.look.skin ?? '#e0b48a';
  const skinDark = darkenHex(skin, 0.15);
  const fem = hero?.sex === 'feminino';
  const { capacete: helm, peitoral: chest, luvas: gloves, botas: boots } = gear;
  const c = chest && setColors(chest);
  const robe = chest && (chest.set === 'mago' || chest.set === 'clerigo');
  return (
    <g className={`hero ${working ? 'working' : ''} anim-${anim}${strike ? ' strike' : ''}`} transform={`translate(${x} 700) scale(${flip ? -1.3 : 1.3} 1.3)`}
      style={strike ? { ['--a2' as string]: `${strike.arm}deg`, ['--w2' as string]: `${strike.wrist}deg` } : undefined}>
      <ellipse cx={0} cy={0} rx={55} ry={12} fill="#000" opacity={0.3} />
      <g className="hero-body">
        {/* pernas: pele; botas por cima (só se as botas estiverem equipadas) */}
        <g className="layer-legs">
          <rect x={-22} y={-62} width={17} height={58} rx={5} fill={skin} />
          <rect x={6} y={-62} width={17} height={58} rx={5} fill={skin} />
          <rect x={-24} y={-8} width={20} height={8} rx={4} fill={skinDark} />
          <rect x={4} y={-8} width={20} height={8} rx={4} fill={skinDark} />
          {boots && <Boots p={boots} />}
        </g>
        {/* saia de palha: o que o herói veste sempre; o peitoral cobre só o tronco (a túnica do mago/clérigo cobre a saia) */}
        <g className="layer-skirt">
          <path d="M-31 -78 L31 -78 L36 -36 Q0 -30 -36 -36 Z" fill="#d6b25e" />
          {[-30, -22, -14, -6, 2, 10, 18, 26].map((sx) => <path key={sx} d={`M${sx} -76 L${sx + 2} -36`} stroke="#a8843a" strokeWidth={2} />)}
          <rect x={-32} y={-82} width={64} height={7} rx={3} fill="#a8843a" />
        </g>
        <g className="layer-torso">
          <rect x={-30} y={-150} width={60} height={74} rx={14} fill={skin} />
          {!chest && (fem
            ? <path d="M-30 -132 Q0 -122 30 -132 L30 -114 Q0 -104 -30 -114 Z" fill="#d6b25e" stroke="#a8843a" strokeWidth={2} />
            : <path d="M-14 -126 Q-6 -120 0 -126 Q6 -120 14 -126 M0 -112 v14" stroke={skinDark} strokeWidth={2} fill="none" />)}
          {c && chest && <Chest p={chest} c={c} robe={!!robe} />}
        </g>
        {/* braço de trás */}
        <rect x={-42} y={-142} width={16} height={62} rx={8} fill={skinDark} />
        {c && <rect x={-42} y={-142} width={16} height={26} rx={8} fill={c.dark} />}
        {gloves && <rect x={-42} y={-102} width={16} height={22} rx={6} fill={darkenHex(setColors(gloves).main, 0.15)} />}
        {/* aljava: vai com o arco, não com o peitoral */}
        {tool === 'bow' && <g transform="translate(-34 -150) rotate(-20)"><rect x={-8} y={0} width={16} height={50} rx={4} fill="#7a5230" />{[-4, 1, 6].map((dx) => <path key={dx} d={`M${dx} 0 v-14 l-4 -6 M${dx} -14 l4 -6`} stroke="#e8e0cc" strokeWidth={2} fill="none" />)}</g>}
        <g className="layer-head">
          {/* a mesma cabeça do retrato criado (de frente), em escala */}
          <g transform="translate(0 -176) scale(0.6) translate(-100 -106)">
            <PortraitLayers race={hero?.race ?? 'humano'} sex={hero?.sex ?? 'masculino'} look={hero?.look ?? DEFAULT_LOOK} headOnly />
          </g>
          {helm && <Helm p={helm} />}
        </g>
        {/* braço da frente + arma ou ferramenta */}
        <g className="arm" style={{ transformOrigin: '28px -136px' }}>
          <rect x={22} y={-142} width={16} height={60} rx={8} fill={skin} />
          {c && <rect x={22} y={-142} width={16} height={26} rx={8} fill={c.main} />}
          {gloves ? <><rect x={22} y={-102} width={16} height={22} rx={6} fill={setColors(gloves).main} /><circle cx={30} cy={-80} r={9.5} fill={darkenHex(setColors(gloves).main, 0.1)} /></>
            : <circle cx={30} cy={-80} r={9} fill={skin} />}
          <g transform={`translate(30 -80) rotate(${strike ? 90 : 0})`}><g className="tool">{toolShape(tool)}</g></g>
        </g>
      </g>
    </g>
  );
}

function Chest({ p, c, robe }: { p: WornPiece; c: ReturnType<typeof setColors>; robe: boolean }) {
  return (
    <g className={`piece chest set-${p.set}`}>
      {robe && <path d="M-31 -100 L-38 -10 Q0 -2 38 -10 L31 -100 Z" fill={darkenHex(c.main, 0.06)} />}
      <rect x={-30} y={-150} width={60} height={robe ? 70 : 80} rx={14} fill={c.main} />
      {p.set === 'guerreiro' && <g stroke={c.dark} strokeWidth={1.5} opacity={0.6}>{[-136, -126, -116, -106].map((y) => <path key={y} d={`M-26 ${y} q6 4 13 0 q6 4 13 0 q6 4 13 0 q6 4 13 0`} fill="none" />)}</g>}
      <rect x={-30} y={-90} width={60} height={12} fill={p.set === 'clerigo' ? '#b08a3a' : '#5b3a1e'} />
      <rect x={-6} y={-90} width={12} height={12} fill={p.set === 'mago' ? '#8fd3ff' : '#d9a441'} />
      <path d="M-30 -140 h60 v10 h-60 Z" fill={c.trim} />
      {p.set === 'clerigo' && <g fill="none" stroke={c.trim} strokeWidth={3}><circle cx={0} cy={-113} r={9} />{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M0 -125 v-5" transform={`rotate(${a} 0 -113)`} />)}</g>}
      {p.set === 'arqueiro' && <path d="M-26 -146 L22 -84" stroke="#5b3a1e" strokeWidth={5} />}
      {p.set === 'mago' && <path d="M0 -140 V-90" stroke={c.trim} strokeWidth={3} />}
    </g>
  );
}

function Boots({ p }: { p: WornPiece }) {
  const c = setColors(p);
  switch (p.set) {
    case 'mago': // sandálias
      return <g className="piece boots set-mago" stroke="#6b4524" strokeWidth={3}>{[-14, 14].map((bx) => <g key={bx}><path d={`M${bx - 10} -2 h20`} strokeWidth={4} /><path d={`M${bx - 6} -10 L${bx + 6} -2 M${bx + 6} -10 L${bx - 6} -2`} /></g>)}</g>;
    case 'clerigo':
      return <g className="piece boots set-clerigo">{[-14, 14].map((bx) => <rect key={bx} x={bx - 12} y={-14} width={24} height={14} rx={5} fill={c.dark} />)}</g>;
    case 'arqueiro':
      return <g className="piece boots set-arqueiro">{[-14, 14].map((bx) => <g key={bx}><rect x={bx - 10} y={-38} width={20} height={36} rx={4} fill="#6b4524" /><rect x={bx - 12} y={-12} width={24} height={12} rx={4} fill="#4a2f18" /><rect x={bx - 10} y={-38} width={20} height={5} fill="#8a5a30" /></g>)}</g>;
    default:
      return <g className="piece boots set-guerreiro">{[-14, 14].map((bx) => <g key={bx}><rect x={bx - 10} y={-40} width={20} height={34} rx={4} fill={c.main} /><rect x={bx - 13} y={-12} width={26} height={12} rx={4} fill={c.dark} /><circle cx={bx} cy={-40} r={5} fill={c.dark} /></g>)}</g>;
  }
}

function Helm({ p }: { p: WornPiece }) {
  const c = setColors(p);
  switch (p.set) {
    case 'mago':
      return <g className="piece helm set-mago" fill={c.dark}><ellipse cx={0} cy={-200} rx={38} ry={8} /><path d="M-22 -202 Q-8 -238 6 -268 Q14 -240 24 -202 Z" /><path d="M-22 -207 h46 v5 h-46 Z" fill={c.trim} /></g>;
    case 'arqueiro':
      return <path className="piece helm set-arqueiro" d="M-34 -146 Q-40 -218 0 -220 Q40 -218 34 -146 L24 -146 Q30 -204 0 -206 Q-30 -204 -24 -146 Z" fill={c.cape} />;
    case 'clerigo':
      return <g className="piece helm set-clerigo"><path d="M-25 -194 Q0 -202 25 -194" stroke={c.trim} strokeWidth={4} fill="none" /><circle cx={0} cy={-199} r={4} fill="#8fd3ff" /></g>;
    default:
      return <g className="piece helm set-guerreiro"><path d="M-28 -186 Q-28 -216 0 -216 Q28 -216 28 -186 Z" fill={c.main} /><rect x={-31} y={-191} width={62} height={7} rx={3} fill={c.dark} /><rect x={-2.5} y={-186} width={5} height={14} rx={2} fill={c.dark} /></g>;
  }
}

/**
 * Pose do golpe: ângulo do braço e do pulso no instante do impacto, calculados para a cabeça
 * da ferramenta cair no alvo da cena (tronco, rocha, terra, peça na bigorna, monstro),
 * com o herói na posição HERO_X da cena. A ferramenta fica a 90° na mão.
 */
const STRIKE: Partial<Record<NonNullable<HeroTool>, { arm: number; wrist: number }>> = {
  axe: { arm: -58, wrist: 58 },
  pickaxe: { arm: -92, wrist: 152 },
  hoe: { arm: -16, wrist: 108 },
  hammer: { arm: -104, wrist: 128 },
  sword: { arm: -28, wrist: 30 },
  mace: { arm: -28, wrist: 30 },
};
/** O pau não tem cabeça: a ponta dele é que bate, então a pose depende do alvo da cena. */
const STICK_STRIKE: Partial<Record<SceneId, { arm: number; wrist: number }>> = {
  bosque: { arm: -45, wrist: 50 },
  mina: { arm: -85, wrist: 130 },
};
const HERO_X: Partial<Record<SceneId, number>> = { bosque: 595, mina: 570, plantacao: 695, forja: 635, cacada: 565, lago: 600, serraria: 613, cozinha: 640, alquimia: 640, 'p-cadeado': 718, 'p-porta': 580 };

function toolShape(tool: HeroTool) {
  const handle = (h = 90) => <rect x={-4} y={-h + 20} width={8} height={h} fill="#6b4524" />;
  switch (tool) {
    case 'stick':
      return <g><path d="M-4 18 L-5 -30 L-3 -70 L4 -72 L5 -34 L4 18 Z" fill="#7a5230" /><path d="M4 -40 L13 -50 L15 -46 L5 -33 Z" fill="#6b4524" /><path d="M-1 10 L-1 -60" stroke="#5b3a1e" strokeWidth={1.5} /></g>;
    case 'pickaxe':
      return <g>{handle()}<path d="M-40 -64 Q0 -92 40 -64 L36 -58 Q0 -80 -36 -58 Z" fill="#9aa0a6" /></g>;
    case 'axe':
      return <g>{handle()}<path d="M4 -70 Q38 -78 34 -40 Q20 -48 4 -46 Z" fill="#9aa0a6" /></g>;
    case 'hoe':
      return <g>{handle(100)}<path d="M-4 -80 h-26 v12 h26 Z" fill="#9aa0a6" /></g>;
    case 'hammer':
      return <g>{handle(70)}<rect x={-18} y={-66} width={36} height={22} rx={3} fill="#6f737a" /></g>;
    case 'saw':
      return <g><rect x={-8} y={-6} width={16} height={22} rx={4} fill="#6b4524" /><path d="M6 -2 L96 -14 L96 4 L6 10 Z" fill="#b9bec4" />
        <path d="M10 10 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6 l6 6 l6 -6" stroke="#8d9298" strokeWidth={2} fill="none" transform="rotate(-6 50 6)" /></g>;
    case 'spoon':
      return <g><rect x={-3} y={-10} width={6} height={86} fill="#7a5230" /><ellipse cx={0} cy={80} rx={9} ry={13} fill="#7a5230" /></g>;
    case 'pick':
      return <g><rect x={-2} y={-40} width={4} height={42} fill="#c9ced4" /><path d="M-2 -40 h10 v4 h-6 v4 h-4 Z" fill="#c9ced4" /></g>;
    case 'rod':
      return <g><line x1={0} y1={10} x2={120} y2={-150} stroke="#6b4524" strokeWidth={5} /></g>;
    case 'staff':
      return <g><rect x={-4} y={-130} width={8} height={170} rx={3} fill="#6b4524" /><path d="M-10 -128 Q0 -150 10 -128" stroke="#6b4524" strokeWidth={5} fill="none" /><circle className="orb" cx={0} cy={-142} r={12} fill="#8fd3ff" /></g>;
    case 'holystaff':
      return <g><rect x={-4} y={-130} width={8} height={170} rx={3} fill="#e9dcb8" /><rect x={-5} y={-20} width={10} height={6} fill="#d9a441" /><circle cx={0} cy={-146} r={17} fill="none" stroke="#d9a441" strokeWidth={4} /><path d="M0 -168 v44 M-22 -146 h44" stroke="#d9a441" strokeWidth={4} /><circle className="orb holy" cx={0} cy={-146} r={9} fill="#fff1a8" /></g>;
    case 'bow':
      return <g><path d="M-2 -80 Q46 0 -2 80" stroke="#7a5230" strokeWidth={7} fill="none" strokeLinecap="round" /><path className="string" d="M-2 -80 L-2 80" stroke="#e8e0cc" strokeWidth={2} /></g>;
    case 'mace':
      return <g><rect x={-4} y={-60} width={8} height={80} fill="#6b4524" /><circle cx={0} cy={-70} r={16} fill="#c9ced4" />{[0, 60, 120, 180, 240, 300].map((a) => <path key={a} d="M0 -86 l-4 -8 h8 Z" fill="#c9ced4" transform={`rotate(${a} 0 -70)`} />)}</g>;
    case 'sword':
      return <g><rect x={-3} y={-92} width={7} height={80} fill="#c9ced4" /><rect x={-14} y={-14} width={29} height={6} fill="#d9a441" /><rect x={-3} y={-8} width={7} height={18} fill="#5b3a1e" /></g>;
    default:
      return null;
  }
}

// ---------- Peças comuns ----------

function Clouds() {
  return (
    <g className="layer l0">
      {[{ x: 100, y: 90, s: 1 }, { x: 700, y: 60, s: 1.3 }, { x: 1150, y: 120, s: 0.9 }].map((c, i) => (
        <g key={i} className="cloud" style={{ animationDelay: `${-i * 25}s` }}>
          <g transform={`translate(${c.x} ${c.y}) scale(${c.s})`} fill="#fff" opacity=".85">
            <ellipse cx="0" cy="0" rx="70" ry="24" /><ellipse cx="40" cy="-14" rx="45" ry="26" /><ellipse cx="-36" cy="-8" rx="36" ry="20" />
          </g>
        </g>
      ))}
    </g>
  );
}

function Hills({ far = '#8fae8a', near = '#6f9466' }: { far?: string; near?: string }) {
  return (
    <g className="layer l1">
      <path d="M0 380 Q200 290 420 350 T860 330 T1300 320 T1600 340 V520 H0 Z" fill={far} opacity=".8" />
      <path d="M0 410 Q260 340 520 390 T1100 370 T1600 390 V520 H0 Z" fill={near} />
    </g>
  );
}

function Pine({ x, y = 520, s = 1, c = '#2f5a2c' }: { x: number; y?: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-8} y={-30} width={16} height={40} fill="#4b3320" />
      <g className="sway" style={{ transformOrigin: '0px 0px' }}>
        <polygon points="-60,-20 0,-130 60,-20" fill={c} />
        <polygon points="-48,-80 0,-180 48,-80" fill={c} opacity=".9" />
        <polygon points="-34,-135 0,-220 34,-135" fill={c} opacity=".85" />
      </g>
    </g>
  );
}

function Bush({ x, y, r = 60, c = '#2f5222' }: { x: number; y: number; r?: number; c?: string }) {
  return <ellipse cx={x} cy={y} rx={r * 2.2} ry={r} fill={c} />;
}

function Grass({ y = 520, c = '#7a9a4a', c2 = '#6b8a3e' }: { y?: number; c?: string; c2?: string }) {
  return (
    <g>
      <rect x="0" y={y} width="1600" height={720 - y} fill={c} />
      {Array.from({ length: 40 }, (_, k) => (
        <path key={k} d={`M${(k * 41) % 1600} ${y + 30 + ((k * 37) % 160)} l6 -16 l6 16`} stroke={c2} strokeWidth="3" fill="none" />
      ))}
    </g>
  );
}

/** Partículas que saem do ponto da ação: lascas, faíscas, gotas, serragem, bolhas. */
function Burst({ x, y, color, kind = 'chip', n = 6 }: { x: number; y: number; color: string; kind?: 'chip' | 'spark' | 'bubble' | 'dust' | 'leaf'; n?: number }) {
  return (
    <g className={`burst ${kind}`}>
      {Array.from({ length: n }, (_, k) => (
        <circle key={k} cx={x} cy={y} r={kind === 'bubble' ? 6 : kind === 'spark' ? 3 : 4} fill={color}
          style={{ ['--dx' as string]: `${((k * 37) % 70) - 35 + (kind === 'leaf' ? 20 : 0)}px`, ['--dy' as string]: kind === 'bubble' || kind === 'spark' ? `${-40 - ((k * 23) % 60)}px` : `${-20 - ((k * 29) % 40)}px`, animationDelay: `${-(k * 0.15)}s` }} />
      ))}
    </g>
  );
}

function Sky({ id = 'sky' }: { id?: string }) {
  return (
    <>
      <rect width="1600" height="720" fill={`url(#${id})`} />
      {id === 'sky' && <circle cx="1240" cy="150" r="170" fill="url(#sun)" />}
    </>
  );
}

// ---------- Cenas ----------

function VilaBack() {
  return (
    <>
      <Sky /><Clouds />
      <g className="layer l1">
        <path d="M0 380 Q200 290 420 350 T860 330 T1300 320 T1600 340 V480 H0 Z" fill="#8fae8a" opacity=".8" />
        <path d="M0 410 Q260 340 520 390 T1100 370 T1600 390 V480 H0 Z" fill="#6f9466" />
        <g fill="#7d8790">
          <rect x="720" y="250" width="160" height="110" />
          <rect x="700" y="210" width="44" height="150" /><rect x="856" y="200" width="44" height="160" />
          <polygon points="696,212 722,170 748,212" fill="#5f6b78" /><polygon points="852,202 878,158 904,202" fill="#5f6b78" />
          <rect x="876" y="120" width="3" height="40" fill="#4a3a2a" />
        </g>
        <path className="flag" d="M879 122 h32 l-8 9 l8 9 h-32 Z" fill="#b8402f" style={{ transformOrigin: '879px 131px' }} />
      </g>
      <g className="layer l2">{HOUSES.map((h, i) => <House key={i} {...h} i={i} />)}</g>
      <g className="layer l3">
        <rect x="0" y="468" width="1600" height="260" fill="url(#cobble)" />
        {TREES.map((x) => <Tree key={x} x={x} />)}
        {STALLS.map((s) => <Stall key={s.x} {...s} />)}
        <path d="M0 330 Q400 400 800 340 T1600 330" stroke="#5b3a1e" strokeWidth="2" fill="none" />
        {Array.from({ length: 16 }, (_, k) => {
          const x = 50 + k * 100;
          const y = 345 + Math.sin(k / 2.5) * 22;
          return <polygon key={k} className="bunting" points={`${x - 14},${y} ${x + 14},${y} ${x},${y + 28}`} fill={['#b8402f', '#d9a441', '#2f6f8f', '#4e7d32'][k % 4]}
            style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${-k * 0.3}s` }} />;
        })}
        <Fountain />
      </g>
    </>
  );
}
function VilaFront() {
  return (
    <>
      <g fill="#5b3a1e">
        {Array.from({ length: 7 }, (_, k) => <rect key={k} x={1180 + k * 60} y={610} width={14} height={90} rx={3} />)}
        <rect x="1170" y="630" width="430" height="12" /><rect x="1170" y="665" width="430" height="12" />
      </g>
      <Bush x={60} y={700} r={70} /><Bush x={1560} y={705} r={60} />
      <rect x="1080" y="500" width="10" height="200" fill="#2a1e15" />
      <rect x="1068" y="480" width="34" height="34" rx="4" fill="#2a1e15" />
      <rect className="lantern" x="1074" y="486" width="22" height="22" rx="3" />
    </>
  );
}

/** Mina: paredão de rocha, entrada escura com trilhos, rocha de minério na frente do herói. */
function Mina({ working }: { working: boolean }) {
  return (
    <>
      <Sky /><Clouds /><Hills far="#9aa59a" near="#7f8c7c" />
      <g className="layer l2">
        <path d="M0 520 L0 230 Q120 170 260 210 L420 160 Q560 120 700 190 L900 150 Q1060 110 1200 180 L1400 150 Q1520 140 1600 190 V520 Z" fill="#8a7f74" />
        <path d="M0 520 L0 300 Q200 260 360 300 L600 270 Q800 250 1000 290 L1300 260 Q1480 250 1600 280 V520 Z" fill="#776c62" />
        {/* entrada da mina */}
        <path d="M1040 520 V380 Q1110 320 1180 380 V520 Z" fill="#1f1812" />
        <path d="M1030 520 V376 h14 V520 Z M1176 520 V376 h14 V520 Z M1026 372 h168 v16 h-168 Z" fill="#6b4524" />
        <rect className="lantern" x="1100" y="392" width="16" height="18" rx="3" />
      </g>
      <g className="layer l3">
        <rect x="0" y="500" width="1600" height="220" fill="#9b8d7c" />
        <path d="M1060 520 L860 720 M1160 520 L1300 720" stroke="#5b3a1e" strokeWidth="8" />
        {Array.from({ length: 6 }, (_, k) => <rect key={k} x={1000 - k * 28 + k * 50} y={540 + k * 30} width={200 + k * 30} height={8} fill="#6b4524" transform={`translate(${-k * 15} 0)`} />)}
        {/* carrinho */}
        <g transform="translate(1250 600)"><rect x="-60" y="-50" width="120" height="50" rx="6" fill="#5d4b3b" /><circle cx="-36" cy="6" r="14" fill="#2a1e15" /><circle cx="36" cy="6" r="14" fill="#2a1e15" />
          {[-34, -8, 18, 40].map((x, k) => <circle key={k} cx={x} cy={-54} r={14} fill={['#8f8a84', '#b87333', '#8f8a84', '#c9a227'][k]} />)}</g>
      </g>
      <g className="layer l4">
        {/* rocha com veios de minério */}
        <g className={working ? 'target hit' : 'target'} transform="translate(810 690)">
          <path d="M-110 0 Q-130 -90 -60 -140 Q10 -175 80 -130 Q140 -80 120 0 Z" fill="#7d746b" />
          <path d="M-60 -140 Q10 -175 80 -130 Q40 -150 -10 -150 Z" fill="#958b80" />
          {[[-40, -90], [30, -110], [60, -50], [-20, -40]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={9} fill="#c9a227" />)}
        </g>
        {working && <Burst x={762} y={560} color="#ffd36b" kind="spark" n={8} />}
      </g>
    </>
  );
}

/** Bosque: pinheiros ao fundo, uma árvore grossa na frente do herói. */
function Bosque({ working }: { working: boolean }) {
  return (
    <>
      <Sky /><Clouds /><Hills />
      <g className="layer l2">{[60, 220, 420, 980, 1160, 1380, 1540].map((x, k) => <Pine key={x} x={x} y={520} s={0.9 + (k % 3) * 0.15} c={k % 2 ? '#2f5a2c' : '#3a6a33'} />)}</g>
      <g className="layer l3">
        <Grass y={500} />
        {/* toras cortadas empilhadas */}
        <g transform="translate(1180 640)">{[[0, 0], [70, 0], [35, -50]].map(([x, y], k) => <g key={k}><rect x={x - 70} y={y - 46} width={140} height={46} rx={20} fill="#7a5230" /><circle cx={x + 66} cy={y - 23} r={23} fill="#d2a66b" /><circle cx={x + 66} cy={y - 23} r={10} fill="none" stroke="#a67b45" strokeWidth={3} /></g>)}</g>
        <Bush x={1500} y={640} r={40} c="#3f6b2c" />
      </g>
      <g className="layer l4">
        <g className={working ? 'target shake' : 'target'} transform="translate(800 700)">
          <rect x={-34} y={-260} width={68} height={260} fill="#6b4524" />
          <path d="M-34 -120 l28 10 l-28 10 Z" fill="#d2a66b" />
          <path d="M-50 0 Q-34 -20 -34 -40 M34 -40 Q34 -20 50 0" stroke="#6b4524" strokeWidth="14" fill="none" />
          <g className="sway" style={{ transformOrigin: '0px -240px' }}>
            <circle cx={0} cy={-330} r={120} fill="#3f6b2c" /><circle cx={-90} cy={-280} r={80} fill="#355d25" /><circle cx={90} cy={-285} r={86} fill="#4a7a33" /><circle cx={20} cy={-420} r={80} fill="#558a3a" />
          </g>
        </g>
        {working && <><Burst x={770} y={585} color="#d2a66b" kind="chip" n={6} /><Burst x={820} y={360} color="#6f9a3e" kind="leaf" n={5} /></>}
        <Bush x={80} y={705} r={70} />
      </g>
    </>
  );
}

/** Lago: margem, píer de madeira, boia que balança e às vezes afunda. */
function Lago({ working, rod }: { working: boolean; rod: boolean }) {
  return (
    <>
      <Sky /><Clouds /><Hills />
      <g className="layer l2">{[80, 260, 1300, 1480].map((x) => <Pine key={x} x={x} y={470} s={0.8} />)}</g>
      <g className="layer l3">
        <rect x="0" y="470" width="1600" height="250" fill="#3f7fa0" />
        <rect x="0" y="470" width="1600" height="16" fill="#5d9cbb" />
        {Array.from({ length: 10 }, (_, k) => <path key={k} className="wave" d={`M${(k * 173) % 1600} ${500 + ((k * 61) % 150)} q 20 -8 40 0`} stroke="#9fd0e6" strokeWidth="3" fill="none" style={{ animationDelay: `${-k * 0.6}s` }} />)}
        {/* margem e píer */}
        <path d="M0 720 V600 Q200 560 420 610 L520 640 V720 Z" fill="#7a9a4a" />
        <rect x="430" y="610" width="320" height="22" fill="#7a5230" />
        {[450, 560, 670, 735].map((x) => <rect key={x} x={x} y="620" width="14" height="100" fill="#5b3a1e" />)}
        {/* boia e linha: só com a vara na mão */}
        {rod && <g className={working ? 'bobber bite' : 'bobber'} transform="translate(940 560)">
          <ellipse cx="0" cy="10" rx="26" ry="6" className="ripple-static" fill="none" stroke="#cfeaf6" strokeWidth="2" />
          <circle cx="0" cy="0" r="9" fill="#d43f2f" /><rect x="-9" y="0" width="18" height="6" fill="#fff" />
        </g>}
        {rod && <path d="M800 335 Q900 420 940 552" stroke="#e9e9e9" strokeWidth="1.6" fill="none" opacity=".8" />}
        {rod && [0, 1, 2].map((k) => <ellipse key={k} className="ripple" cx={940} cy={570} rx={20} ry={5} style={{ animationDelay: `${-k}s` }} />)}
      </g>
    </>
  );
}

/** Plantação: canteiros com brotos que crescem, cerca, celeiro ao fundo. */
function Plantacao({ working }: { working: boolean }) {
  return (
    <>
      <Sky /><Clouds /><Hills />
      <g className="layer l2">
        <g transform="translate(1180 470)"><rect x="-110" y="-150" width="220" height="150" fill="#9b3b2a" /><polygon points="-130,-150 0,-240 130,-150" fill="#6e2a1e" />
          <rect x="-40" y="-90" width="80" height="90" fill="#5b2a1e" /><path d="M-40 -90 L40 0 M40 -90 L-40 0" stroke="#e8d8b8" strokeWidth="6" /></g>
        <g transform="translate(300 470)"><circle r="0" /><rect x="-12" y="-120" width="24" height="120" fill="#6b4524" /><rect x="-60" y="-100" width="120" height="12" fill="#6b4524" /><circle cx="0" cy="-140" r="22" fill="#d9a441" /></g>
      </g>
      <g className="layer l3">
        <rect x="0" y="470" width="1600" height="250" fill="#8a6a43" />
        {Array.from({ length: 5 }, (_, r) => (
          <g key={r}>
            <rect x="0" y={500 + r * 46} width="1600" height="22" fill="#6e5233" />
            {Array.from({ length: 22 }, (_, k) => {
              const x = 40 + k * 74 + (r % 2) * 30;
              if (x > 700 && x < 900 && r > 2) return null;
              return <g key={k} className="sprout" style={{ animationDelay: `${-((k + r) % 5)}s`, transformOrigin: `${x}px ${506 + r * 46}px` }}>
                <path d={`M${x} ${506 + r * 46} q -10 -16 -16 -22 M${x} ${506 + r * 46} q 10 -16 16 -22 M${x} ${506 + r * 46} v -26`} stroke={r % 2 ? '#7da34a' : '#d9a441'} strokeWidth="5" fill="none" strokeLinecap="round" />
              </g>;
            })}
          </g>
        ))}
      </g>
      <g className="layer l4">
        <g fill="#5b3a1e">{Array.from({ length: 5 }, (_, k) => <rect key={k} x={1300 + k * 70} y={610} width={12} height={90} />)}<rect x="1290" y="630" width="320" height="10" /></g>
        {working && <Burst x={790} y={690} color="#5b3f24" kind="dust" n={7} />}
      </g>
    </>
  );
}

/** Oficina coberta: parede de tábuas ao fundo, chão de madeira. Base para serraria, forja e cozinha. */
function Workshop({ wall = '#6b4a2e', floor = '#5b3f28', stone = false }: { wall?: string; floor?: string; stone?: boolean }) {
  return (
    <>
      <Sky /><Clouds /><Hills />
      <g className="layer l2">
        <rect x="0" y="200" width="1600" height="330" fill={wall} />
        {stone
          ? Array.from({ length: 60 }, (_, k) => <rect key={k} x={(k % 12) * 140 + ((Math.floor(k / 12) % 2) * 70) - 40} y={210 + Math.floor(k / 12) * 64} width={130} height={56} rx={8} fill="#7d746b" opacity={0.6 + (k % 3) * 0.12} />)
          : Array.from({ length: 22 }, (_, k) => <rect key={k} x={k * 74} y="200" width="6" height="330" fill="#000" opacity=".15" />)}
        <path d="M-20 210 L800 90 L1620 210 Z" fill="#5a2e1e" />
        <rect x="0" y="196" width="1600" height="18" fill="#3e2716" />
        {[120, 1480].map((x) => <rect key={x} x={x} y="200" width="30" height="340" fill="#3e2716" />)}
      </g>
      <g className="layer l3"><rect x="0" y="520" width="1600" height="200" fill={floor} />
        {Array.from({ length: 8 }, (_, k) => <rect key={k} x="0" y={540 + k * 24} width="1600" height="3" fill="#000" opacity=".12" />)}</g>
    </>
  );
}

function Serraria({ working }: { working: boolean }) {
  return (
    <>
      <Workshop />
      <g className="layer l3">
        {/* tábuas encostadas e prontas */}
        {[0, 1, 2, 3].map((k) => <rect key={k} x={1130 + k * 34} y={330 + k * 4} width={26} height={210} rx={3} fill={['#c99a5b', '#b98a4c', '#d2a66b', '#c3925a'][k]} transform={`rotate(${-6 + k * 2} ${1140 + k * 34} 540)`} />)}
        <g transform="translate(1340 600)">{[0, 1, 2].map((k) => <rect key={k} x={-100} y={-20 - k * 20} width={200} height={18} fill="#d2a66b" stroke="#a67b45" strokeWidth="2" />)}</g>
      </g>
      <g className="layer l4">
        {/* cavalete com tora */}
        <g transform="translate(830 700)">
          <path d="M-120 0 L-80 -120 M-40 0 L-80 -120 M60 0 L100 -120 M140 0 L100 -120" stroke="#5b3a1e" strokeWidth="14" />
          <rect x="-170" y="-160" width="340" height="56" rx="26" fill="#8a5a30" />
          <circle cx="170" cy="-132" r="28" fill="#d2a66b" /><circle cx="170" cy="-132" r="12" fill="none" stroke="#a67b45" strokeWidth="3" />
          <rect x="-12" y="-162" width="6" height="60" fill="#3e2716" opacity=".5" />
        </g>
        {working && <Burst x={820} y={560} color="#e2c08a" kind="dust" n={8} />}
      </g>
    </>
  );
}

function Forja({ working }: { working: boolean }) {
  return (
    <>
      <Workshop wall="#5d554d" floor="#4a3f36" stone />
      <g className="layer l3">
        {/* fornalha */}
        <g transform="translate(1200 540)">
          <rect x="-150" y="-260" width="300" height="260" rx="10" fill="#6f6359" />
          <path d="M-90 0 V-120 Q0 -200 90 -120 V0 Z" fill="#2a1a10" />
          <path className="fire" d="M-70 0 Q-60 -70 -30 -60 Q-20 -110 10 -80 Q30 -120 50 -70 Q70 -60 70 0 Z" fill="#f08a24" />
          <path className="fire f2" d="M-40 0 Q-30 -50 -5 -45 Q10 -80 30 -50 Q45 -40 40 0 Z" fill="#ffd36b" />
          <rect x="-40" y="-420" width="80" height="160" fill="#5d554d" />
          {[0, 1, 2].map((k) => <circle key={k} className="smoke" cx="0" cy="-430" r="16" style={{ animationDelay: `${-k * 1.4}s` }} />)}
        </g>
        <g fill="#3a3a3a">{[0, 1, 2].map((k) => <rect key={k} x={260 + k * 40} y={300} width="10" height="120" />)}</g>
      </g>
      <g className="layer l4">
        {/* bigorna com peça quente */}
        <g transform="translate(820 700)">
          <rect x="-40" y="-90" width="80" height="90" fill="#4b3320" />
          <path d="M-120 -150 H90 Q130 -150 150 -130 Q110 -120 90 -110 H40 V-90 H-50 V-110 H-90 Q-120 -120 -120 -150 Z" fill="#3c3f44" />
          <rect className={working ? 'hot glow' : 'hot'} x="-30" y="-162" width="70" height="12" rx="4" fill="#ff8a2a" />
        </g>
        {working && <Burst x={820} y={540} color="#ffd36b" kind="spark" n={10} />}
      </g>
    </>
  );
}

function Cozinha({ working }: { working: boolean }) {
  return (
    <>
      <Workshop wall="#7a5a3a" floor="#5b4330" />
      <g className="layer l3">
        {/* prateleira com potes e peixes pendurados */}
        <rect x="1060" y="300" width="380" height="14" fill="#4b3320" />
        {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={1080 + k * 72} y={250} width="40" height="50" rx="8" fill={['#c0552f', '#d9a441', '#7da34a', '#a0522d', '#2f6f8f'][k]} />)}
        {[0, 1, 2].map((k) => <g key={k} transform={`translate(${300 + k * 70} 330)`}><line x1="0" y1="-40" x2="0" y2="0" stroke="#3e2716" strokeWidth="3" /><ellipse cx="0" cy="26" rx="12" ry="28" fill="#8fa9b8" /></g>)}
      </g>
      <g className="layer l4">
        {/* fogueira com caldeirão */}
        <g transform="translate(830 700)">
          <path d="M-90 0 L-40 -30 M90 0 L40 -30 M-60 -6 L60 -6" stroke="#5b3a1e" strokeWidth="14" strokeLinecap="round" />
          <path className="fire" d="M-50 -10 Q-40 -70 -10 -60 Q0 -100 20 -60 Q50 -70 50 -10 Z" fill="#f08a24" />
          <path d="M-80 -60 L-80 -230 M80 -60 L80 -230 M-90 -230 H90" stroke="#3e2716" strokeWidth="8" />
          <path d="M-70 -170 Q-80 -60 0 -60 Q80 -60 70 -170 Z" fill="#2c2c2c" />
          <ellipse cx="0" cy="-170" rx="70" ry="14" fill="#8a5a30" />
          {[0, 1, 2, 3].map((k) => <circle key={k} className="steam" cx={-30 + k * 20} cy={-190} r={14} style={{ animationDelay: `${-k * 0.8}s` }} />)}
        </g>
        {working && <Burst x={830} y={520} color="#f4efe6" kind="bubble" n={5} />}
      </g>
    </>
  );
}

function Alquimia({ working }: { working: boolean }) {
  return (
    <>
      <Workshop wall="#4e3f5a" floor="#3e3328" stone />
      <g className="layer l3">
        <rect x="1040" y="320" width="420" height="14" fill="#3e2716" /><rect x="1040" y="420" width="420" height="14" fill="#3e2716" />
        {Array.from({ length: 8 }, (_, k) => <g key={k} transform={`translate(${1070 + (k % 4) * 100} ${k < 4 ? 320 : 420})`}>
          <rect x="-8" y="-60" width="16" height="20" fill="#d9d4c8" opacity=".7" /><circle cx="0" cy="-26" r="22" fill={['#7fd36b', '#d43f6f', '#6bb6f0', '#f0c36b'][k % 4]} opacity=".85" className="flask" style={{ animationDelay: `${-k * 0.5}s` }} /></g>)}
        {/* livro aberto */}
        <g transform="translate(330 470)"><path d="M-80 0 L0 -20 L80 0 L80 -70 L0 -90 L-80 -70 Z" fill="#e8dcc0" /><path d="M0 -90 V-20" stroke="#8a7a5a" strokeWidth="3" /></g>
      </g>
      <g className="layer l4">
        <g transform="translate(830 700)">
          <rect x="-150" y="-60" width="300" height="22" fill="#5b3a1e" /><rect x="-140" y="-38" width="20" height="38" fill="#5b3a1e" /><rect x="120" y="-38" width="20" height="38" fill="#5b3a1e" />
          <path d="M-70 -60 Q-90 -170 0 -170 Q90 -170 70 -60 Z" fill="#33363b" />
          <ellipse cx="0" cy="-162" rx="72" ry="14" className={working ? 'brew glow' : 'brew'} fill="#5fd36b" />
          {[0, 1, 2].map((k) => <circle key={k} className="steam green" cx={-24 + k * 24} cy={-176} r={12} style={{ animationDelay: `${-k * 0.9}s` }} />)}
        </g>
        {working && <Burst x={830} y={540} color="#9af08a" kind="bubble" n={6} />}
      </g>
    </>
  );
}

const MONSTER_COLORS = ['#6f6a64', '#6b4a32', '#5a3d2a', '#3f6b4a', '#6a3f6b'];

/** Caçada: clareira com um monstro na frente do herói; ele recua quando leva o golpe. */
function Cacada({ working, tier, shot }: { working: boolean; tier: number; shot: 'bolt' | 'arrow' | 'holy' | null }) {
  const c = MONSTER_COLORS[(tier - 1) % 5];
  return (
    <>
      <Sky id={tier >= 4 ? 'dusk' : 'sky'} /><Clouds /><Hills far={tier >= 4 ? '#7d6f8a' : '#8fae8a'} near={tier >= 4 ? '#5e5470' : '#6f9466'} />
      <g className="layer l2">{[40, 200, 380, 1040, 1220, 1420, 1580].map((x, k) => <Pine key={x} x={x} y={520} s={0.85 + (k % 3) * 0.15} c={tier >= 3 ? '#26472a' : '#2f5a2c'} />)}</g>
      <g className="layer l3"><Grass y={510} c={tier >= 4 ? '#5e6a3e' : '#6f8f42'} c2="#566f34" />
        {/* pedras e ossos */}
        <ellipse cx="1300" cy="640" rx="60" ry="26" fill="#7d746b" /><path d="M1150 680 h50 M1146 676 v8 M1204 676 v8" stroke="#e8e0cc" strokeWidth="6" strokeLinecap="round" />
      </g>
      <g className="layer l4">
        <g className={`monster ${working ? 'hit' : ''}`} transform="translate(880 700)">
          <ellipse cx="0" cy="0" rx="90" ry="14" fill="#000" opacity=".3" />
          <path d="M-90 -40 Q-100 -130 -20 -150 Q60 -170 110 -110 Q130 -80 100 -40 Z" fill={c} />
          <path d="M-70 -40 v40 M-30 -40 v40 M40 -40 v40 M80 -40 v40" stroke={c} strokeWidth="20" strokeLinecap="round" />
          {/* cabeça voltada para o herói (esquerda) */}
          <path d="M-60 -130 Q-150 -150 -150 -100 Q-150 -70 -80 -80 Z" fill={c} />
          <path d="M-70 -150 l-10 -34 l26 24 Z M-40 -150 l4 -34 l14 30 Z" fill={c} />
          <circle cx="-118" cy="-112" r="6" fill="#ffdf6b" />
          <path d="M-150 -96 l10 8 l6 -8 l6 8 l6 -8" stroke="#fff" strokeWidth="3" fill="none" />
        </g>
        {working && shot === 'bolt' && <g className="shot bolt"><circle cx={560} cy={500} r={30} fill="#8fd3ff" opacity={0.35} /><circle cx={560} cy={500} r={20} fill="#8fd3ff" /><circle cx={560} cy={500} r={10} fill="#fff" /></g>}
        {working && shot === 'arrow' && <g className="shot arrow"><path d="M520 540 h70 M590 540 l-12 -6 M590 540 l-12 6 M520 540 l-8 -6 M520 540 l-8 6" stroke="#5b3a1e" strokeWidth={4} fill="none" strokeLinecap="round" /></g>}
        {working && shot === 'holy' && <g className="shot bolt holy"><circle cx={560} cy={500} r={34} fill="#ffe27a" opacity={0.3} />{[0, 45, 90, 135].map((a) => <path key={a} d="M560 474 v52" stroke="#ffe27a" strokeWidth={4} strokeLinecap="round" transform={`rotate(${a} 560 500)`} />)}<circle cx={560} cy={500} r={18} fill="#ffd54a" /><circle cx={560} cy={500} r={9} fill="#fffbe6" /></g>}
        {working && shot === 'holy' && <Burst x={760} y={570} color="#ffe27a" kind="bubble" n={6} />}
        {working && <Burst x={760} y={570} color={shot === 'bolt' ? '#8fd3ff' : shot === 'holy' ? '#ffd54a' : '#fff2c0'} kind="spark" n={6} />}
        <Bush x={60} y={705} r={70} c="#26472a" />
      </g>
    </>
  );
}

/** Fazenda: galinheiro com galinhas bicando, cerca e comedouro. */
function Fazenda({ hens }: { hens: number }) {
  return (
    <>
      <Sky /><Clouds /><Hills />
      <g className="layer l2">
        <g transform="translate(1100 500)"><rect x="-150" y="-140" width="300" height="140" fill="#b07a45" /><polygon points="-175,-140 0,-230 175,-140" fill="#8a4528" />
          <rect x="-30" y="-80" width="60" height="80" fill="#5b3a1e" /><path d="M-30 0 L-70 40" stroke="#7a5230" strokeWidth="10" />
          {Array.from({ length: 9 }, (_, k) => <rect key={k} x={-150 + k * 34} y="-140" width="4" height="140" fill="#000" opacity=".15" />)}</g>
        <Pine x={300} y={500} s={0.9} /><Pine x={1500} y={500} s={0.8} />
      </g>
      <g className="layer l3"><Grass y={500} />
        <g fill="#8a6a43">{Array.from({ length: 22 }, (_, k) => <rect key={k} x={k * 75} y={560} width="10" height="60" />)}<rect x="0" y="575" width="1600" height="8" /></g>
        <rect x="560" y="640" width="160" height="26" rx="6" fill="#7a5230" />{Array.from({ length: 8 }, (_, k) => <circle key={k} cx={575 + k * 18} cy={640} r={5} fill="#e8c34a" />)}
      </g>
      <g className="layer l4">
        {Array.from({ length: Math.max(1, Math.min(6, hens)) }, (_, k) => (
          <g key={k} className="hen" transform={`translate(${380 + k * 170 + (k % 2) * 40} ${660 + (k % 3) * 18})`} style={{ animationDelay: `${-k * 0.7}s` }}>
            <ellipse cx="0" cy="-30" rx="34" ry="26" fill="#f4efe6" /><path d="M-30 -40 Q-50 -70 -34 -60 Z" fill="#f4efe6" />
            <g className="hen-head" style={{ animationDelay: `${-k * 0.5}s` }}><circle cx="30" cy="-56" r="14" fill="#f4efe6" /><path d="M42 -58 l12 4 l-12 4 Z" fill="#e8a23a" /><path d="M26 -72 q4 -10 8 0 q4 -10 8 0" fill="#d43f2f" /><circle cx="33" cy="-58" r="2.2" fill="#222" /></g>
            <path d="M-6 -6 v10 M8 -6 v10" stroke="#e8a23a" strokeWidth="4" />
          </g>
        ))}
      </g>
    </>
  );
}

/** Perícias: um campo de treino com o obstáculo da perícia na frente do herói. */
function Pericia({ which, working }: { which: SceneId; working: boolean }) {
  const prop = (() => {
    switch (which) {
      case 'p-porta': return (
        <g className={working ? 'target shake' : 'target'} transform="translate(830 700)">
          <rect x="-90" y="-300" width="180" height="300" fill="#7a7068" /><rect x="-70" y="-270" width="140" height="270" fill="#6b4524" />
          {[0, 1, 2, 3].map((k) => <rect key={k} x={-70 + k * 35} y="-270" width="4" height="270" fill="#000" opacity=".2" />)}
          <rect x="-70" y="-200" width="140" height="14" fill="#3a3a3a" /><rect x="-70" y="-90" width="140" height="14" fill="#3a3a3a" /><circle cx="-46" cy="-140" r="7" fill="#c9a227" />
        </g>);
      case 'p-cadeado': return (
        <g transform="translate(830 700)">
          <rect x="-130" y="-120" width="260" height="120" rx="10" fill="#7a5230" /><path d="M-130 -120 Q0 -200 130 -120 Z" fill="#8a5a30" />
          <rect x="-130" y="-70" width="260" height="12" fill="#c9a227" />
          <g className={working ? 'lock jiggle' : 'lock'} style={{ transformOrigin: '0px -60px' }}><path d="M-18 -90 v-16 a18 18 0 0 1 36 0 v16" stroke="#9aa0a6" strokeWidth="7" fill="none" /><rect x="-26" y="-92" width="52" height="44" rx="6" fill="#c9a227" /><circle cx="0" cy="-72" r="6" fill="#3e2716" /></g>
        </g>);
      case 'p-placa': return (
        <g transform="translate(840 700)">
          <path d="M-120 0 V-260 Q0 -330 120 -260 V0 Z" fill="#8d877b" />
          {Array.from({ length: 6 }, (_, r) => <g key={r} className="rune" style={{ animationDelay: `${-r * 0.4}s` }}>{Array.from({ length: 5 }, (_, k) => <path key={k} d={`M${-80 + k * 34} ${-230 + r * 36} l8 -14 l8 14 m-8 -14 v20`} stroke={working ? '#ffdf6b' : '#55504a'} strokeWidth="4" fill="none" />)}</g>)}
        </g>);
      case 'p-trave': return (
        <g transform="translate(800 700)">
          <rect x="-300" y="-150" width="600" height="18" rx="6" fill="#8a5a30" /><rect x="-280" y="-132" width="16" height="132" fill="#5b3a1e" /><rect x="264" y="-132" width="16" height="132" fill="#5b3a1e" />
          {[0, 1, 2].map((k) => <circle key={k} className="juggle" cx={-20 + k * 20} cy={-320} r={12} fill={['#d43f2f', '#2f6f8f', '#d9a441'][k]} style={{ animationDelay: `${-k * 0.33}s` }} />)}
        </g>);
      case 'p-acampamento': return (
        <g transform="translate(860 700)">
          <polygon points="-170,0 -60,-180 50,0" fill="#a0784a" /><polygon points="-60,-180 50,0 -10,0" fill="#000" opacity=".15" />
          <path d="M120 0 L160 -30 M200 0 L160 -30" stroke="#5b3a1e" strokeWidth="12" strokeLinecap="round" />
          <path className="fire" d="M130 -10 Q140 -70 160 -60 Q170 -100 185 -60 Q200 -70 195 -10 Z" fill="#f08a24" />
          {[0, 1, 2].map((k) => <circle key={k} className="smoke" cx="160" cy="-90" r="12" style={{ animationDelay: `${-k * 1.3}s` }} />)}
        </g>);
      default: return null;
    }
  })();
  if (which === 'p-rio') {
    return (
      <>
        <Sky /><Clouds /><Hills />
        <g className="layer l2">{[80, 300, 1250, 1450].map((x) => <Pine key={x} x={x} y={470} s={0.8} />)}</g>
        <g className="layer l3">
          <path d="M0 470 H1600 V720 H0 Z" fill="#7a9a4a" />
          <path d="M0 520 Q400 480 800 530 T1600 520 V680 Q1200 720 800 670 T0 690 Z" fill="#3f7fa0" />
          {Array.from({ length: 12 }, (_, k) => <path key={k} className="wave flow" d={`M${(k * 151) % 1600} ${560 + ((k * 47) % 90)} q 24 -8 48 0`} stroke="#9fd0e6" strokeWidth="3" fill="none" style={{ animationDelay: `${-k * 0.4}s` }} />)}
        </g>
      </>
    );
  }
  return (
    <>
      <Sky /><Clouds /><Hills />
      <g className="layer l2">
        {/* paliçada do campo de treino */}
        {Array.from({ length: 30 }, (_, k) => <path key={k} d={`M${k * 56} 500 V${400 + (k % 3) * 12} l14 -24 l14 24 V500 Z`} fill="#7a5230" />)}
        <rect x="0" y="430" width="1600" height="10" fill="#5b3a1e" />
        {/* boneco de treino */}
        <g transform="translate(260 520)"><rect x="-6" y="-120" width="12" height="120" fill="#5b3a1e" /><rect x="-50" y="-100" width="100" height="10" fill="#5b3a1e" /><circle cx="0" cy="-130" r="22" fill="#d2b48c" /><rect x="-26" y="-108" width="52" height="60" rx="8" fill="#d2b48c" /></g>
      </g>
      <g className="layer l3"><rect x="0" y="500" width="1600" height="220" fill="#a8916a" /></g>
      <g className="layer l4">{prop}</g>
    </>
  );
}

// ---------- Cena montada ----------

export interface SceneProps {
  scene: SceneId;
  tool: HeroTool;
  anim: HeroAnim;
  working: boolean;
  /** Tier da zona de caçada (muda o monstro e o céu). */
  tier?: number;
  /** Quantas galinhas desenhar na fazenda. */
  hens?: number;
  /** Roupa e classe do herói (na caçada, a da especialização em uso). */
  outfit?: Outfit;
  /** Personagem escolhido: pele, cabelo e barba do herói na cena. */
  hero?: HeroDef;
  /** Peças vestidas (o resto fica à mostra: pele e saia de palha). */
  gear?: WornGear;
}

export function GameScene({ scene, tool, anim, working, tier = 1, hens = 0, outfit = 'guerreiro', hero, gear }: SceneProps) {
  const ranged = scene === 'cacada' && (outfit === 'mago' || outfit === 'arqueiro' || outfit === 'clerigo');
  const ref = useRef<HTMLDivElement>(null);

  // parallax leve: mouse no PC; no celular, só o toque.
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty('--px', ((e.clientX / innerWidth) - 0.5).toFixed(3));
        el.style.setProperty('--py', ((e.clientY / innerHeight) - 0.5).toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove);
    return () => { window.removeEventListener('pointermove', onMove); cancelAnimationFrame(raf); };
  }, []);

  const swimming = scene === 'p-rio';
  const body = (() => {
    switch (scene) {
      case 'mina': return <Mina working={working} />;
      case 'bosque': return <Bosque working={working} />;
      case 'lago': return <Lago working={working} rod={tool === 'rod'} />;
      case 'plantacao': return <Plantacao working={working} />;
      case 'serraria': return <Serraria working={working} />;
      case 'forja': return <Forja working={working} />;
      case 'cozinha': return <Cozinha working={working} />;
      case 'alquimia': return <Alquimia working={working} />;
      case 'cacada': return <Cacada working={working} tier={tier} shot={outfit === 'mago' ? 'bolt' : outfit === 'arqueiro' ? 'arrow' : outfit === 'clerigo' ? 'holy' : null} />;
      case 'fazenda': return <Fazenda hens={hens} />;
      case 'vila': return <VilaBack />;
      default: return <Pericia which={scene} working={working} />;
    }
  })();

  return (
    <div className={`scene sc-${scene}`} ref={ref} aria-hidden>
      <svg viewBox="0 0 1600 720" preserveAspectRatio="xMidYMax slice" key={scene}>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7fb6d6" /><stop offset=".65" stopColor="#f2dcae" /><stop offset="1" stopColor="#f6c98a" />
          </linearGradient>
          <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b3a63" /><stop offset=".6" stopColor="#b0647a" /><stop offset="1" stopColor="#f0a06a" />
          </linearGradient>
          <radialGradient id="sun"><stop offset="0" stopColor="#fff6d8" /><stop offset="1" stopColor="#fff6d8" stopOpacity="0" /></radialGradient>
          <pattern id="cobble" width="44" height="22" patternUnits="userSpaceOnUse">
            <rect width="44" height="22" fill="#a08e72" />
            <rect x="1" y="1" width="20" height="9" rx="3" fill="#b5a385" /><rect x="23" y="1" width="20" height="9" rx="3" fill="#ab9878" />
            <rect x="-10" y="12" width="20" height="9" rx="3" fill="#ab9878" /><rect x="12" y="12" width="20" height="9" rx="3" fill="#b9a789" /><rect x="34" y="12" width="20" height="9" rx="3" fill="#b5a385" />
          </pattern>
          <linearGradient id="vignette" x1="0" y1="0" x2="0" y2="1">
            <stop offset=".55" stopColor="#120d08" stopOpacity="0" /><stop offset="1" stopColor="#120d08" stopOpacity=".85" />
          </linearGradient>
          <clipPath id="water-cut"><rect x="0" y="0" width="1600" height="622" /></clipPath>
        </defs>

        {body}

        <g className="layer l4">
          {scene !== 'fazenda' && (swimming
            ? <g clipPath="url(#water-cut)" className="swim"><Hero tool={null} working={working} anim="push" x={760} hero={hero} gear={gear} /></g>
            : <Hero tool={tool} scene={scene} working={working} anim={anim} hero={hero} gear={gear} x={ranged ? 430 : HERO_X[scene] ?? 640} />)}
          {scene === 'vila' && <VilaFront />}
          {MOTES.map((m, i) => (
            <circle key={i} className="mote" cx={m.x} cy={m.y} r={2.5} style={{ animationDuration: `${m.d}s`, animationDelay: `${m.delay}s` }} />
          ))}
        </g>
        <rect width="1600" height="720" fill="url(#vignette)" />
      </svg>
    </div>
  );
}

/** Mantido para quem ainda importa o nome antigo. */
export function VillageScene({ tool, working }: { tool: HeroTool; working: boolean }) {
  return <GameScene scene="vila" tool={tool} anim="swing" working={working} />;
}
