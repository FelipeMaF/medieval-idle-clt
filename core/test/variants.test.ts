import { describe, expect, it } from 'vitest';
import { GATHER_ACTIONS, HUNT_ZONES, RECIPES, TRAIN_ACTIONS, ITEMS, groupOf, newGame, step, groupCount, questProgress, currentMainQuest, MAIN_QUESTS } from '../src/index.ts';

const T0 = Date.UTC(2026, 0, 1);

describe('opções dentro do tier', () => {
  it('cada linha de coleta tem 3 variantes por tier com XP crescente entre o base e o próximo tier', () => {
    const fish = GATHER_ACTIONS.filter((a) => a.skill === 'pesca').sort((a, b) => a.levelReq - b.levelReq);
    expect(fish.map((a) => a.levelReq).slice(0, 5)).toEqual([0, 3, 6, 10, 15]);
    for (let i = 1; i < fish.length; i++) expect(fish[i].xp).toBeGreaterThan(fish[i - 1].xp);
    expect(groupOf('fish_t1_2')).toBe('fish_t1');
  });
  it('produção, caçada e perícias também ganharam opções intermediárias', () => {
    expect(RECIPES.filter((r) => r.skill === 'serraria' && r.tier === 1).length).toBe(5);
    expect(HUNT_ZONES.filter((z) => z.tier === 1).map((z) => z.recommendedLevel)).toEqual([0, 3, 6, 10]);
    expect(TRAIN_ACTIONS.filter((t) => t.skill === 'nadar').map((t) => t.levelReq)).toEqual([0, 7, 13, 20, 27, 33, 40, 50, 60]);
    for (const r of RECIPES) for (const id of Object.keys(r.inputs)) expect(ITEMS[id], `${r.id} ${id}`).toBeTruthy();
  });
  it('cada zona T1 dá um couro e cada couro vira peças diferentes', () => {
    expect(HUNT_ZONES.filter((z) => z.tier === 1).map((z) => ITEMS[z.hideItem].name)).toEqual(['Couro leve', 'Couro fino', 'Couro leve', 'Couro grosso']);
    const r = (id: string) => RECIPES.find((x) => x.id === id)!;
    expect(Object.keys(r('forjar_luvas_mago_t1').inputs)).toEqual(['leather_t1_fino']);
    expect(Object.keys(r('forjar_capacete_t2').inputs)).toContain('leather_t2_grosso');
    expect(r('refinar_leather_t1_grosso').inputs).toEqual({ hide_t1_grosso: 2 });
  });
  it('a receita aceita a variante e gasta a mais barata primeiro', () => {
    const s = newGame(T0);
    s.xp.culinaria = 1e6; s.xp.pesca = 1e6;
    s.inventory = { fish_t1: 1, fish_t1_4: 2 };
    expect(groupCount(s, 'fish_t1')).toBe(3);
    step(s, T0, { type: 'craft', recipeId: 'assar_t1' });
    step(s, T0 + 60_000, { type: 'stop' });
    expect(s.inventory.fish_t1).toBeUndefined();
    expect(s.inventory.fish_t1_4 ?? 0).toBe(0);
    expect(s.inventory.grilled_t1).toBe(3);
  });
  it('variante conta na missão do item base', () => {
    const s = newGame(T0);
    s.quests = { ...s.quests, mainProgress: 0 }; s.quests.main = MAIN_QUESTS.findIndex((q) => q.id === 'm06');
    s.xp.pesca = 1e5;
    s.gear.ferramenta_pesca = 'ferramenta_pesca_t1';
    step(s, T0, { type: 'gather', actionId: 'pesca_fish_t1_2' });
    step(s, T0 + 120_000, { type: 'stop' });
    expect(questProgress(s, currentMainQuest(s)!)).toBeGreaterThan(0);
  });
});

describe('nível 0', () => {
  it('jogo novo começa no 0 e save antigo não perde nível', async () => {
    const { normalize, skillLevel, totalLevel, totalXpForLevel } = await import('../src/index.ts');
    expect(totalLevel(newGame(T0))).toBe(0);
    // save antigo: 500 XP era nível 5 na tabela que começava no 1 (0, 20, 87, 226, 452…)
    const old = { version: 1, createdAt: T0, lastUpdate: T0, rng: 1, silver: 0, xp: { mineracao: 500, corte: 0 }, inventory: {}, activity: null } as never;
    normalize(old);
    expect(skillLevel(old, 'mineracao')).toBe(5);
    expect(skillLevel(old, 'corte')).toBe(0);
    expect(totalXpForLevel(1)).toBe(20);
  });
});
