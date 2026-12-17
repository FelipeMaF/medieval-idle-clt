import { isGameState, isHero, newGame, type GameState, type Hero } from '@codex/core';
import { defaultLook } from './art/looks.ts';

/**
 * Vários personagens por conta. Cada personagem é um GameState com `hero`.
 * O save (no aparelho e na nuvem) passou a ser { roster: 1, chars: [...] }.
 * Saves antigos (um GameState solto) viram uma lista com um personagem só.
 */
export interface RosterSave { roster: 1; chars: GameState[] }

export function isRosterSave(x: unknown): x is RosterSave {
  const r = x as RosterSave;
  return !!r && r.roster === 1 && Array.isArray(r.chars);
}

/** Personagem de um save antigo: ganha um herói padrão e o convite para escolher a aparência. */
export function legacyHero(s: GameState): Hero {
  return { id: `h${s.createdAt.toString(36)}`, name: 'Aventureiro', race: 'humano', sex: 'masculino', look: defaultLook('humano', 'masculino'), createdAt: s.createdAt, unset: true };
}

function withHero(s: GameState): GameState {
  if (!isHero(s.hero)) s.hero = legacyHero(s);
  return s;
}

/** Lê um save (novo ou antigo). null se não for save nenhum. */
export function readChars(x: unknown): GameState[] | null {
  if (isRosterSave(x)) return x.chars.filter(isGameState).map(withHero);
  if (isGameState(x)) return [withHero(x)];
  return null;
}

/**
 * Save que veio da nuvem. Se for do formato antigo (gravado por uma aba velha ainda aberta),
 * ele substitui só o personagem de mesmo início (createdAt) e os outros personagens ficam.
 */
export function mergeRemote(remote: unknown, local: GameState[]): GameState[] | null {
  if (isRosterSave(remote)) return readChars(remote);
  if (!isGameState(remote)) return null;
  const i = local.findIndex((c) => c.createdAt === remote.createdAt);
  if (i < 0) return local.length ? [...local, withHero(remote)] : [withHero(remote)];
  const next = [...local];
  remote.hero = isHero(remote.hero) ? remote.hero : local[i].hero;
  next[i] = withHero(remote);
  return next;
}

export const heroId = (s: GameState) => s.hero?.id ?? '';

export function newHeroId(): string {
  return 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

/** Jogo novo para um personagem recém-criado. */
export function newCharacter(hero: Hero, now: number): GameState {
  const s = newGame(now);
  s.hero = hero;
  return s;
}

export const toSave = (chars: GameState[]): RosterSave => ({ roster: 1, chars });
