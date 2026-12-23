import { describe, expect, it } from 'vitest';
import { RECIPE_BY_ID, advance, applyCommand, newGame, step, totalXpForLevel, CommandError } from '../src/index.ts';

const T0 = 1_700_000_000_000;
const MIN = 60_000;

function richGame() {
  const s = newGame(T0, 1);
  s.xp.agricultura = totalXpForLevel(10);
  s.silver = 1000;
  s.inventory = { plank_t1: 20, tijolo: 15, wood_t1: 30, palha: 40 };
  return s;
}

describe('fazenda', () => {
  it('tábua sai da Serraria e tijolo da Forja', () => {
    expect(RECIPE_BY_ID.refinar_plank_t1.skill).toBe('serraria');
    expect(RECIPE_BY_ID.tijolo.skill).toBe('forja');
  });

  it('colher milho dá palha junto', () => {
    const s = newGame(T0, 1);
    s.xp.agricultura = totalXpForLevel(3);
    s.gear.ferramenta_agricultura = 'ferramenta_agricultura_t1';
    step(s, T0, { type: 'gather', actionId: 'agricultura_grain_t1' });
    advance(s, T0 + 60_000);
    expect(s.inventory.grain_t1).toBeGreaterThan(0);
    expect(s.inventory.palha).toBe(s.inventory.grain_t1);
  });

  it('galinheiro exige nível e materiais, e consome o custo', () => {
    const s = newGame(T0, 1);
    expect(() => applyCommand(s, { type: 'build', buildingId: 'galinheiro' })).toThrow(CommandError);
    const r = richGame();
    applyCommand(r, { type: 'build', buildingId: 'galinheiro' });
    expect(r.farm.galinheiro).toBeTruthy();
    expect(r.inventory.plank_t1 ?? 0).toBe(0);
    expect(r.silver).toBe(850);
    expect(() => applyCommand(r, { type: 'build', buildingId: 'galinheiro' })).toThrow(CommandError);
  });

  it('galinhas comem milho e botam ovos, também sem atividade', () => {
    const s = richGame();
    applyCommand(s, { type: 'build', buildingId: 'galinheiro' });
    applyCommand(s, { type: 'buyAnimal', buildingId: 'galinheiro' });
    applyCommand(s, { type: 'buyAnimal', buildingId: 'galinheiro' });
    s.inventory.grain_t1 = 5;
    advance(s, T0 + 60 * MIN); // 3 ciclos × 2 galinhas = 6, mas só há 5 milhos
    expect(s.inventory.ovo).toBe(5);
    expect(s.inventory.grain_t1 ?? 0).toBe(0);
    expect(s.farm.galinheiro.hungry).toBe(true);
    advance(s, T0 + 120 * MIN); // sem ração, nada
    expect(s.inventory.ovo).toBe(5);
  });
});
