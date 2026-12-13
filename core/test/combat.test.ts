import { describe, expect, it } from 'vitest';
import {
  FOOD_BUFF_MS, HP_REGEN_FULL_MS, advance, applyCommand, damagePerKill, maxHp, newGame, normalize, totalXpForLevel, ZONE_BY_ID,
  CommandError, type GameState,
} from '../src/index.ts';

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;

describe('HP na caçada', () => {
  it('monstro de força igual tira HP e a caçada para em 0', () => {
    const s = newGame(T0, 3);
    applyCommand(s, { type: 'hunt', zoneId: 'zona_t2', spec: 'guerreiro' }); // nível 1 contra zona de nível 15
    const r = advance(s, T0 + HOUR);
    expect(r.stopped).toBe('hp');
    expect(s.activity).toBeNull();
    expect(s.lastStop).toBe('hp');
    expect(r.actions).toBeGreaterThan(0);
    expect(s.hp).toBeGreaterThan(0); // o tempo que sobrou virou descanso
  });

  it('herói muito mais forte não perde HP', () => {
    const z = ZONE_BY_ID.zona_t1;
    expect(damagePerKill(z, 21)).toBe(0);
    expect(damagePerKill(z, 0)).toBe(z.damage);
    expect(damagePerKill(z, 0, 50)).toBe(z.damage / 2);
    const s = newGame(T0, 3);
    s.xp.guerreiro = totalXpForLevel(30);
    s.hp = maxHp(s);
    applyCommand(s, { type: 'hunt', zoneId: 'zona_t1', spec: 'guerreiro' });
    const r = advance(s, T0 + 8 * HOUR);
    expect(r.stopped).toBeNull();
    expect(s.hp).toBe(maxHp(s));
  });

  it('não começa a caçar sem HP', () => {
    const s = newGame(T0, 3);
    s.hp = 0;
    expect(() => applyCommand(s, { type: 'hunt', zoneId: 'zona_t1', spec: 'mago' })).toThrow(CommandError);
  });

  it('HP volta sozinho fora da caçada, cheio em 10 min', () => {
    const s = newGame(T0, 3);
    s.hp = 0;
    advance(s, T0 + HP_REGEN_FULL_MS / 2);
    expect(s.hp).toBeCloseTo(maxHp(s) / 2);
    advance(s, T0 + HP_REGEN_FULL_MS * 2);
    expect(s.hp).toBe(maxHp(s));
  });
});

describe('consumíveis', () => {
  function hunter(): GameState {
    const s = newGame(T0, 9);
    applyCommand(s, { type: 'hunt', zoneId: 'zona_t2', spec: 'clerigo' });
    return s;
  }

  it('poção é usada sozinha abaixo da % e estica a caçada', () => {
    const a = hunter();
    const b = hunter();
    b.inventory.potion_t1 = 20;
    applyCommand(b, { type: 'slot', slot: 'potion', itemId: 'potion_t1' });
    const ra = advance(a, T0 + HOUR);
    const rb = advance(b, T0 + HOUR);
    expect(rb.used.potion_t1).toBeGreaterThan(0);
    expect(rb.actions).toBeGreaterThan(ra.actions);
  });

  it('% de auto-poção é configurável e 0 desliga', () => {
    const s = hunter();
    s.inventory.potion_t1 = 5;
    applyCommand(s, { type: 'slot', slot: 'potion', itemId: 'potion_t1' });
    applyCommand(s, { type: 'autoPotion', pct: 0 });
    const r = advance(s, T0 + HOUR);
    expect(r.used.potion_t1).toBeUndefined();
    expect(() => applyCommand(s, { type: 'autoPotion', pct: 120 })).toThrow();
  });

  it('comida é consumida, dá buff de 30 min e come a próxima quando acaba', () => {
    const s = newGame(T0, 9);
    s.xp.guerreiro = totalXpForLevel(40);
    s.hp = maxHp(s);
    s.inventory.stew_t1 = 3;
    applyCommand(s, { type: 'slot', slot: 'food', itemId: 'stew_t1' });
    applyCommand(s, { type: 'hunt', zoneId: 'zona_t1', spec: 'guerreiro' });
    const r = advance(s, T0 + FOOD_BUFF_MS + 60_000);
    expect(r.used.stew_t1).toBe(2);
    expect(s.buff?.itemId).toBe('stew_t1');
    // buff de XP: 15 × 1,10 = 16,5 → 17 por abate
    expect(r.xp.guerreiro! / r.actions).toBeGreaterThan(15);
  });

  it('slot só aceita o tipo certo', () => {
    const s = newGame(T0, 9);
    expect(() => applyCommand(s, { type: 'slot', slot: 'potion', itemId: 'stew_t1' })).toThrow();
    expect(() => applyCommand(s, { type: 'slot', slot: 'food', itemId: 'ore_t1' })).toThrow();
  });
});

describe('produção', () => {
  it('Culinária e Alquimia só liberam com Pesca e Agricultura no nível 10', () => {
    const s = newGame(T0, 1);
    s.inventory.fish_t1 = 5;
    expect(() => applyCommand(s, { type: 'craft', recipeId: 'assar_t1' })).toThrow(/Pesca no nível 10/);
    s.xp.pesca = totalXpForLevel(10);
    applyCommand(s, { type: 'craft', recipeId: 'assar_t1' });
    expect(s.activity?.kind).toBe('craft');
  });

  it('gasta ingredientes, produz e para quando acabam', () => {
    const s = newGame(T0, 1);
    s.xp.agricultura = totalXpForLevel(10);
    s.inventory.herb_t1 = 7;
    applyCommand(s, { type: 'craft', recipeId: 'pocao_t1' });
    const r = advance(s, T0 + HOUR);
    expect(s.inventory.potion_t1).toBe(3);
    expect(s.inventory.herb_t1).toBe(1);
    expect(r.stopped).toBe('ingredientes');
    expect(s.activity).toBeNull();
  });
});

describe('saves antigos', () => {
  it('ganham os campos novos', () => {
    const old = { version: 1, createdAt: T0, lastUpdate: T0, rng: 1, silver: 0, xp: { mineracao: 0 }, inventory: {},
      activity: { kind: 'gather', actionId: 'mineracao_t1', progressMs: 0 } } as unknown as GameState;
    normalize(old);
    expect(old.hp).toBe(100);
    expect(old.lvl0).toBe(true);
    expect(old.xp.culinaria).toBe(0);
    expect(old.activity).toBeNull(); // id antigo de ação
    expect(old.autoPotionPct).toBe(40);
  });
});
