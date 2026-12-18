import { describe, expect, it } from 'vitest';
import { MAIN_QUESTS, RECIPES, newGame } from '@codex/core';
import { questGo } from '../src/view.ts';

const T0 = 1_700_000_000_000;
const goal = (id: string) => MAIN_QUESTS.find((q) => q.id === id)!.goal;

describe('botão Ir do tutorial', () => {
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
});
