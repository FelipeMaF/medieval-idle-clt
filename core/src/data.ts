// Dados de balanceamento do protótipo. Tudo aqui é número de partida, feito para ajustar.

export const MAX_LEVEL = 100;
/** Limite de progresso acumulado com o jogo fechado (8 h). */
export const OFFLINE_CAP_MS = 8 * 60 * 60 * 1000;
/**
 * Capacidade da mochila, em unidades de item. Mochila cheia = o herói para de render.
 * Por ora sem limite (decisão do Felipe, 13/12); para voltar a limitar, troque por um número.
 */
export const BAG_CAPACITY: number = Number.POSITIVE_INFINITY;

// ---------- HP e consumíveis ----------
/** HP máximo = base + por nível da maior especialização. */
export const HP_BASE = 100;
export const HP_PER_SPEC_LEVEL = 5;
/** Fora da caçada o HP volta sozinho: cheio em 10 minutos. */
export const HP_REGEN_FULL_MS = 10 * 60 * 1000;
/** Auto-poção padrão: usa quando o HP fica abaixo de 40%. */
export const DEFAULT_AUTO_POTION_PCT = 40;
/** Duração do buff de uma comida. */
export const FOOD_BUFF_MS = 30 * 60 * 1000;

export type GatherSkillId = 'mineracao' | 'corte' | 'pesca' | 'agricultura';
export type CraftSkillId = 'serraria' | 'forja' | 'culinaria' | 'alquimia';
export type SpecId = 'guerreiro' | 'mago' | 'arqueiro' | 'clerigo';
export type PericiaId = 'arrombar' | 'cadeados' | 'nadar' | 'linguas' | 'malabarismo' | 'sobrevivencia';
export type SkillId = GatherSkillId | CraftSkillId | SpecId | PericiaId;

export interface SkillDef {
  id: SkillId;
  name: string;
  kind: 'coleta' | 'producao' | 'especializacao' | 'pericia';
  /** Nome usado no modo docs. */
  docsName: string;
  icon: string;
  /** Habilidade liberada só quando outra chega a um nível. */
  unlock?: { skill: SkillId; level: number };
}

export const GATHER_SKILLS: GatherSkillId[] = ['mineracao', 'corte', 'pesca', 'agricultura'];
export const CRAFT_SKILLS: CraftSkillId[] = ['serraria', 'forja', 'culinaria', 'alquimia'];
export const SPECS: SpecId[] = ['guerreiro', 'mago', 'arqueiro', 'clerigo'];
export const PERICIAS: PericiaId[] = ['arrombar', 'cadeados', 'nadar', 'linguas', 'malabarismo', 'sobrevivencia'];

export const SKILLS: Record<SkillId, SkillDef> = {
  mineracao: { id: 'mineracao', name: 'Mineração', kind: 'coleta', docsName: 'mod-extract', icon: '⛏️' },
  corte: { id: 'corte', name: 'Corte de Árvore', kind: 'coleta', docsName: 'mod-timber', icon: '🪓' },
  pesca: { id: 'pesca', name: 'Pesca', kind: 'coleta', docsName: 'mod-stream', icon: '🎣' },
  agricultura: { id: 'agricultura', name: 'Agricultura', kind: 'coleta', docsName: 'mod-seed', icon: '🌾' },
  serraria: { id: 'serraria', name: 'Serraria', kind: 'producao', docsName: 'mod-shape', icon: '🛠️' },
  forja: { id: 'forja', name: 'Forja', kind: 'producao', docsName: 'mod-forge', icon: '🔨' },
  culinaria: { id: 'culinaria', name: 'Culinária', kind: 'producao', docsName: 'mod-compile', icon: '🍲', unlock: { skill: 'pesca', level: 10 } },
  alquimia: { id: 'alquimia', name: 'Alquimia', kind: 'producao', docsName: 'mod-synth', icon: '⚗️', unlock: { skill: 'agricultura', level: 10 } },
  guerreiro: { id: 'guerreiro', name: 'Guerreiro', kind: 'especializacao', docsName: 'worker-blade', icon: '⚔️' },
  mago: { id: 'mago', name: 'Mago', kind: 'especializacao', docsName: 'worker-arcane', icon: '🔮' },
  arqueiro: { id: 'arqueiro', name: 'Arqueiro', kind: 'especializacao', docsName: 'worker-range', icon: '🏹' },
  clerigo: { id: 'clerigo', name: 'Clérigo', kind: 'especializacao', docsName: 'worker-heal', icon: '✨' },
  arrombar: { id: 'arrombar', name: 'Arrombar', kind: 'pericia', docsName: 'plg-access', icon: '🚪' },
  cadeados: { id: 'cadeados', name: 'Abrir cadeados', kind: 'pericia', docsName: 'plg-keys', icon: '🔐' },
  nadar: { id: 'nadar', name: 'Nadar', kind: 'pericia', docsName: 'plg-flow', icon: '🏊' },
  linguas: { id: 'linguas', name: 'Línguas', kind: 'pericia', docsName: 'plg-i18n', icon: '📖' },
  malabarismo: { id: 'malabarismo', name: 'Malabarismo', kind: 'pericia', docsName: 'plg-balance', icon: '🤹' },
  sobrevivencia: { id: 'sobrevivencia', name: 'Sobrevivência', kind: 'pericia', docsName: 'plg-resilience', icon: '🏕️' },
};

export const BASIC_WEAPON: Record<SpecId, string> = {
  guerreiro: 'Espada de treino',
  mago: 'Cajado de aprendiz',
  arqueiro: 'Arco curto',
  clerigo: 'Maça de noviço',
};

// ---------- Itens ----------

export type FoodEffect = { kind: 'defesa'; pct: number } | { kind: 'xp'; pct: number };

export interface ItemDef {
  id: string;
  name: string;
  docsName: string;
  tier: number;
  /** Preço que o comprador NPC paga, em prata. */
  price: number;
  kind: 'recurso' | 'comida' | 'pocao' | 'equipamento' | 'ferramenta';
  /** Equipamento: onde se usa e o que dá. */
  slot?: GearSlot;
  hp?: number;
  defense?: number;
  /** Ferramenta: para qual habilidade de coleta. */
  toolFor?: GatherSkillId;
  /** Nível exigido para equipar (da maior especialização, ou da habilidade da ferramenta). */
  levelReq?: number;
  /** Itens de dungeon: não podem ser vendidos à loja NPC. */
  noNpcSell?: boolean;
  /** Comida: efeito do buff. */
  food?: FoodEffect;
  /** Poção: % do HP máximo que cura. */
  healPct?: number;
}

const NAMES = {
  ore: ['Pedra', 'Cobre', 'Ferro', 'Ouro', 'Mithril'],
  wood: ['Pinho', 'Carvalho', 'Freixo', 'Teixo', 'Árvore-anciã'],
  fish: ['Sardinha', 'Truta', 'Salmão', 'Atum', 'Peixe-lua'],
  bar: ['Bloco de pedra', 'Barra de cobre', 'Barra de ferro', 'Barra de ouro', 'Barra de mithril'],
  plank: ['Tábua de pinho', 'Tábua de carvalho', 'Tábua de freixo', 'Tábua de teixo', 'Tábua anciã'],
  leather: ['Couro curtido de lobo', 'Couro curtido de javali', 'Couro curtido de urso', 'Couro curtido de wyvern', 'Couro curtido de quimera'],
  hide: ['Couro de lobo', 'Couro de javali', 'Couro de urso', 'Couro de wyvern', 'Couro de quimera'],
  meat: ['Carne de lobo', 'Carne de javali', 'Carne de urso', 'Carne de wyvern', 'Carne de quimera'],
  crop: ['Batata', 'Cenoura', 'Abóbora', 'Maçã-dourada', 'Melão-estelar'],
  grain: ['Milho', 'Trigo', 'Cevada', 'Centeio', 'Arroz-dourado'],
  herb: ['Erva-cura', 'Folha-de-sálvia', 'Raiz-rubra', 'Flor-da-lua', 'Lírio-solar'],
  grilled: ['Sardinha assada', 'Truta grelhada', 'Salmão defumado', 'Atum na brasa', 'Peixe-lua real'],
  stew: ['Ensopado de lobo', 'Ensopado de javali', 'Guisado de urso', 'Guisado de wyvern', 'Banquete de quimera'],
  potion: ['Poção de vida menor', 'Poção de vida', 'Poção de vida maior', 'Poção de vida superior', 'Elixir de vida'],
};
const PRICE = [2, 6, 15, 35, 80];

export const ITEMS: Record<string, ItemDef> = {};
function item(def: Omit<ItemDef, 'kind'> & { kind?: ItemDef['kind'] }) {
  ITEMS[def.id] = { kind: 'recurso', ...def };
}
for (let t = 1; t <= 5; t++) {
  const i = t - 1, p = PRICE[i];
  item({ id: `ore_t${t}`, name: t === 1 ? 'Pedra' : `Minério de ${NAMES.ore[i]}`, docsName: `ore-pack@${t}.0`, tier: t, price: p });
  item({ id: `wood_t${t}`, name: `Madeira de ${NAMES.wood[i]}`, docsName: `timber-pack@${t}.0`, tier: t, price: p });
  item({ id: `fish_t${t}`, name: NAMES.fish[i], docsName: `stream-pack@${t}.0`, tier: t, price: p });
  item({ id: `hide_t${t}`, name: NAMES.hide[i], docsName: `hide-pack@${t}.0`, tier: t, price: p + 1 });
  item({ id: `meat_t${t}`, name: NAMES.meat[i], docsName: `raw-pack@${t}.0`, tier: t, price: p });
  item({ id: `crop_t${t}`, name: NAMES.crop[i], docsName: `seed-pack@${t}.0`, tier: t, price: p });
  item({ id: `grain_t${t}`, name: NAMES.grain[i], docsName: `grain-pack@${t}.0`, tier: t, price: p });
  item({ id: `herb_t${t}`, name: NAMES.herb[i], docsName: `leaf-pack@${t}.0`, tier: t, price: p + 1 });
  item({ id: `bar_t${t}`, name: NAMES.bar[i], docsName: `ore-build@${t}.0`, tier: t, price: p * 3 });
  item({ id: `plank_t${t}`, name: NAMES.plank[i], docsName: `timber-build@${t}.0`, tier: t, price: p * 3 });
  item({ id: `leather_t${t}`, name: NAMES.leather[i], docsName: `hide-build@${t}.0`, tier: t, price: p * 3 + 2 });
  item({ id: `grilled_t${t}`, name: NAMES.grilled[i], docsName: `cfg-shield@${t}.0`, tier: t, price: p * 3, kind: 'comida', food: { kind: 'defesa', pct: 10 + 5 * i } });
  item({ id: `stew_t${t}`, name: NAMES.stew[i], docsName: `cfg-boost@${t}.0`, tier: t, price: p * 5, kind: 'comida', food: { kind: 'xp', pct: 10 + 5 * i } });
  item({ id: `potion_t${t}`, name: NAMES.potion[i], docsName: `gc-pack@${t}.0`, tier: t, price: p * 4, kind: 'pocao', healPct: 30 + 10 * i });
}

// Fazenda e materiais de construção
item({ id: 'palha', name: 'Palha', docsName: 'fiber-pack@1.0', tier: 1, price: 1 });
item({ id: 'tijolo', name: 'Tijolo', docsName: 'block-build@1.0', tier: 1, price: 8 });
item({ id: 'ovo', name: 'Ovo', docsName: 'shell-pack@1.0', tier: 1, price: 5 });
item({ id: 'omelete', name: 'Omelete', docsName: 'cfg-omni@1.0', tier: 1, price: 18, kind: 'comida', food: { kind: 'xp', pct: 12 } });

// ---------- Equipamentos e ferramentas ----------

export type ArmorSlot = 'capacete' | 'luvas' | 'peitoral' | 'botas';
export type GearSlot = ArmorSlot | `ferramenta_${GatherSkillId}`;
export const ARMOR_SLOTS: ArmorSlot[] = ['capacete', 'peitoral', 'luvas', 'botas'];
export const TOOL_SLOTS = (['mineracao', 'corte', 'pesca', 'agricultura'] as GatherSkillId[]).map((s) => `ferramenta_${s}` as GearSlot);
export const SLOT_NAMES: Record<string, { name: string; docs: string; icon: string }> = {
  capacete: { name: 'Capacete', docs: 'sec-head', icon: '⛑️' },
  peitoral: { name: 'Peitoral', docs: 'sec-core', icon: '🛡️' },
  luvas: { name: 'Luvas', docs: 'sec-grip', icon: '🧤' },
  botas: { name: 'Botas', docs: 'sec-base', icon: '🥾' },
  ferramenta_mineracao: { name: 'Picareta', docs: 'drv-extract', icon: '⛏️' },
  ferramenta_corte: { name: 'Machado', docs: 'drv-timber', icon: '🪓' },
  ferramenta_pesca: { name: 'Vara de pesca', docs: 'drv-stream', icon: '🎣' },
  ferramenta_agricultura: { name: 'Enxada', docs: 'drv-seed', icon: '🌱' },
};
/** Bônus por tier de cada peça: vida e % de redução de dano. */
const ARMOR_STATS: Record<ArmorSlot, { hp: number; def: number }> = {
  capacete: { hp: 8, def: 2 }, peitoral: { hp: 20, def: 4 }, luvas: { hp: 5, def: 2 }, botas: { hp: 6, def: 2 },
};
const MATERIAL = ['de couro', 'de cobre', 'de ferro', 'de ouro', 'de mithril'];
/** Ferramentas: T1 de madeira; a partir da T2, do minério do tier anterior. */
export const TOOL_MATERIAL = ['Madeira', 'Pedra', 'Cobre', 'Ferro', 'Ouro'];
/** Ferramenta acima do tier do recurso: −6% no tempo por tier de diferença. */
export const TOOL_SPEED_PER_TIER = 6;
/** Sem ferramenta, só dá para coletar recursos T1, à mão, com o dobro do tempo. */
export const HAND_TIME_FACTOR = 2;
/** Redução de dano máxima somando armadura e comida. */
export const MAX_DEFENSE = 75;

// ---------- Coleta ----------

for (let t = 1; t <= 5; t++) {
  const i = t - 1;
  const lvl = [1, 15, 30, 50, 70][i];
  for (const slot of ARMOR_SLOTS) {
    const st = ARMOR_STATS[slot];
    item({ id: `${slot}_t${t}`, name: `${SLOT_NAMES[slot].name} ${MATERIAL[i]}`, docsName: `${SLOT_NAMES[slot].docs}@${t}.0`, tier: t, kind: 'equipamento',
      slot, hp: st.hp * t, defense: st.def * t, levelReq: lvl, price: PRICE[i] * 10 });
  }
  for (const skill of ['mineracao', 'corte', 'pesca', 'agricultura'] as GatherSkillId[]) {
    const slot = `ferramenta_${skill}` as GearSlot;
    item({ id: `${slot}_t${t}`, name: `${SLOT_NAMES[slot].name} de ${TOOL_MATERIAL[i]}`, docsName: `${SLOT_NAMES[slot].docs}@${t}.0`, tier: t, kind: 'ferramenta',
      slot, toolFor: skill, levelReq: lvl, price: PRICE[i] * 8 });
  }
}
export const GEAR_ITEMS = Object.values(ITEMS).filter((i) => i.slot);

export interface GatherAction {
  id: string;
  skill: GatherSkillId;
  name: string;
  docsName: string;
  tier: number;
  levelReq: number;
  xp: number;
  /** Tempo base por ação, em ms, antes do bônus de nível. */
  baseMs: number;
  item: string;
  tool: string;
  /** Itens que vêm junto em cada coleta (ex.: palha ao colher grãos). */
  extra?: Record<string, number>;
}

const TIER_LEVEL = [1, 15, 30, 50, 70];
const GATHER_XP = [10, 25, 55, 110, 200];
const GATHER_MS = [3000, 3500, 4000, 4500, 5000];

const GATHER_LINES: { skill: GatherSkillId; verb: string; names: string[]; item: string; tool: string; levels: number[]; extra?: Record<string, number> }[] = [
  { skill: 'mineracao', verb: 'Minerar', names: NAMES.ore, item: 'ore', tool: 'Picareta', levels: TIER_LEVEL },
  { skill: 'corte', verb: 'Cortar', names: NAMES.wood, item: 'wood', tool: 'Machado', levels: TIER_LEVEL },
  { skill: 'pesca', verb: 'Pescar', names: NAMES.fish, item: 'fish', tool: 'Vara de pesca', levels: TIER_LEVEL },
  { skill: 'agricultura', verb: 'Colher', names: NAMES.crop, item: 'crop', tool: 'Enxada', levels: TIER_LEVEL },
  { skill: 'agricultura', verb: 'Colher', names: NAMES.grain, item: 'grain', tool: 'Enxada', levels: [3, 18, 33, 53, 73], extra: { palha: 1 } },
  { skill: 'agricultura', verb: 'Colher', names: NAMES.herb, item: 'herb', tool: 'Enxada', levels: [5, 20, 40, 60, 80] },
];

export const GATHER_ACTIONS: GatherAction[] = [];
for (const line of GATHER_LINES) {
  for (let t = 1; t <= 5; t++) {
    GATHER_ACTIONS.push({
      id: `${line.skill}_${line.item}_t${t}`,
      skill: line.skill,
      name: `${line.verb} ${line.names[t - 1]}`,
      docsName: `${SKILLS[line.skill].docsName}/${line.item}-t${t}`,
      tier: t,
      levelReq: line.levels[t - 1],
      xp: GATHER_XP[t - 1],
      baseMs: GATHER_MS[t - 1],
      item: `${line.item}_t${t}`,
      tool: `${line.tool} T${t}`,
      ...(line.extra ? { extra: line.extra } : {}),
    });
  }
}
GATHER_ACTIONS.sort((a, b) => a.levelReq - b.levelReq);

// ---------- Produção (Culinária e Alquimia) ----------

export interface Recipe {
  id: string;
  skill: CraftSkillId;
  name: string;
  docsName: string;
  tier: number;
  levelReq: number;
  xp: number;
  baseMs: number;
  inputs: Record<string, number>;
  output: string;
}

export const RECIPES: Recipe[] = [];
for (let t = 1; t <= 5; t++) {
  const i = t - 1;
  RECIPES.push(
    { id: `assar_t${t}`, skill: 'culinaria', name: NAMES.grilled[i], docsName: `mod-compile/shield-t${t}`, tier: t, levelReq: TIER_LEVEL[i], xp: [12, 30, 65, 130, 240][i], baseMs: 3000, inputs: { [`fish_t${t}`]: 1 }, output: `grilled_t${t}` },
    { id: `ensopado_t${t}`, skill: 'culinaria', name: NAMES.stew[i], docsName: `mod-compile/boost-t${t}`, tier: t, levelReq: TIER_LEVEL[i] + 5, xp: [18, 40, 85, 170, 300][i], baseMs: 4000, inputs: { [`meat_t${t}`]: 1, [`crop_t${t}`]: 1 }, output: `stew_t${t}` },
    { id: `pocao_t${t}`, skill: 'alquimia', name: NAMES.potion[i], docsName: `mod-synth/gc-t${t}`, tier: t, levelReq: TIER_LEVEL[i], xp: [15, 35, 75, 150, 270][i], baseMs: 4000, inputs: { [`herb_t${t}`]: 2 }, output: `potion_t${t}` },
  );
}
// Forja: primeiro refina (bruto → refinado, 2 para 1), depois faz ferramentas e armaduras com o refinado.
const ARMOR_BAR: Record<ArmorSlot, number> = { capacete: 2, peitoral: 4, luvas: 1, botas: 2 };
const ARMOR_LEATHER: Record<ArmorSlot, number> = { capacete: 1, peitoral: 2, luvas: 2, botas: 2 };
for (let t = 1; t <= 5; t++) {
  const i = t - 1;
  const refine = { skill: 'forja' as const, tier: t, levelReq: TIER_LEVEL[i], xp: [8, 20, 45, 90, 160][i], baseMs: 3000 };
  RECIPES.push(
    { ...refine, id: `refinar_bar_t${t}`, name: NAMES.bar[i], docsName: `mod-forge/ore-build-t${t}`, inputs: { [`ore_t${t}`]: 2 }, output: `bar_t${t}` },
    { ...refine, skill: 'serraria', id: `refinar_plank_t${t}`, name: NAMES.plank[i], docsName: `mod-shape/timber-build-t${t}`, inputs: { [`wood_t${t}`]: 2 }, output: `plank_t${t}` },
    { ...refine, id: `refinar_leather_t${t}`, name: NAMES.leather[i], docsName: `mod-forge/hide-build-t${t}`, inputs: { [`hide_t${t}`]: 2 }, output: `leather_t${t}` },
  );
  const base = { skill: 'forja' as const, tier: t, levelReq: TIER_LEVEL[i], xp: [20, 50, 110, 220, 400][i], baseMs: 6000 };
  for (const slot of TOOL_SLOTS) {
    const out = `${slot}_t${t}`;
    const inputs = t === 1 ? { plank_t1: 3 } : { [`bar_t${t - 1}`]: 2, [`plank_t${t - 1}`]: 1 };
    RECIPES.push({ ...base, id: `forjar_${out}`, name: ITEMS[out].name, docsName: `mod-forge/${SLOT_NAMES[slot].docs}-t${t}`, inputs, output: out });
  }
  for (const slot of ARMOR_SLOTS) {
    const out = `${slot}_t${t}`;
    const inputs = t === 1 ? { leather_t1: ARMOR_BAR[slot] + 1 } : { [`bar_t${t}`]: ARMOR_BAR[slot], [`leather_t${t}`]: ARMOR_LEATHER[slot] };
    RECIPES.push({ ...base, id: `forjar_${out}`, name: ITEMS[out].name, docsName: `mod-forge/${SLOT_NAMES[slot].docs}-t${t}`, inputs, output: out });
  }
}
RECIPES.push(
  { id: 'tijolo', skill: 'forja', name: 'Tijolo', docsName: 'mod-forge/block', tier: 1, levelReq: 5, xp: 15, baseMs: 4000, inputs: { ore_t1: 3 }, output: 'tijolo' },
  { id: 'omelete', skill: 'culinaria', name: 'Omelete', docsName: 'mod-compile/omni', tier: 1, levelReq: 12, xp: 25, baseMs: 3000, inputs: { ovo: 2, crop_t1: 1 }, output: 'omelete' },
);
RECIPES.sort((a, b) => a.levelReq - b.levelReq);

// ---------- Fazenda ----------

export interface FarmBuilding {
  id: string;
  name: string;
  docsName: string;
  icon: string;
  unlock: { skill: SkillId; level: number };
  /** Custo de construção: materiais e prata. */
  cost: Record<string, number>;
  silver: number;
  /** Quantos animais cabem. */
  capacity: number;
  animal: { name: string; docsName: string; price: number; produce: string; feed: string; everyMs: number; xp: number };
}

export const FARM_BUILDINGS: FarmBuilding[] = [
  {
    id: 'galinheiro', name: 'Galinheiro', docsName: 'node-coop', icon: '🐔',
    unlock: { skill: 'agricultura', level: 10 },
    cost: { plank_t1: 20, tijolo: 15, wood_t1: 30, palha: 40 }, silver: 150, capacity: 6,
    animal: { name: 'Galinha', docsName: 'réplica', price: 30, produce: 'ovo', feed: 'grain_t1', everyMs: 20 * 60 * 1000, xp: 6 },
  },
];
export const BUILDING_BY_ID = Object.fromEntries(FARM_BUILDINGS.map((b) => [b.id, b]));

// ---------- Caçada ----------

export interface HuntZone {
  id: string;
  name: string;
  docsName: string;
  tier: number;
  recommendedLevel: number;
  xpPerKill: number;
  /** Tempo base por abate no nível recomendado, em ms. */
  baseKillMs: number;
  /** Dano que o herói leva por abate contra um monstro do mesmo nível. */
  damage: number;
  silver: [number, number];
  hideChance: number;
  hideItem: string;
  meatChance: number;
  meatItem: string;
}

const ZONES: [string, string][] = [
  ['Bosque dos Lobos', 'forest-east'],
  ['Colinas dos Javalis', 'hills-north'],
  ['Caverna dos Ursos', 'cave-west'],
  ['Pico das Wyverns', 'peak-south'],
  ['Ruínas da Quimera', 'ruins-core'],
];

export const HUNT_ZONES: HuntZone[] = ZONES.map(([name, docsName], i) => ({
  id: `zona_t${i + 1}`,
  name,
  docsName,
  tier: i + 1,
  recommendedLevel: TIER_LEVEL[i],
  xpPerKill: [15, 45, 110, 260, 520][i],
  baseKillMs: [6000, 7000, 8000, 9000, 10000][i],
  // ~2,5% do HP de um herói no nível recomendado: cerca de 40 abates seguidos sem poção.
  damage: Math.round((HP_BASE + HP_PER_SPEC_LEVEL * TIER_LEVEL[i]) * 0.025 * 10) / 10,
  silver: [[1, 3], [4, 9], [10, 20], [25, 45], [55, 95]][i] as [number, number],
  hideChance: 0.6,
  hideItem: `hide_t${i + 1}`,
  meatChance: 0.5,
  meatItem: `meat_t${i + 1}`,
}));

export const ACTION_BY_ID = Object.fromEntries(GATHER_ACTIONS.map((a) => [a.id, a]));
export const RECIPE_BY_ID = Object.fromEntries(RECIPES.map((r) => [r.id, r]));
export const ZONE_BY_ID = Object.fromEntries(HUNT_ZONES.map((z) => [z.id, z]));

// ---------- Perícias e Stamina ----------

/** Stamina: o treino de perícias gasta; volta com o tempo (cheia em STAMINA_REGEN_FULL_MS). */
export const STAMINA_MAX = 100;
export const STAMINA_REGEN_FULL_MS = 60 * 60 * 1000;

export interface TrainAction {
  id: string;
  skill: PericiaId;
  name: string;
  docsName: string;
  tier: number;
  levelReq: number;
  xp: number;
  baseMs: number;
  stamina: number;
}

const TRAIN_NAMES: Record<PericiaId, string[]> = {
  arrombar: ['Forçar porta de madeira', 'Forçar portão de ferro', 'Forçar porta de cofre'],
  cadeados: ['Abrir cadeado simples', 'Abrir fechadura dupla', 'Abrir fechadura de runas'],
  nadar: ['Nadar no lago', 'Atravessar o rio', 'Mergulhar em caverna alagada'],
  linguas: ['Ler placas antigas', 'Traduzir pergaminhos', 'Decifrar inscrições de cripta'],
  malabarismo: ['Equilibrar na trave', 'Andar na corda bamba', 'Saltar entre pilares'],
  sobrevivencia: ['Acampar no bosque', 'Achar água no deserto', 'Resistir a uma nevasca'],
};
const TRAIN_LEVEL = [1, 20, 40];

export const TRAIN_ACTIONS: TrainAction[] = PERICIAS.flatMap((p) => TRAIN_NAMES[p].map((name, i) => ({
  id: `${p}_t${i + 1}`, skill: p, name, docsName: `${SKILLS[p].docsName}/run-t${i + 1}`, tier: i + 1,
  levelReq: TRAIN_LEVEL[i], xp: [100, 280, 650][i], baseMs: [4000, 5000, 6000][i], stamina: [4, 5, 6][i],
})));
export const TRAIN_BY_ID = Object.fromEntries(TRAIN_ACTIONS.map((a) => [a.id, a]));

// ---------- Dungeons (ainda sem combate; só os requisitos de perícia) ----------

export interface DungeonDef {
  id: string;
  name: string;
  docsName: string;
  tier: number;
  kind: 'grupo' | 'aberta';
  text: string;
  /** As 3 perícias úteis e o nível mínimo de cada. Nenhuma é obrigatória para entrar. */
  pericias: { skill: PericiaId; level: number }[];
  /** Chance base do item raro, em %. */
  rareBasePct: number;
}

export const DUNGEONS: DungeonDef[] = [
  { id: 'cripta', name: 'Cripta Esquecida', docsName: 'stg-crypt', tier: 2, kind: 'grupo', text: 'Chefe: o Guardião Ossudo. Derruba o conjunto Ossário.', rareBasePct: 4,
    pericias: [{ skill: 'cadeados', level: 10 }, { skill: 'linguas', level: 15 }, { skill: 'arrombar', level: 10 }] },
  { id: 'mina', name: 'Mina Inundada', docsName: 'stg-mine', tier: 3, kind: 'aberta', text: 'Qualquer jogador entra; monstros mais fortes que nas zonas comuns.', rareBasePct: 4,
    pericias: [{ skill: 'nadar', level: 20 }, { skill: 'sobrevivencia', level: 20 }, { skill: 'malabarismo', level: 25 }] },
  { id: 'fortaleza', name: 'Fortaleza Rubra', docsName: 'stg-fort', tier: 4, kind: 'grupo', text: 'Chefe: a Senhora das Brasas. Derruba o conjunto Rubro.', rareBasePct: 4,
    pericias: [{ skill: 'arrombar', level: 35 }, { skill: 'malabarismo', level: 40 }, { skill: 'linguas', level: 35 }] },
];

/** Teste de perícia: 50% no nível mínimo, +1,5 ponto por nível acima, teto de 95%. Abaixo do mínimo, não testa. */
export const SKILL_CHECK_BASE = 50;
export const SKILL_CHECK_PER_LEVEL = 1.5;
export const SKILL_CHECK_CAP = 95;
/** Quantas perícias passaram no teste → multiplicador da chance de item raro. */
export const RARE_MULT = [1, 2, 3, 5];
