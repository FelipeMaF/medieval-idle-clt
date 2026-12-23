import { groupOf, groupMembers,
  ACTION_BY_ID, BAG_CAPACITY, LEGACY_ITEM_IDS, BUILDING_BY_ID, RARE_MULT, SKILL_CHECK_BASE, SKILL_CHECK_CAP, SKILL_CHECK_PER_LEVEL, STAMINA_MAX, STAMINA_REGEN_FULL_MS, TRAIN_BY_ID, type DungeonDef, HAND_TIME_FACTOR, DEFAULT_AUTO_POTION_PCT, FOOD_BUFF_MS, HP_BASE, HP_PER_SPEC_LEVEL, HP_REGEN_FULL_MS,
  ITEMS, toolTierFor, MAX_DEFENSE, MAX_LEVEL, OFFLINE_CAP_MS, RECIPE_BY_ID, SKILLS, SPECS, TOOL_SPEED_PER_TIER, ZONE_BY_ID,
  type GatherAction, type GatherSkillId, type HuntZone, type Recipe, type SkillId, type SpecId,
} from './data.ts';
import { marketListings } from './market.ts';
import { MAIN_QUESTS, MAIN_QUESTS_VERSION, dailyQuests, dayIndex, goalTarget, mainIndexFromV1, mainIndexFromV2, MAIN_IDS_V2, type QuestDef } from './quests.ts';
import type { Hero } from './hero.ts';

// ---------- XP e níveis ----------

/** XP para ir do nível L ao L+1. */
/** Escala da curva de XP: XP para passar do nível L = XP_CURVE × L^1,75. */
export const XP_CURVE = 20;

export function xpToNext(level: number): number {
  // 13/12: metade do XP de antes (40 → 20) para o protótipo andar mais rápido; os tempos de ação não mudaram.
  // Tudo começa no nível 0; do 0 ao 1 custa o mesmo que do 1 ao 2.
  return Math.round(XP_CURVE * Math.pow(Math.max(1, level), 1.75));
}

const XP_TABLE: number[] = (() => {
  const t = [0]; // t[L] = XP total para estar no nível L
  for (let l = 0; l < MAX_LEVEL; l++) t.push(t[l] + xpToNext(l));
  return t;
})();

export function totalXpForLevel(level: number): number {
  return XP_TABLE[Math.min(Math.max(level, 0), MAX_LEVEL)];
}

export function levelFromXp(xp: number): number {
  let lo = 0, hi = MAX_LEVEL;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (XP_TABLE[mid] <= xp) lo = mid; else hi = mid - 1;
  }
  return lo;
}

export interface LevelProgress { level: number; xpInLevel: number; xpNeeded: number; fraction: number }

export function levelProgress(xp: number): LevelProgress {
  const level = levelFromXp(xp);
  if (level >= MAX_LEVEL) return { level, xpInLevel: 0, xpNeeded: 0, fraction: 1 };
  const xpInLevel = xp - XP_TABLE[level];
  const xpNeeded = xpToNext(level);
  return { level, xpInLevel, xpNeeded, fraction: xpInLevel / xpNeeded };
}

// ---------- Estado ----------

export type Activity =
  | { kind: 'gather'; actionId: string; progressMs: number }
  | { kind: 'craft'; recipeId: string; progressMs: number; /** Quantas ainda faltam fazer; sem valor = até acabar o material. */ remaining?: number }
  | { kind: 'hunt'; zoneId: string; spec: SpecId; progressMs: number }
  | { kind: 'train'; actionId: string; progressMs: number };

export type StopReason = 'hp' | 'ingredientes' | 'ferramenta' | 'concluido' | 'stamina';

export interface GameState {
  version: 1;
  /** Save já no esquema com nível 0 (13/12). Saves antigos ganham o XP do nível 1 para não perder nível. */
  lvl0?: boolean;
  createdAt: number;
  /** Momento até onde o estado já foi calculado. */
  lastUpdate: number;
  rng: number;
  silver: number;
  xp: Record<SkillId, number>;
  inventory: Record<string, number>;
  activity: Activity | null;
  /** HP atual do herói. */
  hp: number;
  /** Quadradinhos de consumível: guardam qual item usar; a quantidade é a do inventário. */
  slots: { food: string | null; potion: string | null };
  /** Usa a poção sozinho quando o HP fica abaixo desta % (0 desliga). */
  autoPotionPct: number;
  /** Buff da comida em uso; o tempo só corre durante a caçada. */
  buff: { itemId: string; remainingMs: number } | null;
  /** Por que a última atividade parou sozinha (para avisar o jogador). */
  lastStop: StopReason | null;
  /** Equipado: slot → item. Itens equipados saem do inventário. */
  gear: Record<string, string | null>;
  /** Desgaste: ferramenta → coletas já feitas com a unidade em uso. Tirar e pôr de volta não conserta. */
  wear: Record<string, number>;
  /** Última ferramenta que quebrou sem reserva na mochila (some ao equipar outra). */
  broken: string | null;
  /** Anúncios do mercado já comprados (ids da hora atual). */
  bought: string[];
  /** Missões: índice da principal atual e contadores; diárias do dia `day`. */
  quests: { main: number; mainProgress: number; day: number; daily: Record<string, number>; claimed: string[]; /** Versão da lista principal (sem valor = 1). */ v?: number };
  /** Fazenda: construções erguidas (id → animais, tempo acumulado e se faltou ração). */
  farm: Record<string, FarmState>;
  /** Stamina: gasta no treino de perícias, volta com o tempo. */
  stamina: number;
  /** Personagem dono deste save (nome, raça e aparência). Saves antigos não têm. */
  hero?: Hero;
}

export interface FarmState { animals: number; progressMs: number; hungry: boolean }

export function newGame(now: number, seed = (now ^ 0x9e3779b9) >>> 0): GameState {
  const s = { version: 1, lvl0: true, createdAt: now, lastUpdate: now, rng: seed >>> 0, silver: 0, inventory: {}, activity: null } as unknown as GameState;
  return normalize(s);
}

/** Completa saves antigos com os campos novos (o servidor e o aparelho podem ter saves de versões anteriores). */
export function normalize(s: GameState): GameState {
  s.xp ??= {} as Record<SkillId, number>;
  for (const id of Object.keys(SKILLS) as SkillId[]) s.xp[id] ??= 0;
  if (!s.lvl0) {
    for (const id of Object.keys(SKILLS) as SkillId[]) if (s.xp[id] > 0) s.xp[id] += xpToNext(0);
    s.lvl0 = true;
  }
  s.slots ??= { food: null, potion: null };
  s.autoPotionPct ??= DEFAULT_AUTO_POTION_PCT;
  s.buff ??= null;
  s.lastStop ??= null;
  s.bought ??= [];
  s.quests ??= { main: 0, mainProgress: 0, day: dayIndex(s.lastUpdate), daily: {}, claimed: [], v: MAIN_QUESTS_VERSION };
  s.farm ??= {};
  s.stamina ??= STAMINA_MAX;
  s.gear ??= {}; // o herói começa sem nada: coleta madeira e pedra com um pau e forja as primeiras ferramentas
  s.wear ??= {};
  s.broken ??= null;
  if ((s.quests.v ?? 1) < 2) s.quests = { ...s.quests, main: mainIndexFromV1(s.quests.main), v: 2 };
  if (s.quests.v! < 3) {
    const main = mainIndexFromV2(s.quests.main, !!s.gear.ferramenta_pesca);
    // a contagem só continua se a missão ainda for a mesma, com a mesma meta
    const same = MAIN_QUESTS[main]?.id === MAIN_IDS_V2[s.quests.main] && MAIN_QUESTS[main]?.id !== 'm02';
    s.quests = { ...s.quests, main, mainProgress: same ? s.quests.mainProgress : 0, v: 3 };
  }
  // armaduras T1 genéricas antigas viraram o conjunto do Guerreiro
  for (const [oldId, newId] of Object.entries(LEGACY_ITEM_IDS)) {
    if (s.inventory[oldId]) { s.inventory[newId] = (s.inventory[newId] ?? 0) + s.inventory[oldId]; delete s.inventory[oldId]; }
    for (const slot of Object.keys(s.gear)) if (s.gear[slot] === oldId) s.gear[slot] = newId;
    if (s.activity?.kind === 'craft' && s.activity.recipeId === `forjar_${oldId}`) s.activity.recipeId = `forjar_${newId}`;
  }
  s.hp ??= maxHp(s);
  const a = s.activity;
  if (a && ((a.kind === 'gather' && !ACTION_BY_ID[a.actionId]) || (a.kind === 'craft' && !RECIPE_BY_ID[a.recipeId]) || (a.kind === 'hunt' && !ZONE_BY_ID[a.zoneId]) || (a.kind === 'train' && !TRAIN_BY_ID[a.actionId]))) {
    s.activity = null;
  }
  return s;
}

export function skillLevel(s: GameState, id: SkillId): number {
  return levelFromXp(s.xp[id] ?? 0);
}

export function totalLevel(s: GameState): number {
  return (Object.keys(SKILLS) as SkillId[]).reduce((sum, id) => sum + skillLevel(s, id), 0);
}

export function bagCount(s: GameState): number {
  return Object.values(s.inventory).reduce((a, b) => a + b, 0);
}

export function isUnlocked(s: GameState, id: SkillId): boolean {
  const u = SKILLS[id].unlock;
  return !u || skillLevel(s, u.skill) >= u.level;
}

export function bestSpecLevel(s: GameState): number {
  return Math.max(...SPECS.map((id) => levelFromXp(s.xp?.[id] ?? 0)));
}

function equipped(s: GameState) {
  return Object.values(s.gear ?? {}).filter((id): id is string => !!id && !!ITEMS[id]).map((id) => ITEMS[id]);
}

/** HP máximo: cresce com a maior especialização e com a armadura. */
export function maxHp(s: GameState): number {
  return HP_BASE + HP_PER_SPEC_LEVEL * bestSpecLevel(s) + equipped(s).reduce((t, i) => t + (i.hp ?? 0), 0);
}

/** % de redução de dano da armadura. */
export function armorDefense(s: GameState): number {
  return equipped(s).reduce((t, i) => t + (i.defense ?? 0), 0);
}

/** Redução de dano total (armadura + comida), com teto. */
export function totalDefense(s: GameState): number {
  return Math.min(MAX_DEFENSE, armorDefense(s) + buffPct(s, 'defesa'));
}

export function toolTier(s: GameState, skill: GatherSkillId): number {
  const id = s.gear?.[`ferramenta_${skill}`];
  return id ? ITEMS[id]?.tier ?? 0 : 0;
}

/** Coletas que a ferramenta ainda aguenta (a unidade em uso; as outras da mochila estão novas). */
export function toolUsesLeft(s: GameState, itemId: string): number {
  return Math.max(0, (ITEMS[itemId]?.uses ?? 0) - (s.wear?.[itemId] ?? 0));
}

/** Preço de venda à loja: a última unidade de uma ferramenta gasta vale na proporção do que resta dela. */
export function sellValue(s: GameState, itemId: string, qty: number): number {
  const it = ITEMS[itemId];
  const lastWorn = !!it.uses && !!s.wear?.[itemId] && qty >= (s.inventory[itemId] ?? 0) && !Object.values(s.gear).includes(itemId);
  return lastWorn ? (qty - 1) * it.price + Math.floor((it.price * toolUsesLeft(s, itemId)) / it.uses!) : qty * it.price;
}

/** Desgasta a ferramenta em uso. Se quebrar, pega a reserva da mochila (a igual primeiro, depois a melhor que der para usar). */
function wearTool(s: GameState, r: Report, skill: GatherSkillId) {
  const slot = `ferramenta_${skill}`;
  const id = s.gear[slot];
  if (!id || !ITEMS[id]?.uses) return;
  s.wear[id] = (s.wear[id] ?? 0) + 1;
  if (s.wear[id] < ITEMS[id].uses!) return;
  delete s.wear[id];
  r.broken[id] = (r.broken[id] ?? 0) + 1;
  const spare = Object.keys(s.inventory)
    .filter((x) => s.inventory[x] > 0 && ITEMS[x]?.slot === slot && canEquipLevel(s, x))
    .sort((a, b) => Number(b === id) - Number(a === id) || ITEMS[b].tier - ITEMS[a].tier)[0];
  s.gear[slot] = spare ?? null;
  if (spare) {
    s.inventory[spare] -= 1;
    if (s.inventory[spare] <= 0) delete s.inventory[spare];
  } else s.broken = id;
}

/** Nível exigido para equipar: armadura usa a maior especialização; ferramenta, a habilidade dela. */
export function canEquipLevel(s: GameState, itemId: string): boolean {
  const it = ITEMS[itemId];
  if (!it) return false;
  const lvl = it.toolFor ? skillLevel(s, it.toolFor) : bestSpecLevel(s);
  return lvl >= (it.levelReq ?? 1);
}

// ---------- Aleatoriedade determinística (igual no cliente e no servidor) ----------

function nextRandom(s: GameState): number {
  // mulberry32
  let t = (s.rng = (s.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---------- Fórmulas ----------

/** Tempo por ação: −0,5% por nível acima do exigido, até metade do tempo base. */
export function gatherDurationMs(a: { baseMs: number; levelReq: number }, level: number): number {
  const factor = Math.min(1, Math.max(0.5, 1 - 0.005 * (level - a.levelReq)));
  return Math.round(a.baseMs * factor);
}

/** Tempo por abate: −1% por nível acima do recomendado (até 50%), +4% por nível abaixo (até 3×). */
export function killDurationMs(z: HuntZone, specLevel: number, bonusPct = 0): number {
  const diff = specLevel - z.recommendedLevel;
  const factor = diff >= 0 ? Math.max(0.5, 1 - 0.01 * diff) : Math.min(3, 1 - 0.04 * diff);
  return Math.round((z.baseKillMs * factor) / (1 + bonusPct / 100));
}

/** Bônus de dano (%) das peças e da arma de classe equipadas para esta especialização. */
export function classSetBonus(s: GameState, spec: SpecId): number {
  return equipped(s).reduce((t, i) => t + (i.classSet === spec ? i.classBonusPct ?? 0 : 0), 0);
}

/**
 * Dano por abate. Monstro de força igual ou maior sempre tira HP (+8% por nível abaixo do recomendado).
 * Acima do recomendado o dano cai 20% por nível: 5 níveis acima, o herói não perde mais HP.
 * A comida de defesa reduz o resultado.
 */
export function damagePerKill(z: HuntZone, specLevel: number, defensePct = 0): number {
  const diff = specLevel - z.recommendedLevel;
  const factor = diff <= 0 ? 1 - 0.08 * diff : Math.max(0, 1 - 0.2 * diff);
  return z.damage * factor * (1 - defensePct / 100);
}

/** Dá para coletar com a ferramenta equipada (ou com o pau, em madeira e pedra T1)? */
export function canGather(s: GameState, def: GatherAction): boolean {
  return toolTier(s, def.skill) >= toolTierFor(def.skill, def.tier);
}

/** Tempo de coleta com o bônus da ferramenta (−6% por tier acima do recurso); com o pau leva o dobro. */
export function gatherWithToolMs(s: GameState, def: GatherAction): number {
  if (toolTier(s, def.skill) === 0 && toolTierFor(def.skill, def.tier) === 0) return Math.round(gatherDurationMs(def, skillLevel(s, def.skill)) * HAND_TIME_FACTOR);
  const extra = Math.max(0, toolTier(s, def.skill) - def.tier);
  return Math.round(gatherDurationMs(def, skillLevel(s, def.skill)) * (1 - (TOOL_SPEED_PER_TIER / 100) * extra));
}

export function activityDurationMs(s: GameState, a: Activity): number {
  if (a.kind === 'gather') return gatherWithToolMs(s, ACTION_BY_ID[a.actionId]);
  if (a.kind === 'craft') {
    const r = RECIPE_BY_ID[a.recipeId];
    return gatherDurationMs(r, skillLevel(s, r.skill));
  }
  if (a.kind === 'train') {
    const t = TRAIN_BY_ID[a.actionId];
    return gatherDurationMs(t, skillLevel(s, t.skill));
  }
  return killDurationMs(ZONE_BY_ID[a.zoneId], skillLevel(s, a.spec), classSetBonus(s, a.spec));
}

export function buffPct(s: GameState, kind: 'defesa' | 'xp'): number {
  const f = s.buff && ITEMS[s.buff.itemId]?.food;
  return f && f.kind === kind ? f.pct : 0;
}

// ---------- Avanço no tempo ----------

export interface Report {
  /** Tempo real passado desde a última atualização. */
  elapsedMs: number;
  /** Tempo que de fato rendeu (limitado a 8 h). */
  effectiveMs: number;
  capped: boolean;
  actions: number;
  xp: Partial<Record<SkillId, number>>;
  levelUps: { skill: SkillId; from: number; to: number }[];
  items: Record<string, number>;
  /** Ferramentas que quebraram. */
  broken: Record<string, number>;
  /** Itens gastos (ingredientes, comidas, poções). */
  used: Record<string, number>;
  silver: number;
  bagFull: boolean;
  /** A atividade parou sozinha: HP zerado ou faltou ingrediente. */
  stopped: StopReason | null;
}

function emptyReport(elapsedMs: number, effectiveMs: number): Report {
  return { elapsedMs, effectiveMs, capped: elapsedMs > effectiveMs, actions: 0, xp: {}, levelUps: [], items: {}, broken: {}, used: {}, silver: 0, bagFull: false, stopped: null };
}

function addItem(s: GameState, r: Report, id: string, qty: number) {
  s.inventory[id] = (s.inventory[id] ?? 0) + qty;
  r.items[id] = (r.items[id] ?? 0) + qty;
  track(s, 'obter', groupOf(id), qty);
}

// ---------- Missões ----------

/** Vira o dia das diárias: novas missões, contadores zerados. */
function rollDay(s: GameState) {
  const day = dayIndex(s.lastUpdate);
  if (s.quests.day !== day) s.quests = { ...s.quests, day, daily: {}, claimed: [] };
}

/** Conta o que o herói obteve ou derrotou para a principal atual e as diárias abertas. */
function track(s: GameState, kind: 'obter' | 'matar', key: string, qty: number) {
  rollDay(s);
  const main = MAIN_QUESTS[s.quests.main];
  const hit = (q: QuestDef) => (q.goal.kind === 'obter' && kind === 'obter' && q.goal.item === key) || (q.goal.kind === 'matar' && kind === 'matar' && q.goal.zone === key);
  if (main && hit(main)) s.quests.mainProgress += qty;
  for (const q of dailyQuests(s.quests.day)) {
    if (!s.quests.claimed.includes(q.id) && hit(q)) s.quests.daily[q.id] = (s.quests.daily[q.id] ?? 0) + qty;
  }
}

export function currentMainQuest(s: GameState): QuestDef | null {
  return MAIN_QUESTS[s.quests.main] ?? null;
}

export function todaysDailies(s: GameState): QuestDef[] {
  return dailyQuests(dayIndex(s.lastUpdate));
}

/** Progresso atual de uma missão (já limitado à meta). */
export function questProgress(s: GameState, q: QuestDef): number {
  const g = q.goal;
  let v: number;
  if (g.kind === 'nivel') v = skillLevel(s, g.skill);
  else if (g.kind === 'construir') v = s.farm[g.building] ? 1 : 0;
  else if (g.kind === 'equipar') { const id = s.gear[g.slot]; v = id && ITEMS[id].tier >= g.minTier ? 1 : 0; }
  else if (g.kind === 'forjar') v = ownsGear(s, g.item) ? 1 : 0;
  else if (q.id.startsWith('m')) v = s.quests.mainProgress;
  else v = s.quests.day === dayIndex(s.lastUpdate) ? s.quests.daily[q.id] ?? 0 : 0;
  return Math.min(v, goalTarget(g));
}

/** Tem a peça na mochila, ou vestida (ela ou outra melhor no mesmo slot). */
export function ownsGear(s: GameState, item: string): boolean {
  const it = ITEMS[item];
  const worn = it?.slot ? s.gear[it.slot] : undefined;
  return (s.inventory[item] ?? 0) > 0 || (!!worn && (worn === item || ITEMS[worn].tier >= it.tier));
}

export function questDone(s: GameState, q: QuestDef): boolean {
  return questProgress(s, q) >= goalTarget(q.goal);
}

export function isClaimed(s: GameState, q: QuestDef): boolean {
  return s.quests.day === dayIndex(s.lastUpdate) && s.quests.claimed.includes(q.id);
}

/** Missões prontas para resgatar (para o aviso na tela). */
export function claimableCount(s: GameState): number {
  const main = currentMainQuest(s);
  return (main && questDone(s, main) ? 1 : 0) + todaysDailies(s).filter((q) => !isClaimed(s, q) && questDone(s, q)).length;
}

function takeItem(s: GameState, r: Report, id: string, qty: number) {
  s.inventory[id] -= qty;
  if (s.inventory[id] <= 0) delete s.inventory[id];
  r.used[id] = (r.used[id] ?? 0) + qty;
}

function addXp(s: GameState, r: Report, skill: SkillId, xp: number) {
  const before = skillLevel(s, skill);
  const hpBefore = maxHp(s);
  s.xp[skill] = Math.min(s.xp[skill] + xp, totalXpForLevel(MAX_LEVEL));
  r.xp[skill] = (r.xp[skill] ?? 0) + xp;
  const after = skillLevel(s, skill);
  if (after > before) {
    s.hp += maxHp(s) - hpBefore; // subir a especialização também enche a diferença de HP
    const prev = r.levelUps.find((l) => l.skill === skill);
    if (prev) prev.to = after; else r.levelUps.push({ skill, from: before, to: after });
  }
}

/** Come a comida do slot se não houver buff ativo e houver estoque. */
function autoEat(s: GameState, r: Report) {
  if (s.buff && s.buff.remainingMs > 0) return;
  s.buff = null;
  const id = s.slots.food;
  if (id && (s.inventory[id] ?? 0) > 0 && ITEMS[id]?.kind === 'comida') {
    takeItem(s, r, id, 1);
    s.buff = { itemId: id, remainingMs: FOOD_BUFF_MS };
  }
}

/** Bebe a poção do slot enquanto o HP estiver abaixo do limite e houver estoque. */
function autoPotion(s: GameState, r: Report) {
  const id = s.slots.potion;
  const max = maxHp(s);
  while (id && s.autoPotionPct > 0 && s.hp < max * (s.autoPotionPct / 100) && (s.inventory[id] ?? 0) > 0 && ITEMS[id]?.kind === 'pocao') {
    takeItem(s, r, id, 1);
    s.hp = Math.min(max, s.hp + (max * (ITEMS[id].healPct ?? 0)) / 100);
  }
}

function regen(s: GameState, ms: number) {
  const max = maxHp(s);
  s.hp = Math.min(max, s.hp + (max * ms) / HP_REGEN_FULL_MS);
}

/** Completa uma ação. Devolve o motivo se não der para continuar. */
function completeOne(s: GameState, a: Activity, r: Report): 'bag' | StopReason | null {
  if (bagCount(s) >= BAG_CAPACITY) return 'bag';
  if (a.kind === 'gather') {
    const def = ACTION_BY_ID[a.actionId];
    if (!canGather(s, def)) return 'ferramenta';
    addItem(s, r, def.item, 1);
    for (const [id, q] of Object.entries(def.extra ?? {})) addItem(s, r, id, q);
    addXp(s, r, def.skill, def.xp);
    wearTool(s, r, def.skill);
    if (!canGather(s, def)) { r.actions++; return 'ferramenta'; }
  } else if (a.kind === 'craft') {
    const rec = RECIPE_BY_ID[a.recipeId];
    if (!hasInputs(s, rec)) return 'ingredientes';
    for (const [id, q] of Object.entries(rec.inputs)) takeGroup(s, r, id, q);
    addItem(s, r, rec.output, 1);
    addXp(s, r, rec.skill, rec.xp);
    if (a.remaining !== undefined) {
      a.remaining -= 1;
      if (a.remaining <= 0) { r.actions++; return 'concluido'; }
    }
  } else if (a.kind === 'train') {
    const t = TRAIN_BY_ID[a.actionId];
    if (s.stamina < t.stamina) return 'stamina';
    s.stamina -= t.stamina;
    addXp(s, r, t.skill, t.xp);
  } else {
    const z = ZONE_BY_ID[a.zoneId];
    const lvl = skillLevel(s, a.spec);
    s.hp = Math.max(0, s.hp - damagePerKill(z, lvl, totalDefense(s)));
    track(s, 'matar', z.group ?? z.id, 1);
    addXp(s, r, a.spec, Math.round(z.xpPerKill * (1 + buffPct(s, 'xp') / 100)));
    const silver = z.silver[0] + Math.floor(nextRandom(s) * (z.silver[1] - z.silver[0] + 1));
    s.silver += silver;
    r.silver += silver;
    if (nextRandom(s) < z.hideChance) addItem(s, r, z.hideItem, 1);
    if (nextRandom(s) < z.meatChance) addItem(s, r, z.meatItem, 1);
  }
  r.actions++;
  return null;
}

export function hasInputs(s: GameState, rec: Recipe): boolean {
  return Object.entries(rec.inputs).every(([id, q]) => groupCount(s, id) >= q);
}

/** Quantos itens servem onde a receita pede `base`: o próprio e as variantes. */
export function groupCount(s: GameState, base: string): number {
  return groupMembers(base).reduce((n, id) => n + (s.inventory[id] ?? 0), 0);
}

/** Gasta `qty` do grupo, começando pelo mais barato. */
function takeGroup(s: GameState, r: Report, base: string, qty: number) {
  for (const id of groupMembers(base)) {
    if (qty <= 0) break;
    const n = Math.min(qty, s.inventory[id] ?? 0);
    if (n > 0) { takeItem(s, r, id, n); qty -= n; }
  }
}

/**
 * Calcula o progresso até `now`. Muta o estado e devolve o relatório.
 * O tempo que rende é limitado a OFFLINE_CAP_MS; o excedente é descartado.
 * Fora da caçada (ou depois de ela parar) o HP se regenera.
 */
export function advance(s: GameState, now: number): Report {
  normalize(s);
  // Relógio voltou (save gravado com o relógio adiantado, fuso trocado, outro aparelho): sem isto o jogo
  // ficaria congelado até o relógio alcançar o save. Recomeça a contar de agora.
  if (s.lastUpdate > now) s.lastUpdate = now;
  const elapsed = Math.max(0, now - s.lastUpdate);
  const effective = Math.min(elapsed, OFFLINE_CAP_MS);
  const r = emptyReport(elapsed, effective);
  s.lastUpdate = Math.max(s.lastUpdate, now);
  const a = s.activity;
  if (effective === 0) return r;
  advanceFarm(s, effective, r);
  const training = a?.kind === 'train';
  if (!training) regenStamina(s, effective);
  if (!a) { regen(s, effective); return r; }

  const hunting = a.kind === 'hunt';
  let budget = a.progressMs + effective;
  if (hunting) { autoEat(s, r); autoPotion(s, r); }
  for (;;) {
    const dur = activityDurationMs(s, a);
    if (budget < dur) break;
    if (hunting && s.hp <= 0) { r.stopped = 'hp'; break; }
    if (training) regenStamina(s, dur);
    const stop = completeOne(s, a, r);
    if (stop === 'bag') { r.bagFull = true; budget = 0; break; }
    if (stop) { r.stopped = stop; break; }
    budget -= dur;
    if (hunting) {
      if (s.buff) s.buff.remainingMs -= dur;
      autoEat(s, r);
      autoPotion(s, r);
      if (s.hp <= 0) { r.stopped = 'hp'; break; }
    }
  }

  let idleMs = hunting ? 0 : effective;
  if (r.stopped) {
    s.lastStop = r.stopped;
    s.activity = null;
    if (hunting) idleMs = budget; // o que sobrou do tempo vira descanso
    if (training) regenStamina(s, budget);
  } else {
    a.progressMs = budget;
  }
  if (idleMs > 0) regen(s, idleMs);
  return r;
}

// ---------- Perícias ----------

function regenStamina(s: GameState, ms: number) {
  s.stamina = Math.min(STAMINA_MAX, s.stamina + (STAMINA_MAX * ms) / STAMINA_REGEN_FULL_MS);
}

/** Chance (0 a 100) de passar no teste de uma perícia; 0 abaixo do nível mínimo. */
export function skillCheckPct(level: number, min: number): number {
  if (level < min) return 0;
  return Math.min(SKILL_CHECK_CAP, SKILL_CHECK_BASE + SKILL_CHECK_PER_LEVEL * (level - min));
}

/** Para uma dungeon: chance de cada perícia e a probabilidade de passar em 0, 1, 2 ou 3 (→ ×1, ×2, ×3, ×5). */
export function dungeonOdds(s: GameState, d: DungeonDef) {
  const checks = d.pericias.map((p) => ({ ...p, have: skillLevel(s, p.skill), pct: skillCheckPct(skillLevel(s, p.skill), p.level) }));
  let dist = [1];
  for (const c of checks) {
    const p = c.pct / 100;
    const next = new Array(dist.length + 1).fill(0);
    dist.forEach((v, k) => { next[k] += v * (1 - p); next[k + 1] += v * p; });
    dist = next;
  }
  const expectedMult = dist.reduce((sum, v, k) => sum + v * RARE_MULT[k], 0);
  return { checks, dist, expectedMult, expectedRarePct: d.rareBasePct * expectedMult };
}


// ---------- Fazenda ----------

/**
 * Os animais produzem sozinhos, em paralelo à atividade do herói (inclusive offline, até o limite).
 * Cada produto consome 1 unidade de ração da mochila; sem ração, o tempo não acumula.
 */
function advanceFarm(s: GameState, ms: number, r: Report) {
  for (const [id, f] of Object.entries(s.farm)) {
    const b = BUILDING_BY_ID[id];
    if (!b || f.animals <= 0) continue;
    const { everyMs, feed, produce, xp } = b.animal;
    f.progressMs += ms;
    const cycles = Math.floor(f.progressMs / everyMs);
    f.progressMs -= cycles * everyMs;
    const want = cycles * f.animals;
    if (want === 0) continue;
    const n = Math.max(0, Math.min(want, s.inventory[feed] ?? 0, BAG_CAPACITY - bagCount(s)));
    if (n > 0) {
      takeItem(s, r, feed, n);
      addItem(s, r, produce, n);
      addXp(s, r, b.unlock.skill, xp * n);
    }
    f.hungry = n < want && (s.inventory[feed] ?? 0) === 0;
    if (f.hungry) f.progressMs = 0;
  }
}

export function canBuild(s: GameState, buildingId: string): { ok: boolean; reason?: string } {
  const b = BUILDING_BY_ID[buildingId];
  if (!b) return { ok: false, reason: 'Construção desconhecida' };
  if (s.farm[b.id]) return { ok: false, reason: 'Já construído' };
  if (skillLevel(s, b.unlock.skill) < b.unlock.level) return { ok: false, reason: `Requer ${SKILLS[b.unlock.skill].name} no nível ${b.unlock.level}` };
  if (s.silver < b.silver) return { ok: false, reason: 'Prata insuficiente' };
  if (!Object.entries(b.cost).every(([id, q]) => (s.inventory[id] ?? 0) >= q)) return { ok: false, reason: 'Materiais insuficientes' };
  return { ok: true };
}

// ---------- Comandos do jogador ----------

export type Command =
  | { type: 'gather'; actionId: string }
  | { type: 'craft'; recipeId: string; qty?: number }
  | { type: 'hunt'; zoneId: string; spec: SpecId }
  | { type: 'stop' }
  | { type: 'sell'; itemId: string; qty: number }
  | { type: 'slot'; slot: 'food' | 'potion'; itemId: string | null }
  | { type: 'autoPotion'; pct: number }
  | { type: 'buyListing'; listingId: string }
  | { type: 'claimQuest'; questId: string }
  | { type: 'equip'; itemId: string }
  | { type: 'unequip'; slot: string }
  | { type: 'train'; actionId: string }
  | { type: 'build'; buildingId: string }
  | { type: 'buyAnimal'; buildingId: string };

export class CommandError extends Error {}

/** Valida e aplica um comando. Chame `advance` antes, para fechar o tempo passado. */
export function applyCommand(s: GameState, cmd: Command): void {
  normalize(s);
  switch (cmd.type) {
    case 'gather': {
      const def = ACTION_BY_ID[cmd.actionId];
      if (!def) throw new CommandError('Ação desconhecida');
      if (skillLevel(s, def.skill) < def.levelReq) throw new CommandError(`Requer nível ${def.levelReq}`);
      if (!canGather(s, def)) throw new CommandError(`Requer ${ITEMS[`ferramenta_${def.skill}_t${toolTierFor(def.skill, def.tier)}`].name} ou melhor`);
      s.activity = { kind: 'gather', actionId: def.id, progressMs: 0 };
      s.lastStop = null;
      return;
    }
    case 'craft': {
      const rec = RECIPE_BY_ID[cmd.recipeId];
      if (!rec) throw new CommandError('Receita desconhecida');
      if (!isUnlocked(s, rec.skill)) {
        const u = SKILLS[rec.skill].unlock!;
        throw new CommandError(`${SKILLS[rec.skill].name} libera com ${SKILLS[u.skill].name} no nível ${u.level}`);
      }
      if (skillLevel(s, rec.skill) < rec.levelReq) throw new CommandError(`Requer nível ${rec.levelReq}`);
      if (!hasInputs(s, rec)) throw new CommandError('Faltam ingredientes');
      const qty = cmd.qty === undefined ? undefined : Math.floor(cmd.qty);
      if (qty !== undefined && !(qty >= 1)) throw new CommandError('Quantidade inválida');
      s.activity = { kind: 'craft', recipeId: rec.id, progressMs: 0, ...(qty !== undefined ? { remaining: qty } : {}) };
      s.lastStop = null;
      return;
    }
    case 'hunt': {
      const z = ZONE_BY_ID[cmd.zoneId];
      if (!z) throw new CommandError('Zona desconhecida');
      if (!SPECS.includes(cmd.spec)) throw new CommandError('Especialização desconhecida');
      if (s.hp < 1) throw new CommandError('Sem HP: espere recuperar ou use uma poção');
      s.activity = { kind: 'hunt', zoneId: z.id, spec: cmd.spec, progressMs: 0 };
      s.lastStop = null;
      return;
    }
    case 'stop':
      s.activity = null;
      return;
    case 'sell': {
      const item = ITEMS[cmd.itemId];
      const have = s.inventory[cmd.itemId] ?? 0;
      const qty = Math.floor(cmd.qty);
      if (!item) throw new CommandError('Item desconhecido');
      if (item.noNpcSell) throw new CommandError('Itens de dungeon não podem ser vendidos à loja');
      if (qty <= 0 || qty > have) throw new CommandError('Quantidade inválida');
      s.silver += sellValue(s, item.id, qty);
      s.inventory[cmd.itemId] = have - qty;
      if (s.inventory[cmd.itemId] === 0) {
        delete s.inventory[cmd.itemId];
        if (!Object.values(s.gear).includes(item.id)) delete s.wear[item.id];
      }
      return;
    }
    case 'slot': {
      if (cmd.itemId !== null) {
        const item = ITEMS[cmd.itemId];
        const want = cmd.slot === 'food' ? 'comida' : 'pocao';
        if (!item || item.kind !== want) throw new CommandError('Item não serve para este slot');
      }
      s.slots[cmd.slot] = cmd.itemId;
      return;
    }
    case 'claimQuest': {
      rollDay(s);
      const main = currentMainQuest(s);
      const q = main?.id === cmd.questId ? main : todaysDailies(s).find((d) => d.id === cmd.questId);
      if (!q) throw new CommandError('Missão não está aberta');
      if (q !== main && isClaimed(s, q)) throw new CommandError('Recompensa já resgatada');
      if (!questDone(s, q)) throw new CommandError('Missão ainda não concluída');
      s.silver += q.reward.silver ?? 0;
      for (const [id, n] of Object.entries(q.reward.items ?? {})) s.inventory[id] = (s.inventory[id] ?? 0) + n;
      if (q === main) s.quests = { ...s.quests, main: s.quests.main + 1, mainProgress: 0 };
      else s.quests.claimed.push(q.id);
      return;
    }
    case 'buyListing': {
      const now = s.lastUpdate; // step() já avançou até agora
      const l = marketListings(now, s.bought).find((x) => x.id === cmd.listingId);
      if (!l) throw new CommandError('Anúncio não está mais disponível');
      if (s.silver < l.price) throw new CommandError('Prata insuficiente');
      s.silver -= l.price;
      s.inventory[l.itemId] = (s.inventory[l.itemId] ?? 0) + 1;
      const hour = l.id.split('-')[0];
      s.bought = [...s.bought.filter((id) => id.startsWith(`${hour}-`)), l.id];
      return;
    }
    case 'equip': {
      const it = ITEMS[cmd.itemId];
      if (!it?.slot) throw new CommandError('Este item não se equipa');
      if ((s.inventory[it.id] ?? 0) < 1) throw new CommandError('Item não está na mochila');
      if (!canEquipLevel(s, it.id)) {
        throw new CommandError(it.toolFor ? `Requer ${SKILLS[it.toolFor].name} no nível ${it.levelReq}` : `Requer uma especialização no nível ${it.levelReq}`);
      }
      const prev = s.gear[it.slot];
      s.inventory[it.id] -= 1;
      if (s.inventory[it.id] === 0) delete s.inventory[it.id];
      if (prev) s.inventory[prev] = (s.inventory[prev] ?? 0) + 1;
      s.gear[it.slot] = it.id;
      if (s.broken && ITEMS[s.broken]?.slot === it.slot) s.broken = null;
      s.hp = Math.min(s.hp, maxHp(s));
      return;
    }
    case 'unequip': {
      const prev = s.gear[cmd.slot];
      if (!prev) throw new CommandError('Slot vazio');
      s.gear[cmd.slot] = null;
      s.inventory[prev] = (s.inventory[prev] ?? 0) + 1;
      s.hp = Math.min(s.hp, maxHp(s));
      return;
    }
    case 'train': {
      const t = TRAIN_BY_ID[cmd.actionId];
      if (!t) throw new CommandError('Treino desconhecido');
      if (skillLevel(s, t.skill) < t.levelReq) throw new CommandError(`Requer nível ${t.levelReq}`);
      if (s.stamina < t.stamina) throw new CommandError('Stamina insuficiente: espere recuperar');
      s.activity = { kind: 'train', actionId: t.id, progressMs: 0 };
      s.lastStop = null;
      return;
    }
    case 'build': {
      const ok = canBuild(s, cmd.buildingId);
      if (!ok.ok) throw new CommandError(ok.reason!);
      const b = BUILDING_BY_ID[cmd.buildingId];
      for (const [id, q] of Object.entries(b.cost)) {
        s.inventory[id] -= q;
        if (s.inventory[id] === 0) delete s.inventory[id];
      }
      s.silver -= b.silver;
      s.farm[b.id] = { animals: 0, progressMs: 0, hungry: false };
      return;
    }
    case 'buyAnimal': {
      const b = BUILDING_BY_ID[cmd.buildingId];
      const f = b && s.farm[b.id];
      if (!f) throw new CommandError('Construa primeiro');
      if (f.animals >= b.capacity) throw new CommandError('Lotado');
      if (s.silver < b.animal.price) throw new CommandError('Prata insuficiente');
      s.silver -= b.animal.price;
      f.animals += 1;
      return;
    }
    case 'autoPotion': {
      const pct = Math.round(cmd.pct);
      if (!(pct >= 0 && pct <= 90)) throw new CommandError('Use de 0% a 90%');
      s.autoPotionPct = pct;
      return;
    }
  }
}

/** Avança até `now` e aplica o comando. É o que o servidor chama a cada ação do jogador. */
export function step(s: GameState, now: number, cmd?: Command): Report {
  const r = advance(s, now);
  if (cmd) applyCommand(s, cmd);
  return r;
}

/** Confere se um objeto tem a forma de um GameState salvo. */
export function isGameState(x: unknown): x is GameState {
  const s = x as GameState;
  return !!s && s.version === 1 && typeof s.lastUpdate === 'number' && typeof s.xp === 'object' && typeof s.inventory === 'object';
}
