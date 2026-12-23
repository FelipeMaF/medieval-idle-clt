import type { SceneId } from '../art/Scene.tsx';

const FILES = import.meta.glob<string>('./efeitos/*.mp3', { eager: true, query: '?url&no-inline', import: 'default' });
export const clipUrl = (name: string): string | undefined => FILES[`./efeitos/${name}.mp3`];

/** Um som num ponto do movimento. */
export interface Beat {
  /** Ponto do ciclo, de 0 a 1: o mesmo número da porcentagem no @keyframes de art.css. */
  at: number;
  /** Gravações que se revezam, para o golpe não soar sempre igual. */
  clips: string[];
  gain?: number;
  /** Toca só a cada N ciclos. */
  every?: number;
}

export interface Effect {
  /** Animação de art.css que marca o ritmo. */
  anim?: string;
  /** Ciclos da animação que formam um movimento completo: 2 nas de vai e vem (alternate). */
  laps?: number;
  beats: Beat[];
  /** Som contínuo de fundo, com a duração exata do trecho que repete, em segundos. */
  loop?: { clip: string; seconds: number; gain: number };
}

const set = (name: string, n: number) => Array.from({ length: n }, (_, i) => `${name}-${i + 1}`);
const thud = (gain: number): Beat => ({ at: 0.55, clips: set('pancada', 3), gain });

const SCENES: Partial<Record<SceneId, Effect>> = {
  mina: { anim: 'strike-arm', beats: [{ at: 0.55, clips: set('pedra', 3) }] },
  bosque: { anim: 'strike-arm', beats: [{ at: 0.55, clips: set('machado', 4) }] },
  lago: { anim: 'bite', beats: [{ at: 0.65, clips: set('peixe', 3), gain: 0.8 }, { at: 0.86, clips: set('peixe', 3), gain: 0.35 }] },
  plantacao: { anim: 'strike-arm', beats: [{ at: 0.55, clips: set('terra', 3) }] },
  serraria: { anim: 'saw', laps: 2, beats: [{ at: 0.14, clips: set('serra-vai', 3), gain: 0.7 }, { at: 0.64, clips: set('serra-volta', 3), gain: 0.5 }] },
  forja: { anim: 'strike-arm', beats: [{ at: 0.55, clips: set('bigorna', 3), gain: 0.8 }] },
  cozinha: { anim: 'stir', beats: [{ at: 0.25, clips: set('colher', 2), gain: 0.4 }], loop: { clip: 'fervura', seconds: 184858 / 44100, gain: 0.7 } },
  alquimia: { anim: 'stir', beats: [{ at: 0.25, clips: set('bolha', 3), gain: 0.6 }, { at: 0.75, clips: set('bolha', 3), gain: 0.4 }] },
  'p-porta': { anim: 'shove', beats: [{ at: 0.55, clips: set('porta', 3) }] },
  'p-cadeado': { anim: 'jiggle', beats: [{ at: 0.3, clips: set('cadeado', 3), gain: 0.8 }, { at: 0.6, clips: set('cadeado', 3), gain: 0.5 }] },
  'p-rio': { anim: 'stroke', beats: [{ at: 0.78, clips: set('bracada', 3), gain: 0.8 }] },
  'p-placa': { anim: 'hold', beats: [{ at: 0.5, clips: set('pagina', 2), gain: 0.7, every: 3 }] },
  'p-trave': { anim: 'juggle', beats: [0, 1 / 3, 2 / 3].map((at) => ({ at, clips: set('pega', 2), gain: 0.35 })) },
  'p-acampamento': { beats: [], loop: { clip: 'fogueira', seconds: 515970 / 44100, gain: 0.9 } },
};

/** Na caçada o som é o da arma. Projéteis saem em 45% e acertam em 55% do ciclo. */
const HUNT: Record<string, Effect> = {
  sword: { anim: 'strike-arm', beats: [{ at: 0.46, clips: set('espada-ar', 3), gain: 0.35 }, { at: 0.55, clips: set('lamina', 2), gain: 0.5 }, thud(0.8)] },
  bow: { anim: 'bow', beats: [{ at: 0.45, clips: ['flecha'], gain: 0.8 }, thud(0.6)] },
  staff: { anim: 'cast', beats: [{ at: 0.45, clips: set('magia', 2), gain: 0.7 }, thud(0.4)] },
  holystaff: { anim: 'cast', beats: [{ at: 0.45, clips: ['luz'], gain: 0.7 }, thud(0.3)] },
};

/** Sem ferramenta, o herói bate com um pedaço de pau: pancada seca, sem o som do metal. */
const STICK: Effect = { anim: 'strike-arm', beats: [thud(0.8)] };

export function effectFor(scene: SceneId, tool: string | null): Effect | null {
  if (tool === 'stick') return STICK;
  return (scene === 'cacada' ? HUNT[tool ?? 'sword'] : SCENES[scene]) ?? null;
}

/** Todos os efeitos, para conferência. */
export const ALL_EFFECTS: Effect[] = [...Object.values(SCENES), ...Object.values(HUNT), STICK];
/** Todos os arquivos de um efeito. */
export const clipsOf = (e: Effect): string[] => [...new Set([...e.beats.flatMap((b) => b.clips), ...(e.loop ? [e.loop.clip] : [])])];

/** Próximas batidas (em ms a partir de agora) dentro da janela, dado o tempo corrido da animação. */
export function upcoming(e: Effect, elapsed: number, duration: number, windowMs: number): { in: number; beat: number; cycle: number }[] {
  const period = duration * (e.laps ?? 1);
  const out: { in: number; beat: number; cycle: number }[] = [];
  e.beats.forEach((b, beat) => {
    for (let cycle = Math.max(0, Math.ceil(elapsed / period - b.at)); ; cycle++) {
      const wait = (cycle + b.at) * period - elapsed;
      if (wait >= windowMs) break;
      if (cycle % (b.every ?? 1) === 0) out.push({ in: wait, beat, cycle });
    }
  });
  return out;
}
