/**
 * Personagem: nome, raça, sexo e aparência. Cada personagem tem o próprio save (GameState.hero).
 * Por enquanto a raça é só visual; bônus de raça ficam para decidir.
 * A aparência guarda ids de estilo e cores em hex, para não quebrar se a ordem das opções mudar.
 */

export type RaceId = 'humano' | 'elfo' | 'anao' | 'orc' | 'pequenino' | 'draconiano' | 'infernal' | 'felino';
export type Sex = 'masculino' | 'feminino';

export interface HeroLook {
  skin: string;
  hair: string;
  hairColor: string;
  eyes: string;
  eyeColor: string;
  brows: string;
  nose: string;
  mouth: string;
  beard: string;
  marks: string;
  markColor: string;
  scar: string;
  /** Traço da raça: orelhas do elfo, presas do orc, chifres do infernal... */
  feature: string;
}

export interface Hero {
  id: string;
  name: string;
  race: RaceId;
  sex: Sex;
  look: HeroLook;
  createdAt: number;
  /** Save de antes da tela de personagens: ainda não escolheu a aparência. */
  unset?: boolean;
}

export interface RaceDef {
  id: RaceId;
  name: string;
  /** Nome no modo docs (template da instância). */
  docsName: string;
  blurb: string;
}

export const RACES: RaceDef[] = [
  { id: 'humano', name: 'Humano', docsName: 'runtime-std', blurb: 'Versáteis e teimosos. Estão em toda vila, mina e mercado do reino.' },
  { id: 'elfo', name: 'Elfo', docsName: 'runtime-lts', blurb: 'Longevos, de orelhas pontudas e olhar atento. Vivem nos bosques antigos.' },
  { id: 'anao', name: 'Anão', docsName: 'runtime-core', blurb: 'Baixos, fortes e orgulhosos da barba. Ninguém conhece a pedra e a forja como eles.' },
  { id: 'orc', name: 'Orc', docsName: 'runtime-heavy', blurb: 'Pele esverdeada, presas e força bruta. Honram quem luta bem.' },
  { id: 'pequenino', name: 'Pequenino', docsName: 'runtime-lite', blurb: 'Pequenos, sorridentes e sorrateiros. Amam a horta e uma boa refeição.' },
  { id: 'draconiano', name: 'Draconiano', docsName: 'runtime-ember', blurb: 'Descendentes de dragões, com escamas, chifres e sangue quente.' },
  { id: 'infernal', name: 'Infernal', docsName: 'runtime-edge', blurb: 'Têm chifres e olhos acesos por um antigo pacto da família.' },
  { id: 'felino', name: 'Felino', docsName: 'runtime-nimble', blurb: 'Povo-gato das estepes: ágeis, curiosos e de ouvido apurado.' },
];
export const RACE_BY_ID = Object.fromEntries(RACES.map((r) => [r.id, r])) as Record<RaceId, RaceDef>;

export const HERO_NAME_MAX = 20;
/** Quantos personagens cabem numa conta (ou no aparelho, sem conta). */
export const MAX_HEROES = 4;

export function isHero(x: unknown): x is Hero {
  const h = x as Hero;
  return !!h && typeof h.id === 'string' && typeof h.name === 'string' && !!RACE_BY_ID[h.race]
    && (h.sex === 'masculino' || h.sex === 'feminino') && !!h.look && typeof h.look === 'object';
}

/** Nome limpo: sem espaços sobrando, até HERO_NAME_MAX letras. Vazio se não sobrar nada. */
export function cleanHeroName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, HERO_NAME_MAX);
}
