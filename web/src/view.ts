import type { Page } from './disguise.ts';
import {
  groupOf, groupCount, groupMembers, GROUP_NOUN, ACTION_BY_ID, BAG_CAPACITY, BASIC_WEAPON, GATHER_ACTIONS, HUNT_ZONES, ITEMS, RECIPES, RECIPE_BY_ID, ZONE_BY_ID, activityDurationMs,
  SKILLS, bagCount, classSetBonus, damagePerKill, gatherDurationMs, gatherWithToolMs, toolTier, toolTierFor, toolUsesLeft, sellValue, HAND_SKILLS, totalDefense, armorDefense, canEquipLevel, marketListings, MAIN_QUESTS, claimableCount, currentMainQuest, goalTarget, isClaimed, questDone, questProgress, todaysDailies, canGather, type QuestDef, ARMOR_SLOTS, TOOL_SLOTS, SLOT_NAMES, hasInputs, isUnlocked, killDurationMs, levelProgress, maxHp, skillLevel, totalLevel,
  FARM_BUILDINGS, canBuild, TRAIN_ACTIONS, TRAIN_BY_ID, STAMINA_MAX, STAMINA_REGEN_FULL_MS, DUNGEONS, dungeonOdds, type PericiaId, SPECS, type Command, type Goal, type Recipe,
  type CraftSkillId, type GameState, type GatherSkillId, type SkillId, type SpecId,
} from '@codex/core';

/** Dados já calculados que as duas peles usam. Nenhuma regra de jogo mora aqui, só leitura. */

export function currentActivity(s: GameState) {
  const a = s.activity;
  if (!a) return null;
  const dur = activityDurationMs(s, a);
  const full = bagCount(s) >= BAG_CAPACITY;
  if (a.kind === 'gather') {
    const def = ACTION_BY_ID[a.actionId];
    return { kind: a.kind, skill: def.skill as SkillId, label: def.name, docsLabel: def.docsName, durationMs: dur, fraction: full ? 0 : a.progressMs / dur, full };
  }
  if (a.kind === 'craft') {
    const rec = RECIPE_BY_ID[a.recipeId];
    return { kind: a.kind, skill: rec.skill as SkillId, label: `${craftVerb(rec.skill)} ${rec.name}${a.remaining !== undefined ? ` (faltam ${a.remaining})` : ''}`, docsLabel: `${rec.docsName}${a.remaining !== undefined ? ` (${a.remaining} restantes)` : ''}`, durationMs: dur, fraction: full ? 0 : a.progressMs / dur, full };
  }
  if (a.kind === 'train') {
    const t = TRAIN_BY_ID[a.actionId];
    return { kind: a.kind, skill: t.skill as SkillId, label: `Treinando: ${t.name}`, docsLabel: t.docsName, durationMs: dur, fraction: a.progressMs / dur, full: false };
  }
  const z = ZONE_BY_ID[a.zoneId];
  return { kind: a.kind, skill: a.spec as SkillId, label: `Caçando em ${z.name}`, docsLabel: `${SKILLS[a.spec].docsName}@${z.docsName}`, docsRegion: z.docsName, durationMs: dur, fraction: full ? 0 : a.progressMs / dur, full };
}

export function gatherRows(s: GameState, skill: GatherSkillId) {
  const lvl = skillLevel(s, skill);
  return GATHER_ACTIONS.filter((a) => a.skill === skill).map((a) => ({
    def: a,
    locked: lvl < a.levelReq,
    needsTool: !canGather(s, a),
    /** Dá para fazer com o pau (madeira e pedra T1), e é com ele que o herói está. */
    byHand: toolTier(s, a.skill) === 0 && toolTierFor(a.skill, a.tier) === 0,
    /** Ferramenta mínima que este recurso pede (no T1 de madeira e pedra, a que tira a lentidão do pau). */
    tool: ITEMS[`ferramenta_${a.skill}_t${Math.max(1, toolTierFor(a.skill, a.tier))}`],
    durationMs: gatherWithToolMs(s, a),
    active: s.activity?.kind === 'gather' && s.activity.actionId === a.id,
  }));
}

/** Coleta ainda fechada: só abre quando a primeira ferramenta dela é equipada. */
export function gatherClosed(s: GameState, skill: GatherSkillId): boolean {
  return !HAND_SKILLS.includes(skill) && toolTier(s, skill) === 0;
}

/** Durabilidade da ferramenta equipada (ou de um item); null para o que não gasta. */
export function durability(s: GameState, itemId: string | null | undefined) {
  const max = itemId ? ITEMS[itemId]?.uses : undefined;
  if (!itemId || !max) return null;
  const left = toolUsesLeft(s, itemId);
  return { left, max, fraction: left / max, spares: s.inventory[itemId] ?? 0 };
}

export function huntRows(s: GameState, spec: SpecId) {
  const lvl = skillLevel(s, spec);
  return HUNT_ZONES.map((z) => ({
    def: z,
    durationMs: killDurationMs(z, lvl, classSetBonus(s, spec)),
    underLevel: lvl < z.recommendedLevel,
    damage: damagePerKill(z, lvl, totalDefense(s)),
    active: s.activity?.kind === 'hunt' && s.activity.zoneId === z.id && s.activity.spec === spec,
  }));
}

export function inventoryRows(s: GameState) {
  return Object.entries(s.inventory)
    .filter(([, q]) => q > 0)
    .map(([id, qty]) => ({ item: ITEMS[id], qty }))
    .sort((a, b) => a.item.tier - b.item.tier || a.item.name.localeCompare(b.item.name));
}

export function skillInfo(s: GameState, id: SkillId) {
  return levelProgress(s.xp[id] ?? 0);
}

export function craftRows(s: GameState, skill: CraftSkillId) {
  const lvl = skillLevel(s, skill);
  return RECIPES.filter((r) => r.skill === skill).map((r) => ({
    def: r,
    locked: lvl < r.levelReq,
    canMake: hasInputs(s, r),
    /** Quantas vezes dá para fazer com o que há no inventário. */
    batches: Math.min(...Object.entries(r.inputs).map(([id, q]) => Math.floor(groupCount(s, id) / q))),
    durationMs: gatherDurationMs(r, lvl),
    active: s.activity?.kind === 'craft' && s.activity.recipeId === r.id,
  }));
}

export function hpInfo(s: GameState) {
  const max = maxHp(s);
  return { hp: s.hp, max, fraction: s.hp / max };
}

/** Itens do inventário que servem para um slot. */
export function slotOptions(s: GameState, slot: 'food' | 'potion') {
  const want = slot === 'food' ? 'comida' : 'pocao';
  return Object.entries(s.inventory).filter(([id, q]) => q > 0 && ITEMS[id]?.kind === want).map(([id, qty]) => ({ item: ITEMS[id], qty }));
}

export function foodEffectText(id: string, docs = false): string {
  const f = ITEMS[id]?.food;
  if (!f) return '';
  if (docs) return f.kind === 'defesa' ? `-${f.pct}% consumo de memória` : `+${f.pct}% progresso`;
  return f.kind === 'defesa' ? `-${f.pct}% de dano recebido` : `+${f.pct}% de XP na caçada`;
}

export function huntDamage(s: GameState, zoneId: string, spec: SpecId) {
  return damagePerKill(ZONE_BY_ID[zoneId], skillLevel(s, spec), totalDefense(s));
}

export function gearView(s: GameState) {
  const slot = (id: string) => {
    const cur = s.gear[id];
    return { slot: id, meta: SLOT_NAMES[id], item: cur ? ITEMS[cur] : null };
  };
  const owned = Object.entries(s.inventory)
    .filter(([id, q]) => q > 0 && ITEMS[id]?.slot)
    .map(([id, qty]) => ({ item: ITEMS[id], qty, canEquip: canEquipLevel(s, id) }))
    .sort((a, b) => a.item.tier - b.item.tier);
  return {
    /** Armadura e a arma (a arma por último). */
    armor: [...ARMOR_SLOTS, 'arma'].map(slot),
    tools: TOOL_SLOTS.map(slot),
    owned,
    maxHp: maxHp(s),
    defense: armorDefense(s),
    /** Bônus de dano por classe vindo dos conjuntos vestidos. */
    setBonus: SPECS.map((spec) => ({ spec, pct: classSetBonus(s, spec) })).filter((b) => b.pct > 0),
    totalDefense: totalDefense(s),
  };
}

/** Anúncios do mercado de jogadores (simulado) que ainda estão disponíveis. */
export function marketView(s: GameState) {
  return marketListings(s.lastUpdate, s.bought).map((l) => ({
    ...l, item: ITEMS[l.itemId], affordable: s.silver >= l.price, canEquip: canEquipLevel(s, l.itemId),
    expiresInMs: l.expiresAt - s.lastUpdate,
  }));
}

export function gearStatText(id: string, docs = false): string {
  const it = ITEMS[id];
  if (!it) return '';
  if (it.toolFor) return docs ? `driver de ${SKILLS[it.toolFor].docsName} até tier ${Math.min(5, it.tier + 1)}, ${it.uses} ciclos` : `Coleta até T${Math.min(5, it.tier + 1)} · dura ${it.uses} coletas`;
  const bonus = String(it.classBonusPct ?? 0).replace('.', ',');
  const set = it.classSet ? (docs ? `, +${bonus}% throughput em ${SKILLS[it.classSet].docsName}` : `, +${bonus}% dano de ${SKILLS[it.classSet].name}`) : '';
  if (it.slot === 'arma') return set.slice(2);
  return (docs ? `+${it.hp} MB, -${it.defense}% consumo` : `+${it.hp} vida, −${it.defense}% dano`) + set;
}

/** Missões (principal e diárias) ainda abertas que a atividade em curso faz andar. */
export function activityQuests(s: GameState) {
  const a = s.activity;
  if (!a) return [];
  const items = new Set<string>();
  let skill: SkillId | null = null;
  let zone: string | null = null;
  if (a.kind === 'gather') { const d = ACTION_BY_ID[a.actionId]; skill = d.skill; items.add(groupOf(d.item)); for (const id of Object.keys(d.extra ?? {})) items.add(id); }
  if (a.kind === 'craft') { const r = RECIPE_BY_ID[a.recipeId]; skill = r.skill; items.add(r.output); }
  if (a.kind === 'hunt') { const z = ZONE_BY_ID[a.zoneId]; skill = a.spec; zone = z.group ?? z.id; items.add(z.hideItem); items.add(z.meatItem); }
  if (a.kind === 'train') skill = TRAIN_BY_ID[a.actionId].skill;
  const v = questsView(s);
  const rows = [...(v.main ? [{ ...v.main, main: true }] : []), ...v.dailies.map((r) => ({ ...r, main: false }))];
  return rows.filter((r) => {
    if (r.claimed) return false;
    const g = r.q.goal;
    return ((g.kind === 'obter' || g.kind === 'forjar') && items.has(g.item)) || (g.kind === 'matar' && g.zone === zone) || (g.kind === 'nivel' && g.skill === skill);
  });
}

export function questsView(s: GameState) {
  const main = currentMainQuest(s);
  const row = (q: QuestDef) => ({ q, progress: questProgress(s, q), target: goalTarget(q.goal), done: questDone(s, q), claimed: isClaimed(s, q) });
  const DAY = 86_400_000;
  return {
    main: main ? row(main) : null,
    mainNumber: s.quests.main + 1,
    mainTotal: MAIN_QUESTS.length,
    dailies: todaysDailies(s).map(row),
    nextDailyInMs: DAY - (s.lastUpdate % DAY),
    claimable: claimableCount(s),
  };
}

export function rewardText(r: { silver?: number; items?: Record<string, number> }, docs = false): string {
  const parts = [];
  if (r.silver) parts.push(docs ? `${r.silver} créditos` : `${r.silver} de prata`);
  for (const [id, n] of Object.entries(r.items ?? {})) parts.push(`${n}× ${docs ? ITEMS[id].docsName : ITEMS[id].name}`);
  return parts.join(' + ');
}

export { sellValue, BASIC_WEAPON, bagCount, totalLevel, BAG_CAPACITY, isUnlocked, ITEMS };

export function craftVerb(skill: CraftSkillId): string {
  return skill === 'forja' ? 'Forjando' : skill === 'serraria' ? 'Serrando' : 'Preparando';
}

// ---------- Botão "Ir" das missões ----------

export interface QuestGo { page: Page; cmd?: Command; note?: string; docsNote?: string }

function bestSpec(s: GameState): SpecId {
  return [...SPECS].sort((a, b) => skillLevel(s, b) - skillLevel(s, a))[0];
}

function isCurrent(s: GameState, cmd: Command): boolean {
  const a = s.activity;
  if (!a) return false;
  if (cmd.type === 'gather') return a.kind === 'gather' && a.actionId === cmd.actionId;
  // Com quantidade pedida, só vale se a produção em curso for parar no mesmo ponto (senão recomeça com o limite).
  if (cmd.type === 'craft') return a.kind === 'craft' && a.recipeId === cmd.recipeId && (cmd.qty === undefined || a.remaining === cmd.qty);
  if (cmd.type === 'train') return a.kind === 'train' && a.actionId === cmd.actionId;
  if (cmd.type === 'hunt') return a.kind === 'hunt' && a.zoneId === cmd.zoneId && a.spec === cmd.spec;
  return false;
}

/** O destino já é fazer a própria receita (e não buscar um ingrediente dela). */
const makes = (go: QuestGo, rec: Recipe) => go.cmd?.type === 'craft' && go.cmd.recipeId === rec.id;

/** Coleta de maior nível que o herói já consegue fazer nesta habilidade. */
function bestGather(s: GameState, skill: GatherSkillId) {
  return GATHER_ACTIONS.filter((a) => a.skill === skill && skillLevel(s, skill) >= a.levelReq && canGather(s, a)).at(-1);
}

/** Onde se obtém um item: coleta, produção ou caçada. Se faltar ingrediente, segue a cadeia até a origem. Na produção, faz só `qty`. */
function goForItem(s: GameState, item: string, qty: number, depth = 0): QuestGo | null {
  // No grupo (item base + variantes), a melhor opção já liberada e com ferramenta; senão a base.
  const options = GATHER_ACTIONS.filter((a) => groupOf(a.item) === item);
  const gather = [...options].reverse().find((a) => skillLevel(s, a.skill) >= a.levelReq && canGather(s, a))
    ?? options[0] ?? GATHER_ACTIONS.find((a) => a.extra?.[item]);
  if (gather) {
    const page: Page = { name: 'habilidades', skill: gather.skill };
    if (!canGather(s, gather)) {
      // Falta a ferramenta: o Ir leva a equipar (ou a forjar) a que abre este recurso.
      const tier = toolTierFor(gather.skill, gather.tier);
      const tool = ITEMS[`ferramenta_${gather.skill}_t${tier}`];
      const go = depth < 6 ? goForEquip(s, tool.slot!, tier, depth + 1) : { page };
      return { ...go, note: `${gather.name} exige ${tool.name}. ${go.note ?? ''}`.trim(), docsNote: `${gather.docsName} exige ${tool.docsName}. ${go.docsNote ?? ''}`.trim() };
    }
    if (skillLevel(s, gather.skill) < gather.levelReq) {
      const best = bestGather(s, gather.skill);
      return { page, cmd: best && { type: 'gather', actionId: best.id }, note: `${gather.name} exige ${SKILLS[gather.skill].name} no nível ${gather.levelReq}.${best ? ` Até lá: ${best.name}.` : ''}`, docsNote: `${gather.docsName} exige v${gather.levelReq}.${best ? ` Executando ${best.docsName}.` : ''}` };
    }
    return { page, cmd: { type: 'gather', actionId: gather.id } };
  }
  const rec = RECIPES.find((r) => r.output === item);
  if (rec) return goForRecipe(s, rec, qty, depth);
  const zones = HUNT_ZONES.filter((z) => z.hideItem === item || z.meatItem === item);
  if (zones.length) {
    const spec = bestSpec(s);
    const zone = [...zones].reverse().find((z) => skillLevel(s, spec) >= z.recommendedLevel) ?? zones[0];
    return { page: { name: 'cacada', spec }, cmd: { type: 'hunt', zoneId: zone.id, spec } };
  }
  return null;
}

function goForRecipe(s: GameState, rec: Recipe, qty: number, depth: number): QuestGo {
  const page: Page = { name: 'producao', skill: rec.skill };
  if (!isUnlocked(s, rec.skill)) return { page };
  if (skillLevel(s, rec.skill) < rec.levelReq) return { page, note: `${rec.name} exige ${SKILLS[rec.skill].name} no nível ${rec.levelReq}.`, docsNote: `${rec.docsName} exige v${rec.levelReq}.` };
  // Faz só o que a missão pede e para (e não até acabar o material). Para fazer mais, o jogador clica na receita.
  if (hasInputs(s, rec)) return { page, cmd: { type: 'craft', recipeId: rec.id, qty } };
  const missing = Object.entries(rec.inputs).find(([id, q]) => groupCount(s, id) < q)!;
  const need = missing[1] * qty - groupCount(s, missing[0]);
  const sub = depth < 8 ? goForItem(s, missing[0], need, depth + 1) : null;
  if (!sub) return { page, note: `Falta ${ITEMS[missing[0]].name} para ${rec.name}.`, docsNote: `Falta ${ITEMS[missing[0]].docsName}.` };
  if (sub.cmd?.type === 'craft' && !sub.note) return {
    ...sub,
    note: `Para fazer ${rec.name}, falta: ${need}× ${ITEMS[missing[0]].name}. O herói faz só essa quantidade e para. Depois, volte em 📜 Missões e toque em Ir de novo.`,
    docsNote: `Dependência ausente: ${need}× ${ITEMS[missing[0]].docsName}. Executando só esse lote; depois, Executar de novo no ticket.`,
  };
  return {
    ...sub,
    note: sub.note ?? `Falta ${ITEMS[missing[0]].name} para ${rec.name}: indo buscar primeiro.`,
    docsNote: sub.docsNote ?? `Dependência ausente: ${ITEMS[missing[0]].docsName}. Executando a origem.`,
  };
}

/** Já tem a peça: vai para Equipamento e aponta o botão. Senão, forja 1 e avisa para voltar aqui. */
function goForEquip(s: GameState, slot: string, minTier: number, depth: number): QuestGo {
  const owned = Object.keys(s.inventory)
    .filter((id) => (s.inventory[id] ?? 0) > 0 && ITEMS[id]?.slot === slot && ITEMS[id].tier >= minTier)
    .sort((a, b) => Number(canEquipLevel(s, b)) - Number(canEquipLevel(s, a)) || ITEMS[b].tier - ITEMS[a].tier)[0];
  const rec = RECIPES.find((r) => ITEMS[r.output].slot === slot && r.tier >= minTier);
  if (owned) {
    const name = ITEMS[owned].name;
    return canEquipLevel(s, owned)
      ? { page: { name: 'equipamento', focus: owned }, note: `Toque em Equipar em ${name}, na Mochila de equipamentos (destacada abaixo).`, docsNote: `Instale ${ITEMS[owned].docsName} pela ação "Instalar" em Pacotes locais.` }
      : { page: { name: 'equipamento', focus: owned }, note: `${name} ainda exige nível ${ITEMS[owned].levelReq}${ITEMS[owned].toolFor ? ` em ${SKILLS[ITEMS[owned].toolFor].name}` : ''} para equipar.`, docsNote: `${ITEMS[owned].docsName} exige v${ITEMS[owned].levelReq}.` };
  }
  if (!rec) return { page: { name: 'equipamento' } };
  const go = goForRecipe(s, rec, 1, depth);
  return makes(go, rec) ? { ...go, note: `Forjando 1 ${ITEMS[rec.output].name}. Quando terminar, toque em Ir de novo para ir ao Equipamento.`, docsNote: `Compilando 1× ${ITEMS[rec.output].docsName}. Depois, Executar de novo para instalar.` } : go;
}

/** left: quanto ainda falta para a meta (padrão: a meta inteira). */
export function questGo(s: GameState, g: Goal, left = goalTarget(g)): QuestGo {
  let go: QuestGo | null = null;
  if (g.kind === 'matar') {
    const spec = bestSpec(s);
    go = { page: { name: 'cacada', spec }, cmd: { type: 'hunt', zoneId: g.zone, spec } };
  } else if (g.kind === 'construir') {
    go = { page: { name: 'fazenda' } };
  } else if (g.kind === 'obter') {
    go = goForItem(s, g.item, Math.max(1, left));
  } else if (g.kind === 'forjar') {
    const rec = RECIPES.find((r) => r.output === g.item);
    if (rec) go = goForRecipe(s, rec, 1, 0);
    if (go && rec && makes(go, rec)) go = { ...go, note: `Forjando 1 ${ITEMS[g.item].name}. Quando terminar, resgate a missão: a próxima mostra onde equipar.`, docsNote: `Compilando 1× ${ITEMS[g.item].docsName}.` };
  } else if (g.kind === 'equipar') {
    go = goForEquip(s, g.slot, g.minTier, 0);
  } else {
    const skill = g.skill;
    const def = SKILLS[skill];
    if (def.kind === 'coleta') {
      const best = bestGather(s, skill as GatherSkillId);
      go = best ? { page: { name: 'habilidades', skill: skill as GatherSkillId }, cmd: { type: 'gather', actionId: best.id } } : goForEquip(s, `ferramenta_${skill}`, 1, 0);
    } else if (def.kind === 'producao') {
      const best = RECIPES.filter((r) => r.skill === skill && skillLevel(s, skill) >= r.levelReq && hasInputs(s, r)).at(-1);
      go = { page: { name: 'producao', skill: skill as CraftSkillId }, cmd: best && { type: 'craft', recipeId: best.id } };
    } else if (def.kind === 'pericia') {
      const best = TRAIN_ACTIONS.filter((t) => t.skill === skill && skillLevel(s, skill) >= t.levelReq).at(-1);
      go = { page: { name: 'pericias', skill: skill as PericiaId }, cmd: best && s.stamina >= best.stamina ? { type: 'train', actionId: best.id } : undefined };
    } else {
      const spec = skill as SpecId;
      const zone = HUNT_ZONES.filter((z) => z.recommendedLevel <= skillLevel(s, spec)).at(-1) ?? HUNT_ZONES[0];
      go = { page: { name: 'cacada', spec }, cmd: { type: 'hunt', zoneId: zone.id, spec } };
    }
  }
  go ??= { page: { name: 'missoes' } };
  if (go.cmd && isCurrent(s, go.cmd)) delete go.cmd;
  return go;
}

// ---------- Fazenda ----------

export function farmView(s: GameState) {
  return FARM_BUILDINGS.map((b) => {
    const f = s.farm[b.id];
    const feedQty = s.inventory[b.animal.feed] ?? 0;
    return {
      b, built: !!f, state: f,
      unlocked: skillLevel(s, b.unlock.skill) >= b.unlock.level,
      build: canBuild(s, b.id),
      cost: Object.entries(b.cost).map(([id, q]) => ({ item: ITEMS[id], need: q, have: s.inventory[id] ?? 0 })),
      feedQty,
      /** Quanto tempo a ração da mochila dura com os animais atuais. */
      feedLastsMs: f && f.animals > 0 ? (feedQty / f.animals) * b.animal.everyMs : 0,
      nextInMs: f && f.animals > 0 ? b.animal.everyMs - f.progressMs : 0,
      perHour: f ? (f.animals * 3_600_000) / b.animal.everyMs : 0,
    };
  });
}

// ---------- Perícias ----------

export function staminaInfo(s: GameState) {
  return { value: Math.floor(s.stamina), max: STAMINA_MAX, fraction: s.stamina / STAMINA_MAX, fullInMs: ((STAMINA_MAX - s.stamina) / STAMINA_MAX) * STAMINA_REGEN_FULL_MS };
}

export function trainRows(s: GameState, skill: PericiaId) {
  const lvl = skillLevel(s, skill);
  return TRAIN_ACTIONS.filter((t) => t.skill === skill).map((t) => ({
    def: t,
    locked: lvl < t.levelReq,
    durationMs: gatherDurationMs(t, lvl),
    enough: s.stamina >= t.stamina,
    active: s.activity?.kind === 'train' && s.activity.actionId === t.id,
  }));
}

/** Dungeons em que cada perícia ajuda (para mostrar na tela da perícia). */
export function dungeonsFor(skill: PericiaId) {
  return DUNGEONS.flatMap((d) => d.pericias.filter((p) => p.skill === skill).map((p) => ({ d, level: p.level })));
}

export function dungeonsView(s: GameState) {
  return DUNGEONS.map((d) => ({ d, ...dungeonOdds(s, d) }));
}

/** Como mostrar um ingrediente: o item base, ou "peixes T1" quando qualquer variante serve. */
export function inputLabel(s: GameState, id: string, docs = false) {
  const it = ITEMS[id];
  const noun = GROUP_NOUN[id.split('_')[0]];
  const many = groupMembers(id).length > 1;
  return { name: docs ? (many ? `${it.docsName.split('@')[0]}@${it.tier}.*` : it.docsName) : many && noun ? `${noun} T${it.tier}` : it.name, have: groupCount(s, id), many, hint: many ? groupMembers(id).map((m) => ITEMS[m].name).join(', ') : '' };
}
