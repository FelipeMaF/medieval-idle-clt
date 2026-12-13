import { describe, expect, it } from 'vitest';
import {
  BAG_CAPACITY, OFFLINE_CAP_MS, advance, applyCommand, bagCount, gatherDurationMs, ACTION_BY_ID,
  levelFromXp, newGame, skillLevel, step, totalLevel, totalXpForLevel, CommandError,
} from '../src/index.ts';

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;

/** Herói com as ferramentas de madeira já equipadas. */
function withTools(t: number, seed: number) {
  const s = newGame(t, seed);
  for (const k of ['mineracao', 'corte', 'pesca', 'agricultura']) s.gear[`ferramenta_${k}`] = `ferramenta_${k}_t1`;
  return s;
}

describe('xp', () => {
  it('nível 1 com 0 XP e teto 100', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(totalXpForLevel(100) * 2)).toBe(100);
    expect(levelFromXp(totalXpForLevel(37))).toBe(37);
    expect(levelFromXp(totalXpForLevel(37) - 1)).toBe(36);
  });
});

describe('coleta', () => {
  it('rende ações, item e XP pelo tempo passado', () => {
    const s = withTools(T0, 1);
    applyCommand(s, { type: 'gather', actionId: 'mineracao_ore_t1' });
    const r = advance(s, T0 + 30_000);
    expect(r.actions).toBe(10); // 3 s por ação no nível 1
    expect(s.inventory.ore_t1).toBe(10);
    expect(s.xp.mineracao).toBe(100);
    expect(r.levelUps[0]).toMatchObject({ skill: 'mineracao', from: 1 });
  });

  it('guarda o progresso parcial entre atualizações', () => {
    const s = withTools(T0, 1);
    applyCommand(s, { type: 'gather', actionId: 'mineracao_ore_t1' });
    advance(s, T0 + 2000);
    const r = advance(s, T0 + 3000);
    expect(r.actions).toBe(1);
  });

  it('bloqueia ação acima do nível', () => {
    const s = withTools(T0, 1);
    expect(() => applyCommand(s, { type: 'gather', actionId: 'mineracao_ore_t2' })).toThrow(CommandError);
  });

  it('fica mais rápida com o nível', () => {
    const a = ACTION_BY_ID.mineracao_ore_t1;
    expect(gatherDurationMs(a, 51)).toBeLessThan(gatherDurationMs(a, 1));
    expect(gatherDurationMs(a, 100)).toBe(Math.round(a.baseMs * (1 - 0.005 * 99)));
  });
});

describe('caçada', () => {
  it('dá XP para a especialização usada, prata e couro', () => {
    const s = withTools(T0, 42);
    applyCommand(s, { type: 'hunt', zoneId: 'zona_t1', spec: 'mago' });
    const r = advance(s, T0 + 10 * 60_000);
    expect(r.actions).toBeGreaterThan(20);
    expect(s.xp.mago).toBe(r.actions * 15);
    expect(s.xp.guerreiro).toBe(0);
    expect(s.silver).toBeGreaterThanOrEqual(r.actions);
    expect(s.inventory.hide_t1).toBeGreaterThan(5);
    expect(s.inventory.meat_t1).toBeGreaterThan(5);
  });

  it('é determinística para o mesmo estado', () => {
    const a = withTools(T0, 7), b = withTools(T0, 7);
    for (const s of [a, b]) {
      applyCommand(s, { type: 'hunt', zoneId: 'zona_t1', spec: 'arqueiro' });
      advance(s, T0 + HOUR);
    }
    expect(a).toEqual(b);
  });
});

describe('offline', () => {
  it('limita o ganho a 8 horas', () => {
    const s = withTools(T0, 1);
    applyCommand(s, { type: 'gather', actionId: 'pesca_fish_t1' });
    const r = advance(s, T0 + 20 * HOUR);
    expect(r.capped).toBe(true);
    expect(r.effectiveMs).toBe(OFFLINE_CAP_MS);
    expect(s.lastUpdate).toBe(T0 + 20 * HOUR);
  });

  it('mochila sem limite por enquanto', () => {
    const s = withTools(T0, 1);
    s.inventory.ore_t1 = 1_000_000;
    applyCommand(s, { type: 'gather', actionId: 'corte_wood_t1' });
    const r = advance(s, T0 + HOUR);
    expect(BAG_CAPACITY).toBe(Infinity);
    expect(r.bagFull).toBe(false);
    expect(bagCount(s)).toBeGreaterThan(1_000_000);
  });

  it('se o relógio recuar, não dá progresso e volta a contar a partir de agora', () => {
    const s = withTools(T0, 1);
    applyCommand(s, { type: 'gather', actionId: 'pesca_fish_t1' });
    const r = advance(s, T0 - HOUR);
    expect(r.actions).toBe(0);
    expect(s.lastUpdate).toBe(T0 - HOUR);
    expect(advance(s, T0 - HOUR + 60_000).actions).toBeGreaterThan(0);
  });
});

describe('mercado e comandos', () => {
  it('vende para o NPC e fecha o tempo antes do comando', () => {
    const s = withTools(T0, 1);
    applyCommand(s, { type: 'gather', actionId: 'mineracao_ore_t1' });
    step(s, T0 + 30_000, { type: 'sell', itemId: 'ore_t1', qty: 10 });
    expect(s.inventory.ore_t1).toBeUndefined();
    expect(s.silver).toBe(20);
    expect(() => applyCommand(s, { type: 'sell', itemId: 'ore_t1', qty: 1 })).toThrow();
  });

  it('nível total soma tudo', () => {
    const s = withTools(T0, 1);
    expect(totalLevel(s)).toBe(18);
    s.xp.pesca = totalXpForLevel(10);
    expect(skillLevel(s, 'pesca')).toBe(10);
    expect(totalLevel(s)).toBe(27);
  });
});
