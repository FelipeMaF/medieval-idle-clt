import { describe, expect, it } from 'vitest';
import {
  ACTION_BY_ID, ITEMS, RECIPE_BY_ID, marketListings, step, advance, applyCommand, armorDefense, gatherWithToolMs, maxHp, newGame, totalXpForLevel, CommandError,
} from '../src/index.ts';

const T0 = 1_700_000_000_000;

describe('equipamentos', () => {
  it('começa sem nada e coleta T1 à mão, com o dobro do tempo', () => {
    const s = newGame(T0, 1);
    expect(s.gear.ferramenta_mineracao).toBeUndefined();
    expect(maxHp(s)).toBe(100);
    const hand = gatherWithToolMs(s, ACTION_BY_ID.corte_wood_t1);
    expect(hand).toBe(ACTION_BY_ID.corte_wood_t1.baseMs * 2);
    applyCommand(s, { type: 'gather', actionId: 'corte_wood_t1' });
    advance(s, T0 + 60_000);
    expect(s.inventory.wood_t1).toBe(10);
  });

  it('cadeia: madeira → cabo, pedra → bloco, os dois → machado de pedra', () => {
    const s = newGame(T0, 1);
    s.inventory = { wood_t1: 2, ore_t1: 4 };
    applyCommand(s, { type: 'craft', recipeId: 'fazer_cabo_t1' });
    advance(s, T0 + 30_000);
    expect(s.inventory.cabo_t1).toBe(1);
    applyCommand(s, { type: 'craft', recipeId: 'refinar_bar_t1' });
    advance(s, T0 + 60_000);
    expect(s.inventory.bar_t1).toBe(2);
    applyCommand(s, { type: 'craft', recipeId: 'forjar_ferramenta_corte_t1' });
    advance(s, T0 + 120_000);
    applyCommand(s, { type: 'equip', itemId: 'ferramenta_corte_t1' });
    expect(gatherWithToolMs(s, ACTION_BY_ID.corte_wood_t1)).toBe(ACTION_BY_ID.corte_wood_t1.baseMs);
  });

  it('forja com recursos coletados, equipa e ganha vida e defesa', () => {
    const s = newGame(T0, 1);
    s.inventory.leather_t1 = 5;
    applyCommand(s, { type: 'craft', recipeId: 'forjar_peitoral_guerreiro_t1' });
    advance(s, T0 + 60_000);
    expect(s.inventory.peitoral_guerreiro_t1).toBe(1);
    expect(s.inventory.leather_t1).toBeUndefined();
    applyCommand(s, { type: 'equip', itemId: 'peitoral_guerreiro_t1' });
    expect(s.inventory.peitoral_guerreiro_t1).toBeUndefined();
    expect(maxHp(s)).toBe(120);
    expect(armorDefense(s)).toBe(4);
    applyCommand(s, { type: 'unequip', slot: 'peitoral' });
    expect(s.inventory.peitoral_guerreiro_t1).toBe(1);
  });

  it('ferramentas: minério refinado e cabo do próprio tier; a vara leva linha', () => {
    expect(RECIPE_BY_ID.forjar_ferramenta_mineracao_t1.inputs).toEqual({ bar_t1: 2, cabo_t1: 1 });
    expect(RECIPE_BY_ID.forjar_ferramenta_mineracao_t2.inputs).toEqual({ bar_t2: 2, cabo_t2: 1 });
    expect(RECIPE_BY_ID.forjar_ferramenta_pesca_t1.inputs).toEqual({ cabo_t1: 2, linha: 2 });
    expect(RECIPE_BY_ID.refinar_bar_t2.inputs).toEqual({ ore_t2: 2 });
    expect(ITEMS.ferramenta_mineracao_t2.name).toBe('Picareta de Cobre');
    expect(ITEMS.ferramenta_corte_t5.name).toBe('Machado de Mithril');
  });

  it('mercado de jogadores simulado: mesmo lote por hora, compra uma vez', () => {
    const s = newGame(T0, 1);
    s.silver = 100_000;
    const a = marketListings(T0);
    expect(a.length).toBe(8);
    expect(marketListings(T0 + 1000)).toEqual(a);
    step(s, T0 + 1000, { type: 'buyListing', listingId: a[0].id });
    expect(s.inventory[a[0].itemId]).toBe(1);
    expect(s.silver).toBe(100_000 - a[0].price);
    expect(() => applyCommand(s, { type: 'buyListing', listingId: a[0].id })).toThrow(/disponível/);
    expect(marketListings(T0 + 1000, s.bought).length).toBe(7);
  });

  it('item de dungeon não vende para a loja', () => {
    const s = newGame(T0, 1);
    ITEMS.teste_dungeon = { id: 'teste_dungeon', name: 'x', docsName: 'x', tier: 1, price: 1, kind: 'equipamento', noNpcSell: true };
    s.inventory.teste_dungeon = 1;
    expect(() => applyCommand(s, { type: 'sell', itemId: 'teste_dungeon', qty: 1 })).toThrow(/dungeon/);
    delete ITEMS.teste_dungeon;
  });

  it('exige nível para equipar', () => {
    const s = newGame(T0, 1);
    s.inventory.capacete_t2 = 1;
    s.inventory.ferramenta_pesca_t2 = 1;
    expect(() => applyCommand(s, { type: 'equip', itemId: 'capacete_t2' })).toThrow(CommandError);
    s.xp.mago = totalXpForLevel(15);
    applyCommand(s, { type: 'equip', itemId: 'capacete_t2' });
    expect(() => applyCommand(s, { type: 'equip', itemId: 'ferramenta_pesca_t2' })).toThrow(/Pesca/);
  });

  it('recurso de tier N exige ferramenta do tier anterior; tier acima acelera', () => {
    const s = newGame(T0, 1);
    s.xp.mineracao = totalXpForLevel(15);
    expect(() => applyCommand(s, { type: 'gather', actionId: 'mineracao_ore_t2' })).toThrow(/Picareta de Pedra/);
    s.gear.ferramenta_mineracao = 'ferramenta_mineracao_t1';
    const before = gatherWithToolMs(s, ACTION_BY_ID.mineracao_ore_t1);
    s.inventory.ferramenta_mineracao_t2 = 1;
    applyCommand(s, { type: 'equip', itemId: 'ferramenta_mineracao_t2' });
    applyCommand(s, { type: 'gather', actionId: 'mineracao_ore_t2' });
    expect(gatherWithToolMs(s, ACTION_BY_ID.mineracao_ore_t1)).toBeLessThan(before);
    // tirar a picareta no meio da coleta para a atividade
    applyCommand(s, { type: 'unequip', slot: 'ferramenta_mineracao' });
    const r = advance(s, T0 + 60_000);
    expect(r.stopped).toBe('ferramenta');
  });
});

describe('quantidade na produção', () => {
  it('faz só a quantidade pedida e para', () => {
    const s = newGame(T0, 1);
    s.inventory = { wood_t1: 10 };
    step(s, T0, { type: 'craft', recipeId: 'refinar_plank_t1', qty: 2 });
    advance(s, T0 + 60_000);
    expect(s.inventory.plank_t1).toBe(2);
    expect(s.inventory.wood_t1).toBe(6);
    expect(s.activity).toBeNull();
    expect(s.lastStop).toBe('concluido');
    expect(() => applyCommand(s, { type: 'craft', recipeId: 'refinar_plank_t1', qty: 0 })).toThrow(CommandError);
  });
});
