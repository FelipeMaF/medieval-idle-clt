import { describe, expect, it } from 'vitest';
import { MAIN_QUESTS, RECIPES, advance, applyCommand, currentMainQuest, newGame, questDone, questProgress, goalTarget } from '@codex/core';
import { questGo } from '../src/view.ts';

const T0 = 1_700_000_000_000;
const goal = (id: string) => MAIN_QUESTS.find((q) => q.id === id)!.goal;

describe('botão Ir do tutorial', () => {
  it('fazer 3 cabos: faz só 3 e para, mesmo com madeira sobrando', () => {
    const s = newGame(T0, 1);
    s.quests.main = MAIN_QUESTS.findIndex((q) => q.id === 'm02');
    s.inventory.wood_t1 = 40;
    applyCommand(s, questGo(s, goal('m02')).cmd!);
    advance(s, T0 + 3_600_000);
    expect(s.inventory.cabo_t1).toBe(3);
    expect(s.inventory.wood_t1).toBe(34);
    expect(s.activity).toBeNull();
    expect(s.lastStop).toBe('concluido');
  });

  it('missão pela metade: pede só o que falta', () => {
    const s = newGame(T0, 1);
    s.inventory.wood_t1 = 40;
    expect(questGo(s, goal('m02'), 1).cmd).toMatchObject({ type: 'craft', qty: 1 });
  });

  it('forjar a picareta sem blocos: faz só as que faltam, para e avisa o próximo passo', () => {
    const s = newGame(T0, 1);
    s.inventory.ore_t1 = 40;
    s.inventory.cabo_t1 = 1;
    const g = questGo(s, goal('m04b'));
    expect(g.cmd).toMatchObject({ type: 'craft', qty: 2 });
    expect(g.note).toMatch(/falta: 2× .*Ir de novo/);
    applyCommand(s, g.cmd!);
    advance(s, T0 + 3_600_000);
    expect(s.inventory.bar_t1).toBe(2);
    expect(s.activity).toBeNull();
    expect(questGo(s, goal('m04b')).cmd).toMatchObject({ type: 'craft', qty: 1 });
  });

  it('produção sem limite em curso: Ir passa a limitar; repetir o Ir não recomeça', () => {
    const s = newGame(T0, 1);
    s.inventory.wood_t1 = 40;
    const rec = RECIPES.find((r) => r.output === 'cabo_t1')!;
    applyCommand(s, { type: 'craft', recipeId: rec.id });
    const g = questGo(s, goal('m02'));
    expect(g.cmd).toMatchObject({ qty: 3 });
    applyCommand(s, g.cmd!);
    expect(questGo(s, goal('m02')).cmd).toBeUndefined();
  });

  it('forjar a picareta: forja só 1', () => {
    const s = newGame(T0, 1);
    const rec = RECIPES.find((r) => r.output === 'ferramenta_mineracao_t1')!;
    for (const [id, n] of Object.entries(rec.inputs)) s.inventory[id] = n * 5;
    const g = questGo(s, goal('m04b'));
    expect(g.page).toEqual({ name: 'producao', skill: rec.skill });
    expect(g.cmd).toEqual({ type: 'craft', recipeId: rec.id, qty: 1 });
  });

  it('equipar sem ter a peça: forja 1 e avisa para voltar', () => {
    const s = newGame(T0, 1);
    const rec = RECIPES.find((r) => r.output === 'ferramenta_mineracao_t1')!;
    for (const [id, n] of Object.entries(rec.inputs)) s.inventory[id] = n * 5;
    const g = questGo(s, goal('m05'));
    expect(g.cmd).toEqual({ type: 'craft', recipeId: rec.id, qty: 1 });
    expect(g.note).toMatch(/Ir de novo/);
  });

  it('equipar com a peça na mochila: abre Equipamento destacando a peça, sem forjar', () => {
    const s = newGame(T0, 1);
    s.inventory.ferramenta_mineracao_t1 = 1;
    const g = questGo(s, goal('m05'));
    expect(g.page).toEqual({ name: 'equipamento', focus: 'ferramenta_mineracao_t1' });
    expect(g.cmd).toBeUndefined();
    expect(g.note).toMatch(/Equipar/);
  });

  it('só com o Ir, um jogo novo vai do pedaço de pau até o primeiro peixe', () => {
    const s = newGame(T0, 1);
    let now = T0;
    for (let i = 0; i < 400 && currentMainQuest(s)!.id !== 'm07'; i++) {
      const q = currentMainQuest(s)!;
      if (questDone(s, q)) { applyCommand(s, { type: 'claimQuest', questId: q.id }); continue; }
      const g = questGo(s, q.goal, goalTarget(q.goal) - questProgress(s, q));
      if (g.page.name === 'equipamento') applyCommand(s, { type: 'equip', itemId: g.page.focus! });
      else if (g.cmd) applyCommand(s, g.cmd);
      now += 20_000;
      advance(s, now);
    }
    expect(currentMainQuest(s)!.id).toBe('m07');
    expect(s.gear.ferramenta_pesca).toBe('ferramenta_pesca_t1');
    const min = (now - T0) / 60_000;
    expect(min).toBeLessThan(40);
  });

  it('Ir para peixe sem vara: leva à cadeia da vara, sem travar', () => {
    const s = newGame(T0, 1);
    const g = questGo(s, { kind: 'obter', item: 'fish_t1', qty: 5 });
    expect(g.note).toMatch(/exige Vara de pesca simples/);
    expect(g.cmd).toBeDefined();
  });
});
