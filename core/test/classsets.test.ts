import { describe, expect, it } from 'vitest';
import { ITEMS, RECIPE_BY_ID, SPECS, ZONE_BY_ID, activityDurationMs, applyCommand, classSetBonus, killDurationMs, newGame, normalize, type GameState } from '../src/index.ts';

const T0 = 1_700_000_000_000;

describe('conjuntos de classe T1', () => {
  it('cada classe tem as 4 peças na Forja', () => {
    for (const spec of SPECS) for (const slot of ['capacete', 'peitoral', 'luvas', 'botas']) {
      const id = `${slot}_${spec}_t1`;
      expect(ITEMS[id]?.classSet).toBe(spec);
      expect(RECIPE_BY_ID[`forjar_${id}`]?.output).toBe(id);
    }
    expect(ITEMS.capacete_t1).toBeUndefined();
    expect(ITEMS.capacete_t2.classSet).toBeUndefined();
  });

  it('cada peça da classe deixa os abates da classe mais rápidos (+2,5% de dano por peça)', () => {
    const s = newGame(T0, 1);
    for (const slot of ['capacete', 'peitoral', 'luvas', 'botas']) {
      s.inventory[`${slot}_mago_t1`] = 1;
      applyCommand(s, { type: 'equip', itemId: `${slot}_mago_t1` });
    }
    expect(classSetBonus(s, 'mago')).toBe(10);
    expect(classSetBonus(s, 'guerreiro')).toBe(0);
    const z = ZONE_BY_ID.zona_t1;
    const plain = killDurationMs(z, 0);
    expect(activityDurationMs(s, { kind: 'hunt', zoneId: 'zona_t1', spec: 'mago', progressMs: 0 } as never)).toBe(Math.round(plain / 1.1));
    expect(activityDurationMs(s, { kind: 'hunt', zoneId: 'zona_t1', spec: 'guerreiro', progressMs: 0 } as never)).toBe(plain);
  });

  it('arma da classe na Forja dá +10% de dano só para a classe dela', () => {
    for (const spec of SPECS) expect(RECIPE_BY_ID[`forjar_arma_${spec}_t1`]?.output).toBe(`arma_${spec}_t1`);
    const s = newGame(T0, 1);
    s.inventory.arma_arqueiro_t1 = 1;
    applyCommand(s, { type: 'equip', itemId: 'arma_arqueiro_t1' });
    expect(s.gear.arma).toBe('arma_arqueiro_t1');
    expect(classSetBonus(s, 'arqueiro')).toBe(10);
    expect(classSetBonus(s, 'mago')).toBe(0);
    s.inventory.botas_arqueiro_t1 = 1;
    applyCommand(s, { type: 'equip', itemId: 'botas_arqueiro_t1' });
    expect(classSetBonus(s, 'arqueiro')).toBe(12.5);
  });

  it('save antigo com armadura T1 genérica vira o conjunto do Guerreiro', () => {
    const s = newGame(T0, 1);
    const old = { ...s, gear: { peitoral: 'peitoral_t1' }, inventory: { botas_t1: 2 }, activity: { kind: 'craft', recipeId: 'forjar_luvas_t1', progressMs: 0 } } as unknown as GameState;
    normalize(old);
    expect(old.gear.peitoral).toBe('peitoral_guerreiro_t1');
    expect(old.inventory.botas_guerreiro_t1).toBe(2);
    expect(old.inventory.botas_t1).toBeUndefined();
    expect(old.activity && old.activity.kind === 'craft' && old.activity.recipeId).toBe('forjar_luvas_guerreiro_t1');
  });
});
