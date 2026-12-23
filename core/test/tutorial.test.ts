import { describe, expect, it } from 'vitest';
import { MAIN_QUESTS, RECIPES, advance, applyCommand, currentMainQuest, newGame, normalize, questProgress, type GameState } from '../src/index.ts';

const T0 = 1_700_000_000_000;

describe('tutorial: forjar antes de equipar', () => {
  it('forjar a picareta vem antes de equipar e conta quem já tem a peça', () => {
    const iForge = MAIN_QUESTS.findIndex((q) => q.id === 'm04b');
    expect(MAIN_QUESTS[iForge + 1].id).toBe('m05');
    const s = newGame(T0, 1);
    s.quests.main = iForge;
    const q = currentMainQuest(s)!;
    expect(questProgress(s, q)).toBe(0);
    s.inventory.ferramenta_mineracao_t1 = 1;
    expect(questProgress(s, q)).toBe(1);
    delete s.inventory.ferramenta_mineracao_t1;
    s.gear.ferramenta_mineracao = 'ferramenta_mineracao_t1';
    expect(questProgress(s, q)).toBe(1);
  });

  it('forja com quantidade 1 para depois de uma peça', () => {
    const s = newGame(T0, 1);
    const rec = RECIPES.find((r) => r.output === 'ferramenta_mineracao_t1')!;
    for (const [id, n] of Object.entries(rec.inputs)) s.inventory[id] = n * 5;
    applyCommand(s, { type: 'craft', recipeId: rec.id, qty: 1 });
    advance(s, T0 + 3_600_000);
    expect(s.inventory.ferramenta_mineracao_t1).toBe(1);
    expect(s.activity).toBeNull();
  });

  it('save antigo mantém a missão em que estava', () => {
    const at = (oldIndex: number) => {
      const s = newGame(T0, 1) as GameState;
      s.quests = { ...s.quests, main: oldIndex, v: undefined };
      return currentMainQuest(normalize(s))!.id;
    };
    expect(at(0)).toBe('m01');
    expect(at(2)).toBe('m03'); // equipar machado
    expect(at(3)).toBe('m04');
    expect(at(4)).toBe('m05'); // equipar picareta
    expect(at(5)).toBe('m05b'); // ia pescar sem vara: passa pela enxada e pelo linho
    expect(at(7)).toBe('m08');
    expect(at(19)).toBe('m20');
    // save novo não é remapeado
    const s = newGame(T0, 1);
    s.quests.main = 4;
    expect(currentMainQuest(normalize(s))!.id).toBe(MAIN_QUESTS[4].id);
  });
});
