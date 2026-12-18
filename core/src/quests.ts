import { BUILDING_BY_ID, GROUP_NOUN, ITEMS, SKILLS, SLOT_NAMES, ZONE_BY_ID, groupMembers, type SkillId } from './data.ts';

/**
 * Missões opcionais. A principal é uma sequência que puxa a evolução das habilidades (estilo RuneScape):
 * aparece uma por vez e, ao resgatar, abre a próxima. As diárias são 5 sorteadas por dia, iguais para todos.
 */
export type Goal =
  | { kind: 'obter'; item: string; qty: number }
  | { kind: 'matar'; zone: string; qty: number }
  | { kind: 'nivel'; skill: SkillId; level: number }
  | { kind: 'equipar'; slot: string; minTier: number }
  /** Ter 1 peça (forjada ou comprada), na mochila ou vestida. Vem antes de "equipar" para o novato não se perder. */
  | { kind: 'forjar'; item: string }
  | { kind: 'construir'; building: string };

export interface Reward { silver?: number; items?: Record<string, number> }
export interface QuestDef { id: string; title: string; hint: string; goal: Goal; reward: Reward }

export const MAIN_QUESTS: QuestDef[] = [
  { id: 'm01', title: 'Mãos à obra', hint: 'Sem ferramenta dá para cortar Pinho à mão, só que mais devagar.', goal: { kind: 'obter', item: 'wood_t1', qty: 10 }, reward: { silver: 15 } },
  { id: 'm02', title: 'Primeiras tábuas', hint: 'Na Serraria, transforme 2 madeiras em 1 tábua.', goal: { kind: 'obter', item: 'plank_t1', qty: 3 }, reward: { silver: 15 } },
  { id: 'm02b', title: 'Forjar um machado', hint: 'Na Forja, faça 1 Machado de Madeira com 3 tábuas. O botão Ir forja só 1.', goal: { kind: 'forjar', item: 'ferramenta_corte_t1' }, reward: { silver: 10 } },
  { id: 'm03', title: 'Um machado de verdade', hint: 'Abra 🛡️ Equipamento no menu e toque em Equipar no Machado de Madeira (em Mochila de equipamentos).', goal: { kind: 'equipar', slot: 'ferramenta_corte', minTier: 1 }, reward: { silver: 25, items: { wood_t1: 10 } } },
  { id: 'm04', title: 'Pedra sobre pedra', hint: 'Junte pedras na Mineração.', goal: { kind: 'obter', item: 'ore_t1', qty: 12 }, reward: { silver: 20 } },
  { id: 'm04b', title: 'Forjar uma picareta', hint: 'Na Forja, faça 1 Picareta de Madeira com 3 tábuas (a Serraria faz tábuas com madeira). O botão Ir forja só 1.', goal: { kind: 'forjar', item: 'ferramenta_mineracao_t1' }, reward: { silver: 10 } },
  { id: 'm05', title: 'Picareta', hint: 'Abra 🛡️ Equipamento no menu e toque em Equipar na Picareta de Madeira (em Mochila de equipamentos).', goal: { kind: 'equipar', slot: 'ferramenta_mineracao', minTier: 1 }, reward: { silver: 25 } },
  { id: 'm06', title: 'Peixe para o jantar', hint: 'Pesque Sardinhas.', goal: { kind: 'obter', item: 'fish_t1', qty: 15 }, reward: { silver: 25 } },
  { id: 'm07', title: 'Pescador', hint: 'Pesca no nível 10 abre a Culinária.', goal: { kind: 'nivel', skill: 'pesca', level: 10 }, reward: { silver: 60 } },
  { id: 'm08', title: 'O primeiro prato', hint: 'Na Culinária, asse Sardinhas.', goal: { kind: 'obter', item: 'grilled_t1', qty: 5 }, reward: { silver: 40 } },
  { id: 'm09', title: 'Lobos no bosque', hint: 'Cace no Bosque dos Lobos. Leve a Sardinha assada no slot de comida.', goal: { kind: 'matar', zone: 'zona_t1', qty: 15 }, reward: { silver: 50, items: { grilled_t1: 3 } } },
  { id: 'm10', title: 'Curtir o couro', hint: 'Refine Couro leve na Forja. O Lobo e o Lobo cinzento deixam esse couro.', goal: { kind: 'obter', item: 'leather_t1', qty: 5 }, reward: { silver: 40 } },
  { id: 'm11', title: 'Proteção', hint: 'Na Forja, faça o peitoral do conjunto da sua classe (Guerreiro, Mago, Arqueiro ou Clérigo) e equipe. Cada peça do conjunto dá bônus de dano à classe dele.', goal: { kind: 'equipar', slot: 'peitoral', minTier: 1 }, reward: { silver: 60 } },
  { id: 'm12', title: 'Ervas do campo', hint: 'Agricultura no nível 5 colhe Erva-cura.', goal: { kind: 'obter', item: 'herb_t1', qty: 10 }, reward: { silver: 50 } },
  { id: 'm13', title: 'Agricultor', hint: 'Agricultura no nível 10 abre a Alquimia.', goal: { kind: 'nivel', skill: 'agricultura', level: 10 }, reward: { silver: 80 } },
  { id: 'm14', title: 'Primeira poção', hint: 'Na Alquimia, faça Poções de vida menor e coloque no slot de poção.', goal: { kind: 'obter', item: 'potion_t1', qty: 3 }, reward: { silver: 60 } },
  { id: 'm15', title: 'Minerador', hint: 'Mineração no nível 15 libera o Cobre.', goal: { kind: 'nivel', skill: 'mineracao', level: 15 }, reward: { silver: 120 } },
  { id: 'm16', title: 'Ferramenta de pedra', hint: 'Forje blocos de pedra e equipe a Picareta de Pedra para minerar Cobre.', goal: { kind: 'equipar', slot: 'ferramenta_mineracao', minTier: 2 }, reward: { silver: 150 } },
  { id: 'm17', title: 'Milharal', hint: 'Agricultura no nível 3 colhe Milho, e cada colheita dá palha junto.', goal: { kind: 'obter', item: 'grain_t1', qty: 30 }, reward: { silver: 60 } },
  { id: 'm18', title: 'Tijolo por tijolo', hint: 'Na Forja (nível 5), faça tijolos com pedra.', goal: { kind: 'obter', item: 'tijolo', qty: 15 }, reward: { silver: 80 } },
  { id: 'm19', title: 'O galinheiro', hint: 'Na Fazenda, construa o Galinheiro com tábuas, tijolos, madeira, palha e prata.', goal: { kind: 'construir', building: 'galinheiro' }, reward: { silver: 60, items: { grain_t1: 20 } } },
  { id: 'm20', title: 'Ovos frescos', hint: 'Compre galinhas e deixe milho na mochila para alimentá-las.', goal: { kind: 'obter', item: 'ovo', qty: 10 }, reward: { silver: 100 } },
];

/**
 * Versão da lista principal. Na v2 entraram m02b e m04b (forjar antes de equipar).
 * Saves da v1 têm o índice ajustado em normalize() por esta tabela (índice v1 → índice v2).
 */
export const MAIN_QUESTS_VERSION = 2;
export function mainIndexFromV1(i: number): number {
  return i <= 1 ? i : i === 2 ? 3 : i === 3 ? 4 : i + 2;
}

export const DAILY_COUNT = 5;
const DAY = 86_400_000;

export function dayIndex(now: number): number {
  return Math.floor(now / DAY);
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DAILY_GATHER = ['wood_t1', 'ore_t1', 'fish_t1', 'crop_t1', 'grain_t1', 'herb_t1', 'wood_t2', 'ore_t2', 'fish_t2'];
const DAILY_CRAFT = ['plank_t1', 'bar_t1', 'leather_t1', 'grilled_t1', 'potion_t1'];
const DAILY_ZONES = ['zona_t1', 'zona_t2'];

/** As 5 diárias do dia: sorteadas pelo número do dia, então iguais no cliente e no servidor. */
export function dailyQuests(day: number): QuestDef[] {
  const r = rng(day * 40503 + 7);
  const out: QuestDef[] = [];
  const used = new Set<string>();
  /** Sorteia sem repetir item ou zona no mesmo dia. */
  const pick = (list: string[]) => {
    const free = list.filter((x) => !used.has(x));
    const v = free[Math.floor(r() * free.length)];
    used.add(v);
    return v;
  };
  const kinds = ['coleta', 'coleta', 'caca', 'producao', r() < 0.5 ? 'coleta' : 'caca'];
  kinds.forEach((k, i) => {
    let goal: Goal;
    let silver: number;
    if (k === 'coleta') {
      const item = pick(DAILY_GATHER);
      const qty = 25 * (2 + Math.floor(r() * 5)); // 50 a 150
      goal = { kind: 'obter', item, qty };
      silver = qty * ITEMS[item].price;
    } else if (k === 'producao') {
      const item = pick(DAILY_CRAFT);
      const qty = 5 * (2 + Math.floor(r() * 3)); // 10 a 20
      goal = { kind: 'obter', item, qty };
      silver = qty * ITEMS[item].price * 2;
    } else {
      const zone = pick(DAILY_ZONES);
      const qty = 5 * (2 + Math.floor(r() * 5)); // 10 a 30
      goal = { kind: 'matar', zone, qty };
      silver = qty * (zone === 'zona_t1' ? 4 : 12);
    }
    out.push({ id: `d${day}-${i}`, title: goalText(goal), hint: '', goal, reward: { silver: Math.round(silver + 20) } });
  });
  return out;
}

export function goalText(g: Goal): string {
  switch (g.kind) {
    case 'obter': {
      const it = ITEMS[g.item];
      const noun = GROUP_NOUN[g.item.split('_')[0]];
      return noun && groupMembers(g.item).length > 1 ? `Obter ${g.qty} ${noun} T${it.tier} (${it.name} ou outro)` : `Obter ${g.qty} ${it.name}`;
    }
    case 'matar': return `Derrotar ${g.qty} monstros em ${ZONE_BY_ID[g.zone].name}`;
    case 'nivel': return `${SKILLS[g.skill].name} no nível ${g.level}`;
    case 'equipar': return `Equipar ${SLOT_NAMES[g.slot]?.name ?? g.slot}${g.minTier > 1 ? ` T${g.minTier} ou melhor` : ''}`;
    case 'forjar': return `Forjar 1 ${ITEMS[g.item].name}`;
    case 'construir': return `Construir ${BUILDING_BY_ID[g.building].name}`;
  }
}

export function goalDocsText(g: Goal): string {
  switch (g.kind) {
    case 'obter': return `produzir ${g.qty}× ${ITEMS[g.item].docsName}`;
    case 'matar': return `${g.qty} requisições em ${ZONE_BY_ID[g.zone].docsName}`;
    case 'nivel': return `${SKILLS[g.skill].docsName} na versão ${g.level}`;
    case 'equipar': return `instalar componente tier ${g.minTier}+`;
    case 'forjar': return `compilar 1× ${ITEMS[g.item].docsName}`;
    case 'construir': return `provisionar ${BUILDING_BY_ID[g.building].docsName}`;
  }
}

/** Quantidade que a meta pede (1 para equipar). */
export function goalTarget(g: Goal): number {
  return g.kind === 'nivel' ? g.level : g.kind === 'obter' || g.kind === 'matar' ? g.qty : 1;
}
