import { useEffect, useRef } from 'react';

/**
 * Cena 2D animada da vila (teste de estilo). Tudo é SVG desenhado no código, em camadas:
 * céu → colinas e castelo → casas → barracas e árvores → praça e fonte → frente.
 * Parallax leve pelo mouse/inclinação e animações em CSS (nuvens, fumaça, bandeiras, água, partículas).
 * É um placeholder: a ideia é trocar cada camada por arte de verdade sem mudar a estrutura.
 */
export type HeroTool = 'sword' | 'pickaxe' | 'axe' | 'rod' | 'hoe' | null;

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

function Hero({ tool, working }: { tool: HeroTool; working: boolean }) {
  return (
    <g className={`hero ${working ? 'working' : ''}`} transform="translate(610 700) scale(1.3)">
      <ellipse cx={0} cy={0} rx={55} ry={12} fill="#000" opacity={0.3} />
      <g className="hero-body">
        {/* capa */}
        <path className="cape" d="M-30 -150 Q-62 -70 -48 -6 L36 -6 Q44 -80 26 -150 Z" fill="#7a2a22" />
        {/* pernas */}
        <rect x={-22} y={-62} width={17} height={58} rx={5} fill="#3a2c22" />
        <rect x={6} y={-62} width={17} height={58} rx={5} fill="#3a2c22" />
        <rect x={-26} y={-12} width={24} height={12} rx={4} fill="#2a1e15" />
        <rect x={4} y={-12} width={24} height={12} rx={4} fill="#2a1e15" />
        {/* tronco com armadura */}
        <rect x={-30} y={-150} width={60} height={95} rx={14} fill="#8b8f96" />
        <rect x={-30} y={-90} width={60} height={14} fill="#5b3a1e" />
        <rect x={-6} y={-90} width={12} height={14} fill="#d9a441" />
        <path d="M-30 -140 h60 v12 h-60 Z" fill="#a9adb3" />
        {/* braço de trás */}
        <rect x={-42} y={-142} width={16} height={62} rx={8} fill="#6f737a" />
        {/* cabeça */}
        <circle cx={0} cy={-172} r={24} fill="#e0b48a" />
        <path d="M-25 -176 Q-22 -204 2 -200 Q26 -200 25 -178 Q14 -190 -4 -186 Q-16 -184 -25 -176 Z" fill="#3b2516" />
        <path d="M-14 -160 Q0 -146 14 -160 L12 -152 Q0 -140 -12 -152 Z" fill="#3b2516" />
        {/* braço da frente + ferramenta */}
        <g className="arm" style={{ transformOrigin: '28px -136px' }}>
          <rect x={22} y={-142} width={16} height={60} rx={8} fill="#8b8f96" />
          <circle cx={30} cy={-80} r={9} fill="#e0b48a" />
          <g transform="translate(30 -80)">{toolShape(tool)}</g>
        </g>
      </g>
    </g>
  );
}

function toolShape(tool: HeroTool) {
  switch (tool) {
    case 'pickaxe':
      return <g><rect x={-4} y={-70} width={8} height={90} fill="#6b4524" /><path d="M-40 -64 Q0 -92 40 -64 L36 -58 Q0 -80 -36 -58 Z" fill="#9aa0a6" /></g>;
    case 'axe':
      return <g><rect x={-4} y={-70} width={8} height={90} fill="#6b4524" /><path d="M4 -70 Q38 -78 34 -40 Q20 -48 4 -46 Z" fill="#9aa0a6" /></g>;
    case 'hoe':
      return <g><rect x={-4} y={-80} width={8} height={100} fill="#6b4524" /><path d="M-4 -80 h-26 v12 h26 Z" fill="#9aa0a6" /></g>;
    case 'rod':
      return <g><line x1={0} y1={10} x2={90} y2={-120} stroke="#6b4524" strokeWidth={5} /><path className="line" d="M90 -120 Q110 -40 104 40" stroke="#ddd" strokeWidth={1.5} fill="none" /></g>;
    case 'sword':
    default:
      return <g><rect x={-3} y={-92} width={7} height={80} fill="#c9ced4" /><rect x={-14} y={-14} width={29} height={6} fill="#d9a441" /><rect x={-3} y={-8} width={7} height={18} fill="#5b3a1e" /></g>;
  }
}

export function VillageScene({ tool, working }: { tool: HeroTool; working: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  // parallax leve: mouse no PC, inclinação não é usada (pede permissão no iPhone); só o ponteiro/toque.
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

  return (
    <div className="scene" ref={ref} aria-hidden>
      <svg viewBox="0 0 1600 720" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7fb6d6" /><stop offset=".65" stopColor="#f2dcae" /><stop offset="1" stopColor="#f6c98a" />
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
        </defs>

        <rect width="1600" height="720" fill="url(#sky)" />
        <circle cx="1240" cy="150" r="170" fill="url(#sun)" />

        <g className="layer l0">
          {[{ x: 100, y: 90, s: 1 }, { x: 700, y: 60, s: 1.3 }, { x: 1150, y: 120, s: 0.9 }].map((c, i) => (
            <g key={i} className="cloud" style={{ animationDelay: `${-i * 25}s` }}>
              <g transform={`translate(${c.x} ${c.y}) scale(${c.s})`} fill="#fff" opacity=".85">
                <ellipse cx="0" cy="0" rx="70" ry="24" /><ellipse cx="40" cy="-14" rx="45" ry="26" /><ellipse cx="-36" cy="-8" rx="36" ry="20" />
              </g>
            </g>
          ))}
        </g>

        <g className="layer l1">
          <path d="M0 380 Q200 290 420 350 T860 330 T1300 320 T1600 340 V480 H0 Z" fill="#8fae8a" opacity=".8" />
          <path d="M0 410 Q260 340 520 390 T1100 370 T1600 390 V480 H0 Z" fill="#6f9466" />
          {/* castelo ao longe */}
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
          {/* varal de bandeirolas */}
          <path d="M0 330 Q400 400 800 340 T1600 330" stroke="#5b3a1e" strokeWidth="2" fill="none" />
          {Array.from({ length: 16 }, (_, k) => {
            const x = 50 + k * 100;
            const y = 345 + Math.sin(k / 2.5) * 22;
            return <polygon key={k} className="bunting" points={`${x - 14},${y} ${x + 14},${y} ${x},${y + 28}`} fill={['#b8402f', '#d9a441', '#2f6f8f', '#4e7d32'][k % 4]}
              style={{ transformOrigin: `${x}px ${y}px`, animationDelay: `${-k * 0.3}s` }} />;
          })}
          <Fountain />
        </g>

        <g className="layer l4">
          <Hero tool={tool} working={working} />
          {/* cerca e arbustos na frente */}
          <g fill="#5b3a1e">
            {Array.from({ length: 7 }, (_, k) => <rect key={k} x={1180 + k * 60} y={610} width={14} height={90} rx={3} />)}
            <rect x="1170" y="630" width="430" height="12" /><rect x="1170" y="665" width="430" height="12" />
          </g>
          <ellipse cx="60" cy="700" rx="160" ry="70" fill="#2f5222" />
          <ellipse cx="1560" cy="705" rx="140" ry="60" fill="#2f5222" />
          {/* poste com lanterna */}
          <rect x="1080" y="500" width="10" height="200" fill="#2a1e15" />
          <rect x="1068" y="480" width="34" height="34" rx="4" fill="#2a1e15" />
          <rect className="lantern" x="1074" y="486" width="22" height="22" rx="3" />
          {MOTES.map((m, i) => (
            <circle key={i} className="mote" cx={m.x} cy={m.y} r={2.5} style={{ animationDuration: `${m.d}s`, animationDelay: `${m.delay}s` }} />
          ))}
        </g>
        <rect width="1600" height="720" fill="url(#vignette)" />
      </svg>
    </div>
  );
}
