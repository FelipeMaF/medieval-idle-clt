import { describe, expect, it } from 'vitest';
import {
  ACTION_BY_ID, GATHER_ACTIONS, GATHER_SKILLS, RECIPES, RECIPE_BY_ID, TOOL_USES, advance, applyCommand, canGather, groupOf, marketListings, newGame, sellValue,
  toolUsesLeft, totalXpForLevel, CommandError, type GameState,
} from '../src/index.ts';

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;

describe('liberação pelas ferramentas', () => {
  it('no começo só madeira e pedra; pesca e agricultura pedem a ferramenta', () => {
    const s = newGame(T0, 1);
    const open = GATHER_ACTIONS.filter((a) => a.levelReq === 0 && canGather(s, a)).map((a) => a.id).sort();
    expect(open).toEqual(['corte_wood_t1', 'mineracao_ore_t1']);
    expect(() => applyCommand(s, { type: 'gather', actionId: 'pesca_fish_t1' })).toThrow(/Vara de pesca simples/);
    expect(() => applyCommand(s, { type: 'gather', actionId: 'agricultura_crop_t1' })).toThrow(/Enxada de Pedra/);
    s.gear.ferramenta_agricultura = 'ferramenta_agricultura_t1';
    applyCommand(s, { type: 'gather', actionId: 'agricultura_crop_t1' });
    expect(() => applyCommand(s, { type: 'gather', actionId: 'pesca_fish_t1' })).toThrow(CommandError);
  });

  it('nenhum tier trava: tudo que uma ferramenta pede sai com as que já existem antes dela', () => {
    const s = newGame(T0, 1);
    const made = new Set<string>();
    const canGet = (item: string, seen: string[] = []): boolean => {
      if (seen.includes(item)) return false;
      if (GATHER_ACTIONS.some((a) => groupOf(a.item) === item && canGather(s, a))) return true;
      const rec = RECIPES.find((r) => r.output === item);
      return !!rec && Object.keys(rec.inputs).every((i) => canGet(i, [...seen, item]));
    };
    for (let round = 0; round < 25; round++) {
      for (const skill of GATHER_SKILLS) for (let t = 1; t <= 5; t++) {
        const id = `ferramenta_${skill}_t${t}`;
        if (!made.has(id) && canGet(id)) { made.add(id); s.gear[`ferramenta_${skill}`] = id; }
      }
    }
    expect(made.size).toBe(20);
  });

  it('a primeira ferramenta não aparece no mercado', () => {
    for (let h = 0; h < 300; h++) for (const l of marketListings(T0 + h * HOUR)) expect(l.itemId).not.toMatch(/^ferramenta_.*_t1$/);
  });
});

describe('durabilidade', () => {
  const miner = (spares: number): GameState => {
    const s = newGame(T0, 1);
    s.gear.ferramenta_mineracao = 'ferramenta_mineracao_t1';
    if (spares) s.inventory.ferramenta_mineracao_t1 = spares;
    applyCommand(s, { type: 'gather', actionId: 'mineracao_ore_t1' });
    return s;
  };

  it('a de pedra é a que menos dura', () => {
    expect([...TOOL_USES].sort((a, b) => a - b)).toEqual(TOOL_USES);
  });

  it('cada coleta gasta 1; tirar e pôr de volta não conserta', () => {
    const s = miner(0);
    advance(s, T0 + 30_000);
    expect(s.inventory.ore_t1).toBe(10);
    expect(toolUsesLeft(s, 'ferramenta_mineracao_t1')).toBe(TOOL_USES[0] - 10);
    applyCommand(s, { type: 'unequip', slot: 'ferramenta_mineracao' });
    applyCommand(s, { type: 'equip', itemId: 'ferramenta_mineracao_t1' });
    expect(toolUsesLeft(s, 'ferramenta_mineracao_t1')).toBe(TOOL_USES[0] - 10);
  });

  it('quebra e troca sozinha pela reserva', () => {
    const s = miner(2);
    s.wear.ferramenta_mineracao_t1 = TOOL_USES[0] - 1;
    const r = advance(s, T0 + 6_000);
    expect(r.broken).toEqual({ ferramenta_mineracao_t1: 1 });
    expect(s.gear.ferramenta_mineracao).toBe('ferramenta_mineracao_t1');
    expect(s.inventory.ferramenta_mineracao_t1).toBe(1);
    expect(toolUsesLeft(s, 'ferramenta_mineracao_t1')).toBe(TOOL_USES[0] - 1);
    expect(s.broken).toBeNull();
  });

  it('sem reserva: pedra segue com o pau, mais devagar; equipar outra limpa o aviso', () => {
    const s = miner(0);
    s.wear.ferramenta_mineracao_t1 = TOOL_USES[0] - 1;
    advance(s, T0 + 3_000 + 12_000);
    expect(s.inventory.ore_t1).toBe(3); // 1 com a picareta + 2 com o pau
    expect(s.broken).toBe('ferramenta_mineracao_t1');
    expect(s.activity?.kind).toBe('gather');
    s.inventory.ferramenta_mineracao_t1 = 1;
    applyCommand(s, { type: 'equip', itemId: 'ferramenta_mineracao_t1' });
    expect(s.broken).toBeNull();
  });

  it('sem reserva em pesca: a coleta para', () => {
    const s = newGame(T0, 1);
    s.gear.ferramenta_pesca = 'ferramenta_pesca_t1';
    s.wear.ferramenta_pesca_t1 = TOOL_USES[0] - 2;
    applyCommand(s, { type: 'gather', actionId: 'pesca_fish_t1' });
    const r = advance(s, T0 + HOUR);
    expect(s.inventory.fish_t1).toBe(2);
    expect(r.actions).toBe(2);
    expect(r.stopped).toBe('ferramenta');
    expect(s.activity).toBeNull();
  });

  it('avançar de uma vez ou aos poucos dá o mesmo resultado', () => {
    const a = miner(1), b = miner(1);
    advance(a, T0 + 2 * HOUR);
    for (let t = 1; t <= 720; t++) advance(b, T0 + t * 10_000);
    expect(b.inventory).toEqual(a.inventory);
    expect(b.wear).toEqual(a.wear);
    expect(b.gear).toEqual(a.gear);
  });

  it('ferramenta gasta vende na proporção do que resta', () => {
    const s = miner(0);
    s.wear.ferramenta_mineracao_t1 = TOOL_USES[0] / 2;
    applyCommand(s, { type: 'unequip', slot: 'ferramenta_mineracao' });
    expect(sellValue(s, 'ferramenta_mineracao_t1', 1)).toBe(8);
    applyCommand(s, { type: 'sell', itemId: 'ferramenta_mineracao_t1', qty: 1 });
    expect(s.silver).toBe(8);
    expect(s.wear.ferramenta_mineracao_t1).toBeUndefined();
  });

  it('save antigo: ganha durabilidade cheia, e quem pescava sem vara para sem erro', () => {
    const s = newGame(T0, 1) as Partial<GameState> as GameState;
    delete (s as Partial<GameState>).wear;
    s.gear.ferramenta_corte = 'ferramenta_corte_t2';
    s.xp.corte = totalXpForLevel(15);
    s.activity = { kind: 'gather', actionId: 'pesca_fish_t1', progressMs: 0 };
    expect(advance(s, T0 + 60_000).stopped).toBe('ferramenta');
    expect(toolUsesLeft(s, 'ferramenta_corte_t2')).toBe(TOOL_USES[1]);
    expect(canGather(s, ACTION_BY_ID.corte_wood_t3)).toBe(true);
    expect(RECIPE_BY_ID.linha.inputs).toEqual({ linho: 2 });
  });
});
