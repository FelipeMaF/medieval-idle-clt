import { describe, expect, it } from 'vitest';
import {
  MAIN_QUESTS, advance, applyCommand, claimableCount, currentMainQuest, dailyQuests, dayIndex, newGame, questProgress, step,
  todaysDailies, CommandError,
} from '../src/index.ts';

const T0 = 1_700_000_000_000;
const DAY = 86_400_000;

describe('missões', () => {
  it('principal: conta, resgata recompensa e abre a próxima', () => {
    const s = newGame(T0, 1);
    const q = currentMainQuest(s)!;
    expect(q.id).toBe('m01');
    expect(() => applyCommand(s, { type: 'claimQuest', questId: 'm01' })).toThrow(CommandError);
    applyCommand(s, { type: 'gather', actionId: 'corte_wood_t1' });
    advance(s, T0 + 60_000); // 10 madeiras à mão
    expect(questProgress(s, q)).toBe(10);
    expect(claimableCount(s)).toBeGreaterThanOrEqual(1);
    applyCommand(s, { type: 'claimQuest', questId: 'm01' });
    expect(s.silver).toBe(15);
    expect(currentMainQuest(s)!.id).toBe('m02');
    expect(questProgress(s, currentMainQuest(s)!)).toBe(0);
  });

  it('principal de equipar e de nível usam o estado atual', () => {
    const s = newGame(T0, 1);
    s.quests.main = MAIN_QUESTS.findIndex((q) => q.id === 'm03');
    expect(questProgress(s, currentMainQuest(s)!)).toBe(0);
    s.gear.ferramenta_corte = 'ferramenta_corte_t1';
    expect(questProgress(s, currentMainQuest(s)!)).toBe(1);
  });

  it('diárias: 5 por dia, iguais para todos, trocam no dia seguinte', () => {
    expect(dailyQuests(100)).toEqual(dailyQuests(100));
    expect(dailyQuests(100)).toHaveLength(5);
    expect(dailyQuests(101)).not.toEqual(dailyQuests(100));
  });

  it('diária conta, resgata uma vez e zera no dia seguinte', () => {
    const s = newGame(T0, 1);
    const d = todaysDailies(s)[0];
    if (d.goal.kind === 'obter') s.quests.daily[d.id] = d.goal.qty;
    else if (d.goal.kind === 'matar') s.quests.daily[d.id] = d.goal.qty;
    applyCommand(s, { type: 'claimQuest', questId: d.id });
    expect(s.silver).toBe(d.reward.silver);
    expect(() => applyCommand(s, { type: 'claimQuest', questId: d.id })).toThrow(/resgatada/);
    step(s, T0 + DAY);
    expect(s.quests.day === dayIndex(T0 + DAY) || questProgress(s, todaysDailies(s)[0]) === 0).toBe(true);
    expect(todaysDailies(s)[0].id).not.toBe(d.id);
  });
});

describe('diárias sem repetição', () => {
  it('não repete item nem zona no mesmo dia', () => {
    for (let d = 20000; d < 20200; d++) {
      const keys = dailyQuests(d).map((q) => (q.goal.kind === 'obter' ? q.goal.item : q.goal.kind === 'matar' ? q.goal.zone : q.id));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});
