import { describe, expect, it } from 'vitest';
import { skillLevel, DUNGEONS, STAMINA_MAX, advance, applyCommand, dungeonOdds, newGame, skillCheckPct, step, totalXpForLevel, CommandError } from '../src/index.ts';

const T0 = 1_700_000_000_000;

describe('perícias', () => {
  it('treino gasta stamina e para quando acaba', () => {
    const s = newGame(T0, 1);
    expect(s.stamina).toBe(STAMINA_MAX);
    step(s, T0, { type: 'train', actionId: 'cadeados_t1' });
    advance(s, T0 + 60 * 60_000);
    expect(s.activity).toBeNull();
    expect(s.lastStop).toBe('stamina');
    expect(s.xp.cadeados).toBeGreaterThan(0);
    expect(s.stamina).toBeLessThan(STAMINA_MAX);
  });

  it('stamina volta com o tempo e o treino exige nível', () => {
    const s = newGame(T0, 1);
    s.stamina = 0;
    expect(() => applyCommand(s, { type: 'train', actionId: 'cadeados_t1' })).toThrow(CommandError);
    advance(s, T0 + 60 * 60_000);
    expect(s.stamina).toBe(STAMINA_MAX);
    expect(() => applyCommand(s, { type: 'train', actionId: 'cadeados_t2' })).toThrow(CommandError);
  });

  it('teste: 50% no mínimo, +1,5 por nível, teto 95%', () => {
    expect(skillCheckPct(9, 10)).toBe(0);
    expect(skillCheckPct(10, 10)).toBe(50);
    expect(skillCheckPct(20, 10)).toBe(65);
    expect(skillCheckPct(100, 10)).toBe(95);
  });

  it('bônus esperado: ×1 sem perícias, ×5 com as 3 garantidas', () => {
    const s = newGame(T0, 1);
    const d = DUNGEONS[0];
    expect(dungeonOdds(s, d).expectedMult).toBe(1);
    for (const p of d.pericias) s.xp[p.skill] = totalXpForLevel(100);
    const o = dungeonOdds(s, d);
    expect(o.dist[3]).toBeCloseTo(0.95 ** 3);
    expect(o.expectedMult).toBeGreaterThan(4);
  });
});

describe('perícias sobem de nível', () => {
  it('treinar sobe o nível e libera os treinos de nível 20 e 40', () => {
    const s = newGame(T0, 1);
    let now = T0;
    const H = 60 * 60_000;
    step(s, now, { type: 'train', actionId: 'arrombar_t1' });
    advance(s, now += 10 * 60_000);
    expect(skillLevel(s, 'arrombar')).toBeGreaterThanOrEqual(5);
    // continua treinando: a cada hora a Stamina volta e o treino recomeça
    while (skillLevel(s, 'arrombar') < 20) { advance(s, now += H); step(s, now, { type: 'train', actionId: 'arrombar_t1' }); }
    expect(() => applyCommand(s, { type: 'train', actionId: 'arrombar_t2' })).not.toThrow();
    expect(() => applyCommand(s, { type: 'train', actionId: 'arrombar_t3' })).toThrow(CommandError);
    while (skillLevel(s, 'arrombar') < 40) { advance(s, now += H); step(s, now, { type: 'train', actionId: 'arrombar_t2' }); }
    expect(() => applyCommand(s, { type: 'train', actionId: 'arrombar_t3' })).not.toThrow();
    console.log('horas até 40:', Math.round((now - T0) / H));
  });
});

describe('relógio atrasado em relação ao save', () => {
  it('não congela o jogo quando o save está no futuro', () => {
    const s = newGame(T0 + 10 * 60_000, 1); // gravado 10 min "à frente"
    step(s, T0, { type: 'train', actionId: 'arrombar_t1' });
    advance(s, T0 + 20_000);
    expect(s.xp.arrombar).toBeGreaterThan(0);
    expect(s.stamina).toBeLessThan(STAMINA_MAX);
  });
});
