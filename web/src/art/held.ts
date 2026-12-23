import { ITEMS, toolTier, type GameState, type GatherSkillId, type SpecId } from '@codex/core';
import type { HeroAnim, HeroTool, SceneId } from './Scene.tsx';

/** Cena de coleta → habilidade cuja ferramenta o herói segura. */
const GATHER_OF: Partial<Record<SceneId, GatherSkillId>> = { mina: 'mineracao', bosque: 'corte', lago: 'pesca', plantacao: 'agricultura' };
/** Desenho de cada arma de classe. */
export const WEAPON_TOOL: Record<SpecId, NonNullable<HeroTool>> = { guerreiro: 'sword', mago: 'staff', arqueiro: 'bow', clerigo: 'holystaff' };

/**
 * Na coleta, a ferramenta só aparece se estiver equipada; sem ela, o herói segura um pedaço de pau.
 * Na vila, o herói segura a arma equipada ou fica de mãos vazias. As outras cenas não mudam.
 */
export function heldTool<T extends { scene: SceneId; tool: HeroTool; anim: HeroAnim }>(state: GameState, c: T): T {
  const skill = GATHER_OF[c.scene];
  if (skill) return toolTier(state, skill) > 0 ? c : { ...c, tool: 'stick' };
  if (c.scene === 'vila') {
    const spec = state.gear?.arma ? ITEMS[state.gear.arma]?.classSet : undefined;
    const tool = spec ? WEAPON_TOOL[spec] : null;
    return { ...c, tool, anim: tool === 'sword' ? 'swing' : 'hold' };
  }
  return c;
}
