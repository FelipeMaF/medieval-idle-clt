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
  /** Ferramenta: quantas coletas aguenta até quebrar. */
  uses?: number;
  /** Nível exigido para equipar (da maior especialização, ou da habilidade da ferramenta). */
  levelReq?: number;
  /** Itens de dungeon: não podem ser vendidos à loja NPC. */
  noNpcSell?: boolean;
  /** Comida: efeito do buff. */
  food?: FoodEffect;
  /** Poção: % do HP máximo que cura. */
  healPct?: number;
  /** Variante de um recurso: serve onde a receita pede o item base (ex.: Lambari conta como peixe T1). */
  group?: string;
  /** Armadura ou arma de classe: dá bônus de dano à especialização (classe) dela. */
  classSet?: SpecId;
  /** Quanto de dano (%) a peça dá à classe dela. */
  classBonusPct?: number;
}

const NAMES = {
  ore: ['Pedra', 'Cobre', 'Ferro', 'Ouro', 'Mithril'],
  wood: ['Pinho', 'Carvalho', 'Freixo', 'Teixo', 'Árvore-anciã'],
  fish: ['Sardinha', 'Truta', 'Salmão', 'Atum', 'Peixe-lua'],
  bar: ['Bloco de pedra', 'Barra de cobre', 'Barra de ferro', 'Barra de ouro', 'Barra de mithril'],
  handle: ['Cabo de pinho', 'Cabo de carvalho', 'Cabo de freixo', 'Cabo de teixo', 'Cabo ancião'],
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

/**
 * Opções extras dentro de cada tier: abrem nestes níveis, entre o item base do tier e o do próximo,
 * e cada uma dá mais XP que a anterior.
 */
export const VARIANT_LEVELS = [[3, 6, 10], [19, 23, 27], [35, 40, 45], [55, 60, 65], [76, 83, 90]];
/**
 * XP de uma ação pelo nível exigido: os valores de `perTier` valem nos níveis 1, 15, 30, 50 e 70
 * (e ×1,8 no 100), e entre eles o XP cresce em progressão geométrica. Assim nível maior sempre dá mais XP.
 */
/** XP por ação = base × nível^0,8: cresce rápido nos níveis baixos e continua subindo até o 100. */
export const XP_LEVEL_POWER = 0.8;
export function levelXp(base: number, level: number): number {
  return Math.round(base * Math.pow(Math.max(1, level), XP_LEVEL_POWER));
}
export function xpForLevel(perTier: number[], level: number): number {
  const L = [1, 15, 30, 50, 70, 100], V = [...perTier, perTier[4] * 1.8];
  let i = 0;
  while (i < L.length - 2 && level >= L[i + 1]) i++;
  const f = Math.min(1, Math.max(0, (level - L[i]) / (L[i + 1] - L[i])));
  return Math.round(V[i] * Math.pow(V[i + 1] / V[i], f));
}
/** Agricultura já tem Milho e ervas entre os tiers, então os legumes extras ficam em níveis livres. */
const FARM_VARIANT_LEVELS = [[7, 9, 12], [22, 25, 28], [36, 43, 47], [56, 63, 67], [76, 84, 90]];
/** XP entre o base do tier (k = 0) e o base do próximo (k = 4), em progressão geométrica. */
function between(base: number[], next: number, i: number, k: number): number {
  const a = base[i], b = base[i + 1] ?? next;
  return Math.round(a * Math.pow(b / a, k / 4));
}
const VARIANT_NAMES: Record<'ore' | 'wood' | 'fish' | 'crop', string[][]> = {
  ore: [['Arenito', 'Calcário', 'Granito'], ['Malaquita', 'Azurita', 'Cobre nativo'], ['Hematita', 'Magnetita', 'Ferro meteórico'], ['Pepita de ouro', 'Veio de ouro', 'Ouro aluvial'], ['Mithril bruto', 'Veio de mithril', 'Mithril estelar']],
  wood: [['Bétula', 'Faia', 'Bordo'], ['Castanheira', 'Nogueira', 'Cerejeira'], ['Cedro', 'Mogno', 'Ébano'], ['Sequoia', 'Pau-ferro', 'Pau-brasil'], ['Árvore-prata', 'Árvore-espiral', 'Árvore-sol']],
  fish: [['Lambari', 'Tilápia', 'Bagre'], ['Carpa', 'Tucunaré', 'Dourado'], ['Robalo', 'Pescada', 'Badejo'], ['Garoupa', 'Marlim', 'Espadarte'], ['Peixe-dragão', 'Peixe-espectro', 'Leviatã-menor']],
  crop: [['Rabanete', 'Cebola', 'Beterraba'], ['Pimentão', 'Berinjela', 'Abobrinha'], ['Pepino-real', 'Mandioca', 'Inhame'], ['Pera-dourada', 'Uva-solar', 'Romã-de-fogo'], ['Fruta-cometa', 'Fruta-aurora', 'Fruta-astral']],
};
const VARIANT_ITEM_NAME: Record<keyof typeof VARIANT_NAMES, (n: string) => string> = {
  ore: (n) => n, wood: (n) => `Madeira de ${n}`, fish: (n) => n, crop: (n) => n,
};
/** Nome do grupo, para metas e receitas que aceitam qualquer variante. */
export const GROUP_NOUN: Record<string, string> = { ore: 'minérios', wood: 'madeiras', fish: 'peixes', crop: 'legumes', hide: 'couros', meat: 'carnes' };

export const ITEMS: Record<string, ItemDef> = {};
function item(def: Omit<ItemDef, 'kind'> & { kind?: ItemDef['kind'] }) {
  ITEMS[def.id] = { kind: 'recurso', ...def };
}
for (let t = 1; t <= 5; t++) {
  const i = t - 1, p = PRICE[i];
  item({ id: `ore_t${t}`, name: t === 1 ? 'Pedra' : `Minério de ${NAMES.ore[i]}`, docsName: `ore-pack@${t}.0`, tier: t, price: p });
  item({ id: `wood_t${t}`, name: `Madeira de ${NAMES.wood[i]}`, docsName: `timber-pack@${t}.0`, tier: t, price: p });
  item({ id: `fish_t${t}`, name: NAMES.fish[i], docsName: `stream-pack@${t}.0`, tier: t, price: p });
  // Três couros por tier, de animais diferentes; cada um vira peças diferentes na Forja.
  const tl = t === 1 ? '' : ` (T${t})`;
  item({ id: `hide_t${t}`, name: `Couro leve${tl}`, docsName: `hide-pack@${t}.0`, tier: t, price: p + 1 });
  item({ id: `hide_t${t}_fino`, name: `Couro fino${tl}`, docsName: `hide-fine@${t}.0`, tier: t, price: p + 1 });
  item({ id: `hide_t${t}_grosso`, name: `Couro grosso${tl}`, docsName: `hide-thick@${t}.0`, tier: t, price: p + 2 });
  item({ id: `meat_t${t}`, name: NAMES.meat[i], docsName: `raw-pack@${t}.0`, tier: t, price: p });
  item({ id: `crop_t${t}`, name: NAMES.crop[i], docsName: `seed-pack@${t}.0`, tier: t, price: p });
  item({ id: `grain_t${t}`, name: NAMES.grain[i], docsName: `grain-pack@${t}.0`, tier: t, price: p });
  item({ id: `herb_t${t}`, name: NAMES.herb[i], docsName: `leaf-pack@${t}.0`, tier: t, price: p + 1 });
  item({ id: `bar_t${t}`, name: NAMES.bar[i], docsName: `ore-build@${t}.0`, tier: t, price: p * 3 });
  item({ id: `plank_t${t}`, name: NAMES.plank[i], docsName: `timber-build@${t}.0`, tier: t, price: p * 3 });
  item({ id: `cabo_t${t}`, name: NAMES.handle[i], docsName: `grip-build@${t}.0`, tier: t, price: p * 2 });
  item({ id: `leather_t${t}`, name: `Couro curtido leve${tl}`, docsName: `hide-build@${t}.0`, tier: t, price: p * 3 + 2 });
  item({ id: `leather_t${t}_fino`, name: `Couro curtido fino${tl}`, docsName: `hide-fine-build@${t}.0`, tier: t, price: p * 3 + 2 });
  item({ id: `leather_t${t}_grosso`, name: `Couro curtido grosso${tl}`, docsName: `hide-thick-build@${t}.0`, tier: t, price: p * 3 + 5 });
  item({ id: `grilled_t${t}`, name: NAMES.grilled[i], docsName: `cfg-shield@${t}.0`, tier: t, price: p * 3, kind: 'comida', food: { kind: 'defesa', pct: 10 + 5 * i } });
  item({ id: `stew_t${t}`, name: NAMES.stew[i], docsName: `cfg-boost@${t}.0`, tier: t, price: p * 5, kind: 'comida', food: { kind: 'xp', pct: 10 + 5 * i } });
  item({ id: `potion_t${t}`, name: NAMES.potion[i], docsName: `gc-pack@${t}.0`, tier: t, price: p * 4, kind: 'pocao', healPct: 30 + 10 * i });
  for (const kind of Object.keys(VARIANT_NAMES) as (keyof typeof VARIANT_NAMES)[]) {
    VARIANT_NAMES[kind][i].forEach((n, k) => item({
      id: `${kind}_t${t}_${k + 2}`, name: VARIANT_ITEM_NAME[kind](n), docsName: `${({ ore: 'ore', wood: 'timber', fish: 'stream', crop: 'seed' })[kind]}-pack@${t}.${k + 1}`,
      tier: t, price: Math.round(p * (1 + 0.3 * (k + 1))), group: `${kind}_t${t}`,
    }));
  }
}

/** Item base que o item representa nas receitas e metas (ele mesmo, se não for variante). */
export function groupOf(id: string): string {
  return ITEMS[id]?.group ?? id;
}
/** O item base e as variantes, do mais barato ao mais caro (ordem em que as receitas gastam). */
export function groupMembers(base: string): string[] {
  return Object.values(ITEMS).filter((it) => it.id === base || it.group === base).sort((a, b) => a.price - b.price).map((it) => it.id);
}

// Fazenda e materiais de construção
item({ id: 'palha', name: 'Palha', docsName: 'fiber-pack@1.0', tier: 1, price: 1 });
// Fibra que a Agricultura libera; vira a linha da vara de pesca.
item({ id: 'linho', name: 'Linho', docsName: 'thread-pack@1.0', tier: 1, price: 3 });
item({ id: 'linha', name: 'Linha de linho', docsName: 'thread-build@1.0', tier: 1, price: 8 });
item({ id: 'tijolo', name: 'Tijolo', docsName: 'block-build@1.0', tier: 1, price: 8 });
item({ id: 'ovo', name: 'Ovo', docsName: 'shell-pack@1.0', tier: 1, price: 5 });
item({ id: 'omelete', name: 'Omelete', docsName: 'cfg-omni@1.0', tier: 1, price: 18, kind: 'comida', food: { kind: 'xp', pct: 12 } });

// ---------- Equipamentos e ferramentas ----------

export type ArmorSlot = 'capacete' | 'luvas' | 'peitoral' | 'botas';
export type GearSlot = ArmorSlot | 'arma' | `ferramenta_${GatherSkillId}`;
export const ARMOR_SLOTS: ArmorSlot[] = ['capacete', 'peitoral', 'luvas', 'botas'];
export const TOOL_SLOTS = (['mineracao', 'corte', 'pesca', 'agricultura'] as GatherSkillId[]).map((s) => `ferramenta_${s}` as GearSlot);
export const SLOT_NAMES: Record<string, { name: string; docs: string; icon: string }> = {
  capacete: { name: 'Capacete', docs: 'sec-head', icon: '⛑️' },
  peitoral: { name: 'Peitoral', docs: 'sec-core', icon: '🛡️' },
  luvas: { name: 'Luvas', docs: 'sec-grip', icon: '🧤' },
  botas: { name: 'Botas', docs: 'sec-base', icon: '🥾' },
  arma: { name: 'Arma', docs: 'sec-exec', icon: '⚔️' },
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

/**
 * Conjuntos básicos (T1) de cada classe. Mesmo vida e defesa da armadura T1;
 * cada peça vestida dá +CLASS_SET_BONUS_PCT % de dano à especialização do conjunto (4 peças = +10%).
 * Do T2 em diante a armadura ainda é genérica.
 */
export const CLASS_SET_BONUS_PCT = 2.5;
/** Arma da classe: +10% de dano na classe dela. Sem arma (ou com a de outra classe), caça com a arma básica. */
export const CLASS_WEAPON_BONUS_PCT = 10;
export const CLASS_WEAPONS: Record<SpecId, { name: string; docs: string }> = {
  guerreiro: { name: 'Espada de madeira', docs: 'exec-blade' },
  mago: { name: 'Cajado de pinho', docs: 'exec-arcane' },
  arqueiro: { name: 'Arco de pinho', docs: 'exec-range' },
  clerigo: { name: 'Cetro de noviço', docs: 'exec-light' },
};
const WEAPON_INPUTS: Record<SpecId, Record<string, number>> = {
  guerreiro: { plank_t1: 3, leather_t1: 1 },
  mago: { plank_t1: 4 },
  arqueiro: { plank_t1: 3, leather_t1_fino: 1 },
  clerigo: { plank_t1: 3, leather_t1: 1 },
};
export const CLASS_SET_NAMES: Record<SpecId, { set: string; docs: string; pieces: Record<ArmorSlot, string> }> = {
  guerreiro: { set: 'Conjunto do Guerreiro', docs: 'profile-blade', pieces: { capacete: 'Elmo de couro batido', peitoral: 'Cota acolchoada', luvas: 'Manoplas de couro', botas: 'Grevas de couro' } },
  mago: { set: 'Conjunto do Mago', docs: 'profile-arcane', pieces: { capacete: 'Chapéu de aprendiz', peitoral: 'Túnica de aprendiz', luvas: 'Luvas de pano', botas: 'Sandálias de aprendiz' } },
  arqueiro: { set: 'Conjunto do Arqueiro', docs: 'profile-range', pieces: { capacete: 'Capuz de caçador', peitoral: 'Colete de caçador', luvas: 'Braçadeiras de couro', botas: 'Botas de caçador' } },
  clerigo: { set: 'Conjunto do Clérigo', docs: 'profile-light', pieces: { capacete: 'Tiara de noviço', peitoral: 'Hábito de noviço', luvas: 'Luvas de noviço', botas: 'Sapatos de noviço' } },
};
/** Armaduras T1 antigas (genéricas) viraram o conjunto do Guerreiro. */
export const LEGACY_ITEM_IDS: Record<string, string> = { capacete_t1: 'capacete_guerreiro_t1', peitoral_t1: 'peitoral_guerreiro_t1', luvas_t1: 'luvas_guerreiro_t1', botas_t1: 'botas_guerreiro_t1' };
/** Ferramentas: a T1 é de pedra; cada tier usa o minério refinado e o cabo do próprio tier. */
export const TOOL_MATERIAL = ['Pedra', 'Cobre', 'Ferro', 'Ouro', 'Mithril'];
/** Durabilidade: quantas coletas cada tier de ferramenta aguenta. A de pedra é a que menos dura. */
export const TOOL_USES = [500, 1200, 2500, 4500, 8000];
/** Só estas coletas saem sem ferramenta (com um pedaço de pau). As outras abrem quando a ferramenta é equipada. */
export const HAND_SKILLS: GatherSkillId[] = ['mineracao', 'corte'];
/**
 * Tier de ferramenta que um recurso pede. O recurso de tier N abre com a ferramenta do tier anterior:
 * é com a picareta de pedra que se tira o cobre da picareta de cobre. No T1, pau serve em madeira e pedra (0).
 */
export function toolTierFor(skill: GatherSkillId, tier: number): number {
  return Math.max(HAND_SKILLS.includes(skill) ? 0 : 1, tier - 1);
}
/** Ferramenta acima do tier do recurso: −6% no tempo por tier de diferença. */
export const TOOL_SPEED_PER_TIER = 6;
/** Com o pedaço de pau (sem ferramenta), só madeira e pedra T1, com o dobro do tempo. */
export const HAND_TIME_FACTOR = 2;
/** Redução de dano máxima somando armadura e comida. */
export const MAX_DEFENSE = 75;

// ---------- Coleta ----------

for (let t = 1; t <= 5; t++) {
  const i = t - 1;
  const lvl = [0, 15, 30, 50, 70][i];
  for (const slot of ARMOR_SLOTS) {
    const st = ARMOR_STATS[slot];
    if (t === 1) {
      for (const spec of SPECS) {
        item({ id: `${slot}_${spec}_t1`, name: CLASS_SET_NAMES[spec].pieces[slot], docsName: `${SLOT_NAMES[slot].docs}-${CLASS_SET_NAMES[spec].docs}@1.0`, tier: 1, kind: 'equipamento',
          slot, hp: st.hp, defense: st.def, levelReq: lvl, price: PRICE[i] * 10, classSet: spec, classBonusPct: CLASS_SET_BONUS_PCT });
      }
      continue;
    }
    item({ id: `${slot}_t${t}`, name: `${SLOT_NAMES[slot].name} ${MATERIAL[i]}`, docsName: `${SLOT_NAMES[slot].docs}@${t}.0`, tier: t, kind: 'equipamento',
      slot, hp: st.hp * t, defense: st.def * t, levelReq: lvl, price: PRICE[i] * 10 });
  }
  for (const skill of ['mineracao', 'corte', 'pesca', 'agricultura'] as GatherSkillId[]) {
    const slot = `ferramenta_${skill}` as GearSlot;
    item({ id: `${slot}_t${t}`, name: skill === 'pesca' ? (t === 1 ? 'Vara de pesca simples' : `Vara de pesca com anzol de ${TOOL_MATERIAL[i]}`) : `${SLOT_NAMES[slot].name} de ${TOOL_MATERIAL[i]}`, docsName: `${SLOT_NAMES[slot].docs}@${t}.0`, tier: t, kind: 'ferramenta',
      slot, toolFor: skill, uses: TOOL_USES[i], levelReq: lvl, price: PRICE[i] * 8 });
  }
}
for (const spec of SPECS) {
  item({ id: `arma_${spec}_t1`, name: CLASS_WEAPONS[spec].name, docsName: `sec-exec-${CLASS_WEAPONS[spec].docs}@1.0`, tier: 1, kind: 'equipamento',
    slot: 'arma', levelReq: 0, price: PRICE[0] * 10, classSet: spec, classBonusPct: CLASS_WEAPON_BONUS_PCT });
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
  /** Itens que vêm junto em cada coleta (ex.: palha ao colher grãos). */
  extra?: Record<string, number>;
}

const TIER_LEVEL = [0, 15, 30, 50, 70];
const GATHER_XP = [10, 25, 55, 110, 200];
const GATHER_MS = [3000, 3500, 4000, 4500, 5000];

const GATHER_LINES: { skill: GatherSkillId; verb: string; names: string[]; item: string; levels: number[]; extra?: Record<string, number> }[] = [
  { skill: 'mineracao', verb: 'Minerar', names: NAMES.ore, item: 'ore', levels: TIER_LEVEL },
  { skill: 'corte', verb: 'Cortar', names: NAMES.wood, item: 'wood', levels: TIER_LEVEL },
  { skill: 'pesca', verb: 'Pescar', names: NAMES.fish, item: 'fish', levels: TIER_LEVEL },
  { skill: 'agricultura', verb: 'Colher', names: NAMES.crop, item: 'crop', levels: TIER_LEVEL },
  { skill: 'agricultura', verb: 'Colher', names: NAMES.grain, item: 'grain', levels: [3, 18, 33, 53, 73], extra: { palha: 1 } },
  { skill: 'agricultura', verb: 'Colher', names: NAMES.herb, item: 'herb', levels: [5, 20, 40, 60, 80] },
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
      ...(line.extra ? { extra: line.extra } : {}),
    });
    const names = VARIANT_NAMES[line.item as keyof typeof VARIANT_NAMES];
    if (names) {
      names[t - 1].forEach((n, k) => GATHER_ACTIONS.push({
        id: `${line.skill}_${line.item}_t${t}_${k + 2}`,
        skill: line.skill,
        name: `${line.verb} ${n}`,
        docsName: `${SKILLS[line.skill].docsName}/${line.item}-t${t}.${k + 1}`,
        tier: t,
        levelReq: (line.skill === 'agricultura' ? FARM_VARIANT_LEVELS : VARIANT_LEVELS)[t - 1][k],
        xp: between(GATHER_XP, 360, t - 1, k + 1),
        baseMs: GATHER_MS[t - 1] + 250 * (k + 1),
        item: `${line.item}_t${t}_${k + 2}`,
        }));
    }
  }
}
GATHER_ACTIONS.push({
  id: 'agricultura_linho_t1', skill: 'agricultura', name: 'Colher Linho', docsName: `${SKILLS.agricultura.docsName}/thread-t1`,
  tier: 1, levelReq: 5, xp: 0, baseMs: GATHER_MS[0], item: 'linho',
});
GATHER_ACTIONS.sort((a, b) => a.levelReq - b.levelReq);
for (const a of GATHER_ACTIONS) a.xp = levelXp(10, a.levelReq);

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
    { id: `ensopado_t${t}`, skill: 'culinaria', name: NAMES.stew[i], docsName: `mod-compile/boost-t${t}`, tier: t, levelReq: [8, 21, 37, 57, 78][i], xp: [18, 40, 85, 170, 300][i], baseMs: 4000, inputs: { [`meat_t${t}`]: 1, [`crop_t${t}`]: 1 }, output: `stew_t${t}` },
    { id: `pocao_t${t}`, skill: 'alquimia', name: NAMES.potion[i], docsName: `mod-synth/gc-t${t}`, tier: t, levelReq: TIER_LEVEL[i], xp: [15, 35, 75, 150, 270][i], baseMs: 4000, inputs: { [`herb_t${t}`]: 2 }, output: `potion_t${t}` },
  );
}
// Forja: primeiro refina (bruto → refinado, 2 para 1), depois faz ferramentas e armaduras com o refinado.
const ARMOR_BAR: Record<ArmorSlot, number> = { capacete: 2, peitoral: 4, luvas: 1, botas: 2 };
const ARMOR_LEATHER: Record<ArmorSlot, number> = { capacete: 1, peitoral: 2, luvas: 2, botas: 2 };
const ARMOR_HIDE: Record<ArmorSlot, '' | '_fino' | '_grosso'> = { capacete: '_grosso', peitoral: '', luvas: '_fino', botas: '' };
for (let t = 1; t <= 5; t++) {
  const i = t - 1;
  const refine = { skill: 'forja' as const, tier: t, levelReq: TIER_LEVEL[i], xp: [8, 20, 45, 90, 160][i], baseMs: 3000 };
  RECIPES.push(
    { ...refine, id: `refinar_bar_t${t}`, name: NAMES.bar[i], docsName: `mod-forge/ore-build-t${t}`, inputs: { [`ore_t${t}`]: 2 }, output: `bar_t${t}` },
    { ...refine, skill: 'serraria', id: `refinar_plank_t${t}`, name: NAMES.plank[i], docsName: `mod-shape/timber-build-t${t}`, inputs: { [`wood_t${t}`]: 2 }, output: `plank_t${t}` },
    { ...refine, skill: 'serraria', id: `fazer_cabo_t${t}`, name: NAMES.handle[i], docsName: `mod-shape/grip-build-t${t}`, inputs: { [`wood_t${t}`]: 2 }, output: `cabo_t${t}` },
    ...(['', '_fino', '_grosso'] as const).map((v) => ({ ...refine, id: `refinar_leather_t${t}${v}`, name: ITEMS[`leather_t${t}${v}`].name, docsName: `mod-forge/hide${v ? (v === '_fino' ? '-fine' : '-thick') : ''}-build-t${t}`, inputs: { [`hide_t${t}${v}`]: 2 }, output: `leather_t${t}${v}` })),
  );
  const base = { skill: 'forja' as const, tier: t, levelReq: TIER_LEVEL[i], xp: [20, 50, 110, 220, 400][i], baseMs: 6000 };
  for (const slot of TOOL_SLOTS) {
    const out = `${slot}_t${t}`;
    // Vara: dois cabos e linha (o anzol de metal entra na T2). As outras: a cabeça de minério e o cabo.
    const inputs: Record<string, number> = slot === 'ferramenta_pesca'
      ? { [`cabo_t${t}`]: 2, linha: 2 * t, ...(t > 1 ? { [`bar_t${t}`]: 1 } : {}) }
      : { [`bar_t${t}`]: 2, [`cabo_t${t}`]: 1 };
    RECIPES.push({ ...base, id: `forjar_${out}`, name: ITEMS[out].name, docsName: `mod-forge/${SLOT_NAMES[slot].docs}-t${t}`, inputs, output: out });
  }
  for (const slot of ARMOR_SLOTS) {
    // Couro de cada peça: luvas com o fino, capacete com o grosso, peitoral e botas com o leve.
    const lt = `leather_t${t}${ARMOR_HIDE[slot]}`;
    if (t === 1 && slot === 'capacete') {
      for (const spec of SPECS) {
        const out = `arma_${spec}_t1`;
        RECIPES.push({ ...base, id: `forjar_${out}`, name: ITEMS[out].name, docsName: `mod-forge/${CLASS_WEAPONS[spec].docs}-t1`, inputs: WEAPON_INPUTS[spec], output: out });
      }
    }
    if (t === 1) {
      for (const spec of SPECS) {
        const out = `${slot}_${spec}_t1`;
        RECIPES.push({ ...base, id: `forjar_${out}`, name: ITEMS[out].name, docsName: `mod-forge/${SLOT_NAMES[slot].docs}-${CLASS_SET_NAMES[spec].docs}-t1`, inputs: { [lt]: ARMOR_BAR[slot] + 1 }, output: out });
      }
      continue;
    }
    const out = `${slot}_t${t}`;
    const inputs = { [`bar_t${t}`]: ARMOR_BAR[slot], [lt]: ARMOR_LEATHER[slot] };
    RECIPES.push({ ...base, id: `forjar_${out}`, name: ITEMS[out].name, docsName: `mod-forge/${SLOT_NAMES[slot].docs}-t${t}`, inputs, output: out });
  }
}
RECIPES.push(
  { id: 'linha', skill: 'forja', name: 'Linha de linho', docsName: 'mod-forge/thread', tier: 1, levelReq: 0, xp: 12, baseMs: 3000, inputs: { linho: 2 }, output: 'linha' },
  { id: 'tijolo', skill: 'forja', name: 'Tijolo', docsName: 'mod-forge/block', tier: 1, levelReq: 5, xp: 15, baseMs: 4000, inputs: { ore_t1: 3 }, output: 'tijolo' },
  { id: 'omelete', skill: 'culinaria', name: 'Omelete', docsName: 'mod-compile/omni', tier: 1, levelReq: 12, xp: 25, baseMs: 3000, inputs: { ovo: 2, crop_t1: 1 }, output: 'omelete' },
);

// Opções extras de produção dentro de cada tier (mesmos níveis das variantes de coleta).
// As receitas pedem o item base, e qualquer variante dele serve.
const GOODS: Record<CraftSkillId, string[][]> = {
  serraria: [['Estaca de pinho', 'Caixote de pinho', 'Barril de pinho'], ['Estaca de carvalho', 'Caixote de carvalho', 'Barril de carvalho'], ['Estaca de freixo', 'Baú de freixo', 'Barril de freixo'], ['Arco de teixo', 'Baú de teixo', 'Barril de teixo'], ['Cajado ancião', 'Baú ancião', 'Barril ancião']],
  forja: [['Pedra de amolar', 'Pilão de pedra', 'Mó de moinho'], ['Pregos de cobre', 'Panela de cobre', 'Sino de cobre'], ['Ferradura', 'Corrente de ferro', 'Grade de ferro'], ['Anel de ouro', 'Cálice de ouro', 'Coroa de ouro'], ['Fivela de mithril', 'Elmo cerimonial', 'Estatueta de mithril']],
  culinaria: [['Caldo de peixe', 'Ensopado com batata', 'Torta de peixe'], ['Caldeirada', 'Assado com cenoura', 'Torta de javali'], ['Salmão com abóbora', 'Pernil de urso', 'Torta de abóbora'], ['Moqueca dourada', 'Espeto de wyvern', 'Banquete do mar'], ['Sopa estelar', 'Assado de quimera', 'Festim lunar']],
  alquimia: [['Tônico menor', 'Bálsamo menor', 'Concentrado menor'], ['Tônico', 'Bálsamo', 'Concentrado'], ['Tônico maior', 'Bálsamo maior', 'Concentrado maior'], ['Tônico superior', 'Bálsamo superior', 'Concentrado superior'], ['Tônico supremo', 'Bálsamo supremo', 'Concentrado supremo']],
};
const REFINE_XP = [8, 20, 45, 90, 160];
const COOK_XP = [12, 30, 65, 130, 240];
const BREW_XP = [15, 35, 75, 150, 270];
const GOODS_DOCS: Record<CraftSkillId, string> = { serraria: 'mod-shape/kit', forja: 'mod-forge/kit', culinaria: 'mod-compile/cfg', alquimia: 'mod-synth/gc' };
for (let t = 1; t <= 5; t++) {
  const i = t - 1, p = PRICE[i];
  for (const skill of Object.keys(GOODS) as CraftSkillId[]) {
    GOODS[skill][i].forEach((name, k) => {
      const id = `${skill}_bem_t${t}_${k + 1}`;
      const inputs: Record<string, number> =
        skill === 'serraria' ? [{ [`wood_t${t}`]: 3 }, { [`plank_t${t}`]: 2 }, { [`plank_t${t}`]: 3, [`bar_t${t}`]: 1 }][k]
        : skill === 'forja' ? [{ [`bar_t${t}`]: 2 }, { [`bar_t${t}`]: 3 }, { [`bar_t${t}`]: 4, [`plank_t${t}`]: 1 }][k]
        : skill === 'culinaria' ? [{ [`fish_t${t}`]: 1, [`crop_t${t}`]: 1 }, { [`meat_t${t}`]: 1, [`crop_t${t}`]: 2 }, { [`fish_t${t}`]: 2, [`grain_t${t}`]: 1, [`crop_t${t}`]: 1 }][k]
        : [{ [`herb_t${t}`]: 3 }, { [`herb_t${t}`]: 3, [`crop_t${t}`]: 1 }, { [`herb_t${t}`]: 5 }][k];
      const xpBase = skill === 'culinaria' ? COOK_XP : skill === 'alquimia' ? BREW_XP : REFINE_XP;
      const value = Object.entries(inputs).reduce((n, [it, q]) => n + (ITEMS[it]?.price ?? p) * q, 0);
      const extra = skill === 'culinaria'
        ? { kind: 'comida' as const, food: { kind: k === 1 ? 'xp' as const : 'defesa' as const, pct: 10 + 5 * i + 3 * (k + 1) } }
        : skill === 'alquimia' ? { kind: 'pocao' as const, healPct: 30 + 10 * i + 5 * (k + 1) } : {};
      item({ id, name, docsName: `${GOODS_DOCS[skill].split('/')[1]}-${t}.${k + 1}`, tier: t, price: Math.round(value * 1.4), ...extra });
      RECIPES.push({
        id: `fazer_${id}`, skill, name, docsName: `${GOODS_DOCS[skill]}-t${t}.${k + 1}`, tier: t,
        levelReq: VARIANT_LEVELS[i][k],
        xp: between(xpBase, xpBase[4] * 1.8, i, k + 1), baseMs: 3500 + 500 * k, inputs, output: id,
      });
    });
  }
}
RECIPES.sort((a, b) => a.levelReq - b.levelReq);
// XP de produção segue só o nível exigido: quanto mais alto o nível, mais XP (mesmo nível, mesmo XP).
const CRAFT_XP: Record<CraftSkillId, number[]> = { serraria: [12, 30, 65, 130, 240], forja: [12, 30, 65, 130, 240], culinaria: [12, 30, 65, 130, 240], alquimia: [15, 35, 75, 150, 270] };
for (const r of RECIPES) r.xp = levelXp(CRAFT_XP[r.skill][0], r.levelReq);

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
  /** Monstros extras do tier contam, nas missões, como a zona base. */
  group?: string;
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

const MONSTERS = [['Raposa', 'Lobo cinzento', 'Lobo alfa'], ['Javali selvagem', 'Javali de presas', 'Javali-rei'], ['Urso pardo', 'Urso das cavernas', 'Urso ancestral'], ['Wyvern jovem', 'Wyvern de fogo', 'Wyvern-rainha'], ['Quimera menor', 'Quimera de duas cabeças', 'Quimera ancestral']];
const KILL_XP = [15, 45, 110, 260, 520];
for (const z of [...HUNT_ZONES]) {
  const i = z.tier - 1;
  MONSTERS[i].forEach((m, k) => {
    const lvl = VARIANT_LEVELS[i][k];
    const f = Math.pow(1.25, k + 1);
    HUNT_ZONES.push({
      ...z, id: `${z.id}_${k + 2}`, name: `${z.name}: ${m}`, docsName: `${z.docsName}-${k + 2}`, recommendedLevel: lvl,
      xpPerKill: between(KILL_XP, 1000, i, k + 1), baseKillMs: z.baseKillMs + 500 * (k + 1),
      damage: Math.round((HP_BASE + HP_PER_SPEC_LEVEL * lvl) * 0.025 * 10) / 10,
      silver: [Math.round(z.silver[0] * f), Math.round(z.silver[1] * f)], hideItem: `hide_t${z.tier}${['_fino', '', '_grosso'][k]}`, hideChance: 0.6 + 0.05 * (k + 1), meatChance: 0.5 + 0.05 * (k + 1), group: z.id,
    });
  });
}
HUNT_ZONES.sort((a, b) => a.recommendedLevel - b.recommendedLevel);
for (const z of HUNT_ZONES) z.xpPerKill = levelXp(15, z.recommendedLevel);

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
const TRAIN_LEVEL = [0, 20, 40];
const TRAIN_XP = [100, 280, 650];
/** Treinos extras dentro de cada tier de perícia. */
const TRAIN_EXTRA: Record<PericiaId, string[][]> = {
  arrombar: [['Forçar baú velho', 'Arrombar janela'], ['Forçar porta reforçada', 'Derrubar barricada'], ['Forçar porta de masmorra', 'Arrombar cofre real']],
  cadeados: [['Abrir trinco enferrujado', 'Abrir cadeado de baú'], ['Abrir fechadura de cela', 'Abrir fechadura com armadilha'], ['Abrir cofre de guilda', 'Abrir selo arcano']],
  nadar: [['Nadar contra a correnteza', 'Prender a respiração'], ['Nadar com armadura leve', 'Atravessar corredeiras'], ['Mergulhar no mar aberto', 'Nadar no lago gelado']],
  linguas: [['Ler mapas antigos', 'Copiar runas simples'], ['Traduzir cartas élficas', 'Ler tomos anões'], ['Decifrar idioma dracônico', 'Ler grimório proibido']],
  malabarismo: [['Malabares com três bolas', 'Andar sobre barris'], ['Equilíbrio em telhados', 'Malabares com facas'], ['Saltar sobre armadilhas', 'Dançar na lâmina']],
  sobrevivencia: [['Caçar com armadilha', 'Fazer fogo sem pederneira'], ['Construir abrigo', 'Achar comida na floresta'], ['Sobreviver no pântano', 'Atravessar a tundra']],
};
const TRAIN_EXTRA_LEVEL = [[7, 13], [27, 33], [50, 60]];

export const TRAIN_ACTIONS: TrainAction[] = PERICIAS.flatMap((p) => TRAIN_NAMES[p].flatMap((name, i) => [{
  id: `${p}_t${i + 1}`, skill: p, name, docsName: `${SKILLS[p].docsName}/run-t${i + 1}`, tier: i + 1,
  levelReq: TRAIN_LEVEL[i], xp: TRAIN_XP[i], baseMs: [4000, 5000, 6000][i], stamina: [4, 5, 6][i],
}, ...TRAIN_EXTRA[p][i].map((n, k) => ({
  id: `${p}_t${i + 1}_${k + 2}`, skill: p, name: n, docsName: `${SKILLS[p].docsName}/run-t${i + 1}.${k + 1}`, tier: i + 1,
  levelReq: TRAIN_EXTRA_LEVEL[i][k], xp: Math.round(TRAIN_XP[i] * Math.pow((TRAIN_XP[i + 1] ?? 1400) / TRAIN_XP[i], (k + 1) / 3)),
  baseMs: [4000, 5000, 6000][i] + 300 * (k + 1), stamina: [4, 5, 6][i],
}))]));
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
