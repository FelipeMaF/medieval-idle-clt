import { useEffect, useRef, useState } from 'react';
import { classSetBonus, RECIPE_BY_ID, ZONE_BY_ID, TRAIN_BY_ID, PERICIAS, RARE_MULT, type PericiaId, gatherDurationMs, skillLevel, CRAFT_SKILLS, FOOD_BUFF_MS, SLOT_NAMES, goalText, GATHER_SKILLS, HAND_SKILLS, ITEMS, SKILLS, SPECS, type CraftSkillId, type GatherSkillId, type Report, type SkillId, type SpecId } from '@codex/core';
import type { SkinProps } from '../App.tsx';
import { CLOUD } from '../cloud.ts';
import { duration, num, pct, perHour, secs } from '../format.ts';
import {
  inputLabel, durability, gatherClosed, sellValue, activityQuests, staminaInfo, trainRows, dungeonsFor, dungeonsView, craftVerb, farmView, questGo, BAG_CAPACITY, BASIC_WEAPON, bagCount, craftRows, gearStatText, gearView, marketView, questsView, rewardText, currentActivity, foodEffectText, gatherRows, hpInfo, huntRows, inventoryRows, isUnlocked, skillInfo, slotOptions, totalLevel,
} from '../view.ts';
import { client } from '../client.ts';
import { MOBILE } from '../disguise.ts';
import { effectFor } from '../audio/effects.ts';
import { MusicButtons, MusicControls, SfxControls } from '../audio/MusicPanel.tsx';
import { useSfx } from '../audio/sfx.ts';
import { GameScene, type SceneProps, type WornGear } from './Scene.tsx';
import { Portrait } from './Portrait.tsx';
import { heldTool } from './held.ts';

/** Modo jogo: painéis, ícones e cor. Lê o mesmo estado do modo docs. */
export function ArtSkin(p: SkinProps) {
  const { state } = p.snap;
  const [menuOpen, setMenuOpen] = useState(false);
  const go = (pg: SkinProps['page']) => { p.setPage(pg); setMenuOpen(false); };
  const stage = useRef<HTMLDivElement>(null);
  const scene = sceneFor(p);
  const activity = currentActivity(state);
  const working = !!activity && !activity.full;
  useSfx(stage, { on: p.prefs.sfx && p.prefs.villageScene && working, volume: p.prefs.sfxVolume, effect: effectFor(scene.scene, scene.tool) });

  return (
    <div className="art">
      <header className="art-top">
        <button className="art-burger" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu">☰</button>
        {state.hero && p.switchCharacter
          ? <button type="button" className="art-hero-chip" onClick={p.switchCharacter} title="Trocar personagem">
              <Portrait race={state.hero.race} sex={state.hero.sex} look={state.hero.look} size={34} zoom /><span className="hide-sm">{state.hero.name}</span>
            </button>
          : <div className="art-logo"><span className="hide-sm">Medieval Idle CLT</span></div>}
        <div className="art-stat" title="Prata"><Coin /> {num(state.silver)}</div>
        <div className="art-stat" title="Nível total">⭐ {num(totalLevel(state))}</div>
        <div className="art-stat" title="Vida">❤️ {num(hpInfo(state).hp)}/{num(hpInfo(state).max)}</div>
        <div className="art-stat hide-sm" title="Stamina">⚡ {staminaInfo(state).value}/{staminaInfo(state).max}</div>
        <div className="art-stat hide-sm" title="Mochila">🎒 {num(bagCount(state))}{Number.isFinite(BAG_CAPACITY) ? `/${num(BAG_CAPACITY)}` : ''}</div>
        <button className="art-disguise" onClick={() => p.setPrefs({ ...p.prefs, villageScene: !p.prefs.villageScene })} title="Cena da vila (teste)">🏰</button>
        <MusicButtons prefs={p.prefs} setPrefs={p.setPrefs} />
        {!MOBILE && <button className="art-disguise" onClick={p.toggleSkin} title="Modo docs (Esc Esc)">📄</button>}
      </header>

      <div className="art-body">
        <nav className={`art-side ${menuOpen ? 'open' : ''}`}>
          <div className="art-side-title">Coleta</div>
          {GATHER_SKILLS.map((id) => (
            <SideItem key={id} active={p.page.name === 'habilidades' && p.page.skill === id} onClick={() => go({ name: 'habilidades', skill: id })}
              icon={gatherClosed(state, id) ? '🔒' : SKILLS[id].icon} label={SKILLS[id].name} level={gatherClosed(state, id) ? undefined : skillInfo(state, id).level} />
          ))}
          <div className="art-side-title">Produção</div>
          {CRAFT_SKILLS.map((id) => (
            <SideItem key={id} active={p.page.name === 'producao' && p.page.skill === id} onClick={() => go({ name: 'producao', skill: id })}
              icon={isUnlocked(state, id) ? SKILLS[id].icon : '🔒'} label={SKILLS[id].name} level={isUnlocked(state, id) ? skillInfo(state, id).level : undefined} />
          ))}
          <div className="art-side-title">Caçada</div>
          {SPECS.map((id) => (
            <SideItem key={id} active={p.page.name === 'cacada' && p.page.spec === id} onClick={() => go({ name: 'cacada', spec: id })}
              icon={SKILLS[id].icon} label={SKILLS[id].name} level={skillInfo(state, id).level} />
          ))}
          <div className="art-side-title">Perícias</div>
          <SideItem active={p.page.name === 'pericias'} onClick={() => go({ name: 'pericias', skill: p.page.name === 'pericias' ? p.page.skill : 'arrombar' })} icon="🗝" label="Perícias" level={PERICIAS.reduce((n, id) => n + skillInfo(state, id).level, 0)} />
          <div className="art-side-title">Herói</div>
          <SideItem active={p.page.name === 'missoes'} onClick={() => go({ name: 'missoes' })} icon="📜" label="Missões" badge={questsView(state).claimable} />
          <SideItem active={p.page.name === 'equipamento'} onClick={() => go({ name: 'equipamento' })} icon="🛡️" label="Equipamento" />
          <SideItem active={p.page.name === 'inventario'} onClick={() => go({ name: 'inventario' })} icon="🎒" label="Inventário" />
          <SideItem active={p.page.name === 'mercado'} onClick={() => go({ name: 'mercado' })} icon="⚖️" label="Mercado" />
          <div className="art-side-title">Mundo</div>
          <SideItem active={p.page.name === 'fazenda'} onClick={() => go({ name: 'fazenda' })} icon="🌻" label="Fazenda" />
          <SideItem active={p.page.name === 'dungeons'} onClick={() => go({ name: 'dungeons' })} icon="🗝️" label="Dungeons" />
          <div className="art-side-title">Conta</div>
          {p.switchCharacter && <SideItem active={false} onClick={() => { setMenuOpen(false); p.switchCharacter!(); }} icon="👥" label="Trocar personagem" />}
          <SideItem active={p.page.name === 'config'} onClick={() => go({ name: 'config' })} icon="⚙️" label="Configurações" />
          <div className="art-side-soon">Clã e Ranking: em breve</div>
        </nav>

        <main className="art-main">
          {p.prefs.villageScene
            ? <div className="stage" ref={stage}><GameScene {...scene} hero={state.hero} gear={wornGear(state)} working={working} /></div>
            : null}
          <ActivityBar {...p} />
          {questsView(state).claimable > 0 && p.page.name !== 'missoes' && (
            <div className="art-banner reward" onClick={() => p.setPage({ name: 'missoes' })}>🎁 {questsView(state).claimable} missão(ões) pronta(s) para resgatar</div>
          )}
          {p.guide?.note && <div className="art-banner info guide" role="status"><span>🧭 {p.guide.note}</span><button className="art-btn" onClick={() => p.setGuide(null)}>OK</button></div>}
          {p.snap.offline && <div className="art-banner warn">Sem conexão com o servidor. Tentando de novo…</div>}
          {p.snap.notice && <div className="art-banner" onClick={p.dismissNotice}>{p.snap.notice} <span className="muted">(tocar para fechar)</span></div>}
          {p.snap.error && <div className="art-banner warn" onClick={p.dismissError}>{p.snap.error} <span className="muted">(tocar para fechar)</span></div>}
          {p.page.name === 'habilidades' && <GatherPage {...p} skill={p.page.skill} />}
          {p.page.name === 'producao' && <CraftPage {...p} skill={p.page.skill} />}
          {p.page.name === 'cacada' && <HuntPage {...p} spec={p.page.spec} />}
          {p.page.name === 'inventario' && <InventoryPage {...p} />}
          {p.page.name === 'equipamento' && <GearPage {...p} />}
          {p.page.name === 'mercado' && <MarketPage {...p} />}
          {p.page.name === 'missoes' && <QuestsPage {...p} />}
          {p.page.name === 'fazenda' && <FarmPage {...p} />}
          {p.page.name === 'dungeons' && <DungeonsPage {...p} />}
          {p.page.name === 'pericias' && <PericiasPage {...p} skill={p.page.skill} />}
          {p.page.name === 'config' && <ConfigPage {...p} />}
        </main>
      </div>

      <LevelToast {...p} />
      {p.snap.awayReport && <AwayModal report={p.snap.awayReport} onClose={p.dismissReport} />}
      {!p.snap.awayReport && <WelcomeModal key={welcomeKey(p.snap.state)} {...p} />}
    </div>
  );
}

type SceneChoice = Omit<SceneProps, 'working'>;
/** Na caçada, roupa e arma da especialização em uso. */
const HUNT_LOOK: Record<SpecId, SceneChoice> = {
  guerreiro: { scene: 'cacada', tool: 'sword', anim: 'swing', outfit: 'guerreiro' },
  mago: { scene: 'cacada', tool: 'staff', anim: 'cast', outfit: 'mago' },
  arqueiro: { scene: 'cacada', tool: 'bow', anim: 'shoot', outfit: 'arqueiro' },
  clerigo: { scene: 'cacada', tool: 'holystaff', anim: 'cast', outfit: 'clerigo' },
};
const GATHER_SCENE: Record<GatherSkillId, SceneChoice> = {
  mineracao: { scene: 'mina', tool: 'pickaxe', anim: 'swing' },
  corte: { scene: 'bosque', tool: 'axe', anim: 'swing' },
  pesca: { scene: 'lago', tool: 'rod', anim: 'hold' },
  agricultura: { scene: 'plantacao', tool: 'hoe', anim: 'swing' },
};
const CRAFT_SCENE: Record<CraftSkillId, SceneChoice> = {
  serraria: { scene: 'serraria', tool: 'saw', anim: 'saw' },
  forja: { scene: 'forja', tool: 'hammer', anim: 'swing' },
  culinaria: { scene: 'cozinha', tool: 'spoon', anim: 'stir' },
  alquimia: { scene: 'alquimia', tool: 'spoon', anim: 'stir' },
};
const PERICIA_SCENE: Record<PericiaId, SceneChoice> = {
  arrombar: { scene: 'p-porta', tool: null, anim: 'shove' },
  cadeados: { scene: 'p-cadeado', tool: 'pick', anim: 'pick' },
  nadar: { scene: 'p-rio', tool: null, anim: 'push' },
  linguas: { scene: 'p-placa', tool: null, anim: 'hold' },
  malabarismo: { scene: 'p-trave', tool: null, anim: 'hold' },
  sobrevivencia: { scene: 'p-acampamento', tool: null, anim: 'hold' },
};

/** Cena do topo: a da atividade em curso; parado, a da tela aberta. */
function sceneFor(p: SkinProps): SceneChoice {
  return heldTool(p.snap.state, baseScene(p));
}
function baseScene(p: SkinProps): SceneChoice {
  const { state } = p.snap;
  const a = state.activity;
  if (a?.kind === 'gather') return GATHER_SCENE[a.actionId.split('_')[0] as GatherSkillId] ?? VILA;
  if (a?.kind === 'craft') return CRAFT_SCENE[RECIPE_BY_ID[a.recipeId]?.skill as CraftSkillId] ?? VILA;
  if (a?.kind === 'hunt') return { ...HUNT_LOOK[a.spec], tier: ZONE_BY_ID[a.zoneId]?.tier ?? 1 };
  if (a?.kind === 'train') return PERICIA_SCENE[TRAIN_BY_ID[a.actionId]?.skill as PericiaId] ?? VILA;
  const pg = p.page;
  if (pg.name === 'habilidades') return GATHER_SCENE[pg.skill];
  if (pg.name === 'producao') return CRAFT_SCENE[pg.skill];
  if (pg.name === 'cacada') return { ...HUNT_LOOK[pg.spec], tier: 1 };
  if (pg.name === 'pericias') return PERICIA_SCENE[pg.skill];
  if (pg.name === 'fazenda') return { scene: 'fazenda', tool: null, anim: 'hold', hens: state.farm?.galinheiro?.animals ?? 0 };
  return VILA;
}
const VILA: SceneChoice = { scene: 'vila', tool: 'sword', anim: 'swing' };

function SideItem(props: { active: boolean; onClick: () => void; icon: string; label: string; level?: number; badge?: number }) {
  return (
    <button className={`art-side-item ${props.active ? 'active' : ''}`} onClick={props.onClick}>
      <span className="ico">{props.icon}</span>
      <span className="lbl">{props.label}</span>
      {!!props.badge && <span className="art-badge">{props.badge}</span>}
      {props.level !== undefined && <span className="lvl">{props.level}</span>}
    </button>
  );
}

function ActivityBar(p: SkinProps) {
  const act = currentActivity(p.snap.state);
  const stop = p.snap.state.lastStop;
  const broken = p.snap.state.broken && ITEMS[p.snap.state.broken].name;
  if (!act) {
    const msg = stop === 'hp' ? 'A caçada parou: o HP chegou a 0. O herói está descansando para recuperar.'
      : stop === 'ingredientes' ? 'A produção parou: acabaram os ingredientes.'
      : stop === 'ferramenta' ? (broken ? `A coleta parou: ${broken} quebrou e não há reserva na mochila.` : 'A coleta parou: falta a ferramenta certa.')
      : stop === 'stamina' ? 'O treino parou: a Stamina acabou. Ela volta com o tempo.'
      : stop === 'concluido' ? 'Produção concluída: a quantidade pedida ficou pronta.'
      : 'O herói está parado. Escolha uma coleta, uma produção ou uma caçada.';
    return <div className={`art-activity idle ${stop ? 'stopped' : ''}`}>{msg}</div>;
  }
  const hp = hpInfo(p.snap.state);
  const quests = activityQuests(p.snap.state);
  const a = p.snap.state.activity;
  const toolSlot = a?.kind === 'gather' ? `ferramenta_${act.skill}` : null;
  const tool = toolSlot ? p.snap.state.gear[toolSlot] : null;
  return (
    <div className="art-activity">
      <span className="ico">{SKILLS[act.skill].icon}</span>
      <div className="grow">
        <div className="art-activity-label">{act.full ? 'Mochila cheia: venda ou libere espaço' : act.label}</div>
        <div className="bar"><div className="fill" style={{ width: pct(act.fraction) }} /></div>
        {act.kind === 'hunt' && <div className="bar hp" title="Vida"><div className="fill" style={{ width: pct(hp.fraction) }} /></div>}
        {tool && <Durability state={p.snap.state} itemId={tool} named />}
        {toolSlot && !tool && <div className="small warn-text">{broken && ITEMS[p.snap.state.broken!].slot === toolSlot ? `${broken} quebrou. ` : ''}Usando um pedaço de pau: 2× mais lento.</div>}
      </div>
      <span className="muted">{secs(act.durationMs)}</span>
      <button className="art-btn ghost" onClick={() => p.dispatch({ type: 'stop' })}>Parar</button>
      {quests.length > 0 && (
        <div className="art-act-quests">
          {quests.map((r) => (
            <button key={r.q.id} className={`art-act-quest ${r.done ? 'done' : ''}`} onClick={() => p.setPage({ name: 'missoes' })} title="Abrir Missões">
              <span className="tag">{r.main ? '📜 Principal' : '📅 Diária'}</span>
              <span className="qname">{r.main ? `${r.q.title}: ${goalText(r.q.goal)}` : r.q.title}</span>
              <div className="bar"><div className="fill quest" style={{ width: pct(Math.min(1, r.progress / r.target)) }} /></div>
              <span className="qnum">{r.done ? 'Pronta! Resgatar' : `${num(Math.min(r.progress, r.target))}/${num(r.target)}`}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Barra de durabilidade da ferramenta: coletas que faltam até quebrar e reservas iguais na mochila. */
function Durability({ state, itemId, named = false }: { state: SkinProps['snap']['state']; itemId: string; named?: boolean }) {
  const d = durability(state, itemId);
  if (!d) return null;
  return (
    <div className={`art-dur ${d.fraction < 0.2 ? 'low' : ''}`} title="Durabilidade: coletas até quebrar">
      <span className="small muted">{named ? `${ITEMS[itemId].name}: ` : 'Durabilidade: '}{num(d.left)}/{num(d.max)}{d.spares > 0 ? ` · ${d.spares} de reserva` : ''}</span>
      <div className="bar"><div className="fill" style={{ width: pct(d.fraction) }} /></div>
    </div>
  );
}

function SkillHeader({ state, id, children }: { state: SkinProps['snap']['state']; id: SkillId; children?: React.ReactNode }) {
  const info = skillInfo(state, id);
  return (
    <section className={`art-hero sk-${id}`}>
      <div className="art-hero-ico">{SKILLS[id].icon}</div>
      <div className="art-hero-info">
        <h2>{SKILLS[id].name}</h2>
        <div className="art-hero-lvl">Nível {info.level} <span className="muted">/ 100</span></div>
        <div className="bar big"><div className="fill" style={{ width: pct(info.fraction) }} /></div>
        <div className="muted small">{info.xpNeeded ? `${num(info.xpInLevel)} / ${num(info.xpNeeded)} XP até o nível ${info.level + 1}` : 'Nível máximo'}</div>
        {children}
      </div>
    </section>
  );
}

function Tabs({ tabs }: { tabs: Record<string, React.ReactNode> }) {
  const names = Object.keys(tabs);
  const [cur, setCur] = useState(names[0]);
  return (
    <div className="art-tabs">
      <div className="art-tab-row">
        {names.map((n) => <button key={n} className={n === cur ? 'active' : ''} onClick={() => setCur(n)}>{n}</button>)}
      </div>
      <div className="art-tab-body">{tabs[cur]}</div>
    </div>
  );
}

function GatherPage(p: SkinProps & { skill: GatherSkillId }) {
  const { state } = p.snap;
  const allRows = gatherRows(state, p.skill);
  const [showLocked, setShowLocked] = useState(false);
  const { rows: listed, hidden } = collapseLocked(allRows, (r) => r.locked, (r) => r.def.levelReq, showLocked);
  const rows = allRows;
  const lvl = skillInfo(state, p.skill).level;
  const speed = Math.round((1 - gatherDurationMs(rows[0].def, skillLevel(state, p.skill)) / rows[0].def.baseMs) * 100);
  return (
    <>
      <div className="art-cards">
        {GATHER_SKILLS.map((id) => {
          const info = skillInfo(state, id);
          return (
            <button key={id} className={`art-card ${id === p.skill ? 'active' : ''}`} onClick={() => p.setPage({ name: 'habilidades', skill: id })}>
              <span className="ico">{gatherClosed(state, id) ? '🔒' : SKILLS[id].icon}</span>
              <span className="name">{SKILLS[id].name}</span>
              <span className="lvl">{gatherClosed(state, id) ? 'Fechada' : `Nv ${info.level}`}</span>
              <div className="bar"><div className="fill" style={{ width: pct(info.fraction) }} /></div>
            </button>
          );
        })}
        {['Refino', 'Criação'].map((n) => (
          <div key={n} className="art-card locked"><span className="ico">❔</span><span className="name">A descobrir</span><span className="lvl muted">{n}</span></div>
        ))}
      </div>

      <SkillHeader state={state} id={p.skill}>
        <Tabs tabs={{
          Bônus: <p>Velocidade de coleta: <b>−{speed}%</b> no tempo da ação básica (0,5% por nível). {HAND_SKILLS.includes(p.skill) ? 'Sem ferramenta, o herói usa um pedaço de pau e leva o dobro do tempo.' : 'Sem ferramenta, esta coleta fica fechada.'}</p>,
          Equipamento: <p>{(() => { const id = state.gear[`ferramenta_${p.skill}`]; return id ? <>Equipada: <b>{ITEMS[id].name}</b>. Coleta recursos até T{Math.min(5, ITEMS[id].tier + 1)}; cada tier acima do recurso deixa a coleta 6% mais rápida.<Durability state={state} itemId={id} /></> : <>Sem ferramenta equipada. <a href="#" onClick={(e) => { e.preventDefault(); p.setPage({ name: 'equipamento' }); }}>Equipar</a></>; })()}</p>,
          Atributos: <p>Nível {lvl}. XP total: {num(state.xp[p.skill])}.</p>,
        }} />
      </SkillHeader>

      {gatherClosed(state, p.skill) && (
        <section className="art-panel art-closed">
          <b>🔒 {SKILLS[p.skill].name} abre quando você equipar a {ITEMS[`ferramenta_${p.skill}_t1`].name}.</b>
          <p className="small">{p.skill === 'pesca'
            ? 'A vara leva 2 cabos (Serraria) e 2 linhas (Forja). A linha vem do Linho, que a Agricultura libera no nível 5.'
            : 'A enxada leva 2 blocos de pedra (Forja) e 1 cabo (Serraria).'}</p>
          <button className="art-btn" onClick={() => {
            const g = questGo(state, { kind: 'equipar', slot: `ferramenta_${p.skill}`, minTier: 1 });
            p.setPage(g.page);
            if (g.cmd) p.dispatch(g.cmd);
            p.setGuide(g);
          }}>Ir para o próximo passo</button>
        </section>
      )}
      <section className="art-list">
        {listed.map((r) => (
          <div key={r.def.id} className={`art-row ${r.locked ? 'locked' : ''} ${r.active ? 'active' : ''}`}>
            <div className="art-row-main">
              <div className="art-row-name">{r.def.name} <span className="tier">T{r.def.tier}</span></div>
              <div className="art-row-meta">
                <span>Nível {r.def.levelReq}</span><span>{r.def.xp} XP</span><span>{secs(r.durationMs)}</span>
                <span className={r.byHand ? 'warn-text' : ''}>{r.byHand ? 'Com um pedaço de pau (2× mais lento)' : r.tool.name}</span><span>{num(perHour(r.durationMs))}/h</span>
              </div>
            </div>
            {r.locked
              ? <span className="art-lock">🔒 Nv {r.def.levelReq}</span>
              : r.needsTool
                ? <span className="art-lock">🔒 {r.tool.name}</span>
                : r.active
                  ? <span className="art-running">Coletando</span>
                  : <button className="art-btn" onClick={() => p.dispatch({ type: 'gather', actionId: r.def.id })}>Iniciar</button>}
          </div>
        ))}
        <ShowLocked hidden={hidden} show={showLocked} toggle={() => setShowLocked((v) => !v)} noun="opções bloqueadas" />
      </section>
    </>
  );
}

type CraftCat = 'todas' | 'refino' | 'ferramentas' | 'armaduras' | 'armas' | 'outros';
const CRAFT_CATS: [CraftCat, string][] = [['todas', 'Todas'], ['refino', 'Refino'], ['ferramentas', 'Ferramentas'], ['armaduras', 'Armaduras'], ['armas', 'Armas'], ['outros', 'Outros']];
function craftCat(recipeId: string, output: string): CraftCat {
  const slot = ITEMS[output].slot;
  if (recipeId.startsWith('refinar_')) return 'refino';
  if (slot?.startsWith('ferramenta_')) return 'ferramentas';
  if (slot === 'arma') return 'armas';
  if (slot) return 'armaduras';
  return 'outros';
}

function CraftPage(p: SkinProps & { skill: CraftSkillId }) {
  const { state } = p.snap;
  const def = SKILLS[p.skill];
  const [showLocked, setShowLocked] = useState(false);
  const [cat, setCat] = useState<CraftCat>('todas');
  /** Filtro por classe em Armaduras e Armas. Peças genéricas (T2+) aparecem em todas as classes. */
  const [cls, setCls] = useState<SpecId | 'todas'>('todas');
  const byClass = cat === 'armaduras' || cat === 'armas';
  if (!isUnlocked(state, p.skill)) {
    const u = def.unlock!;
    return (
      <section className="art-panel">
        <h2>🔒 {def.name}</h2>
        <p>Libera quando {SKILLS[u.skill].name} chegar ao nível {u.level} (agora: {skillInfo(state, u.skill).level}).</p>
      </section>
    );
  }
  const all = craftRows(state, p.skill)
    .filter((r) => cat === 'todas' || p.skill !== 'forja' || craftCat(r.def.id, r.def.output) === cat)
    .filter((r) => !byClass || cls === 'todas' || !ITEMS[r.def.output].classSet || ITEMS[r.def.output].classSet === cls);
  // Só as receitas liberadas e as do próximo nível; o resto fica atrás de um botão (lista curta, melhor no celular).
  const nextLevel = Math.min(...all.filter((r) => r.locked).map((r) => r.def.levelReq));
  const rows = showLocked ? all : all.filter((r) => !r.locked || r.def.levelReq === nextLevel);
  const hidden = all.length - rows.length;
  return (
    <>
      <SkillHeader state={state} id={p.skill}>
        <Tabs tabs={{
          Bônus: <p>{{ serraria: 'Transforma madeira em cabos e tábuas. Os cabos viram ferramentas na Forja; as tábuas, armas e construções da Fazenda.', forja: 'Ferramentas, armaduras e armas feitas com o que você coleta. Cada ferramenta leva o minério refinado e o cabo do tier dela, e as de tier maior duram mais. Armadura T1 e armas vêm em versões de cada classe: cada peça da classe dá +2,5% de dano a ela, e a arma +10%.', culinaria: 'Comidas dão buff de 30 min na caçada. Coloque no slot de comida.', alquimia: 'Poções curam sozinhas quando o HP cai abaixo da % escolhida.' }[p.skill]}</p>,
          Equipamento: <p>{{ serraria: 'Bancada e serrote básicos.', forja: 'Bigorna básica.', culinaria: 'Fogareiro básico.', alquimia: 'Caldeirão básico.' }[p.skill]}</p>,
          Atributos: <p>Nível {skillInfo(state, p.skill).level}. XP total: {num(state.xp[p.skill])}.</p>,
        }} />
      </SkillHeader>
      {p.skill === 'forja' && (
        <div className="art-chips">
          {CRAFT_CATS.map(([id, label]) => (
            <button key={id} className={`art-chip ${cat === id ? 'on' : ''}`} onClick={() => setCat(id)}>{label}</button>
          ))}
        </div>
      )}
      {p.skill === 'forja' && byClass && (
        <div className="art-chips art-subchips" role="group" aria-label="Filtrar por classe">
          {(['todas', ...SPECS] as const).map((id) => (
            <button key={id} className={`art-chip small ${cls === id ? 'on' : ''}`} aria-pressed={cls === id} onClick={() => setCls(id)}>
              {id === 'todas' ? 'Todas as classes' : <>{SKILLS[id].icon} {SKILLS[id].name}</>}
            </button>
          ))}
        </div>
      )}
      <section className="art-list">
        {rows.map((r) => {
          const out = ITEMS[r.def.output];
          return (
            <div key={r.def.id} className={`art-row ${r.locked ? 'locked' : ''} ${r.active ? 'active' : ''}`}>
              <div className="art-row-main">
                <div className="art-row-name">{r.def.name} <span className="tier">T{r.def.tier}</span></div>
                <div className="art-row-meta">
                  <span>Nível {r.def.levelReq}</span><span>{r.def.xp} XP</span><span>{secs(r.durationMs)}</span>
                  <span>{out.kind === 'pocao' ? `Cura ${out.healPct}% do HP` : out.slot ? gearStatText(out.id) : foodEffectText(out.id)}</span>
                </div>
                <div className="art-row-meta">
                  {Object.entries(r.def.inputs).map(([id, q]) => (
                    (() => { const l = inputLabel(state, id); return <span key={id} className={l.have < q ? 'warn-text' : ''} title={l.many ? `Qualquer um serve: ${l.hint}` : undefined}>{q}× {l.name} ({num(l.have)})</span>; })()
                  ))}
                </div>
              </div>
              {r.locked
                ? <span className="art-lock">🔒 Nv {r.def.levelReq}</span>
                : r.active
                  ? <span className="art-running">{craftVerb(p.skill)}</span>
                  : r.canMake
                    ? <CraftQty max={r.batches} onStart={(qty) => p.dispatch({ type: 'craft', recipeId: r.def.id, qty })} />
                    : <button className="art-btn" disabled>Sem ingredientes</button>}
            </div>
          );
        })}
        {(hidden > 0 || showLocked) && (
          <button className="art-btn ghost" onClick={() => setShowLocked((v) => !v)}>
            {showLocked ? 'Esconder as bloqueadas' : `Mostrar mais ${hidden} receitas bloqueadas`}
          </button>
        )}
      </section>
    </>
  );
}

/** Quadradinhos de comida e poção ao lado do herói, com a % da auto-poção. */
function Consumables(p: SkinProps) {
  const { state } = p.snap;
  const hp = hpInfo(state);
  const slot = (kind: 'food' | 'potion') => {
    const cur = state.slots[kind];
    const opts = slotOptions(state, kind);
    const qty = cur ? state.inventory[cur] ?? 0 : 0;
    return (
      <div className={`art-slot ${cur && qty > 0 ? 'filled' : ''}`}>
        <div className="art-slot-box">{kind === 'food' ? '🍲' : '🧪'}<span className="art-slot-qty">{cur ? qty : ''}</span></div>
        <div className="art-slot-info">
          <div className="small muted">{kind === 'food' ? 'Comida' : 'Poção'}</div>
          <select value={cur ?? ''} onChange={(e) => p.dispatch({ type: 'slot', slot: kind, itemId: e.target.value || null })}>
            <option value="">Vazio</option>
            {cur && !opts.some((o) => o.item.id === cur) && <option value={cur}>{ITEMS[cur].name} (0)</option>}
            {opts.map((o) => <option key={o.item.id} value={o.item.id}>{o.item.name} ({o.qty})</option>)}
          </select>
          <div className="small muted">{cur ? (kind === 'food' ? foodEffectText(cur) : `Cura ${ITEMS[cur].healPct}% do HP`) : opts.length ? 'Escolha um item' : kind === 'food' ? 'Faça na Culinária' : 'Faça na Alquimia'}</div>
        </div>
      </div>
    );
  };
  return (
    <section className="art-consumables">
      <div className="art-hp">
        <div className="row"><b>❤️ Vida</b><span className="muted">{num(hp.hp)} / {num(hp.max)}</span></div>
        <div className="bar hp big"><div className="fill" style={{ width: pct(hp.fraction) }} /></div>
        {state.buff && <div className="small">Buff: {ITEMS[state.buff.itemId].name}, {foodEffectText(state.buff.itemId)} ({duration(Math.max(0, state.buff.remainingMs))} de {duration(FOOD_BUFF_MS)})</div>}
      </div>
      {slot('food')}
      {slot('potion')}
      <label className="art-auto">
        <span className="small">Usar poção abaixo de <b>{state.autoPotionPct}%</b> do HP</span>
        <input type="range" min={0} max={90} step={5} value={state.autoPotionPct} onChange={(e) => p.dispatch({ type: 'autoPotion', pct: Number(e.target.value) })} />
      </label>
    </section>
  );
}

function HuntPage(p: SkinProps & { spec: SpecId }) {
  const { state } = p.snap;
  const [showLocked, setShowLocked] = useState(false);
  const lvlNow = skillLevel(state, p.spec);
  const { rows, hidden } = collapseLocked(huntRows(state, p.spec), (r) => r.def.recommendedLevel > lvlNow, (r) => r.def.recommendedLevel, showLocked);
  return (
    <>
      <div className="art-cards">
        {SPECS.map((id) => {
          const info = skillInfo(state, id);
          return (
            <button key={id} className={`art-card ${id === p.spec ? 'active' : ''}`} onClick={() => p.setPage({ name: 'cacada', spec: id })}>
              <span className="ico">{SKILLS[id].icon}</span>
              <span className="name">{SKILLS[id].name}</span>
              <span className="lvl">Nv {info.level}</span>
              <div className="bar"><div className="fill" style={{ width: pct(info.fraction) }} /></div>
            </button>
          );
        })}
      </div>

      <SkillHeader state={state} id={p.spec}>
        <Tabs tabs={{
          Equipamento: <p>{(() => {
            const w = state.gear.arma ? ITEMS[state.gear.arma] : null;
            const bonus = classSetBonus(state, p.spec);
            return <>Arma: <b>{w?.classSet === p.spec ? w.name : `${BASIC_WEAPON[p.spec]} (básica)`}</b>. {bonus > 0 ? <>Bônus de classe: <b>+{String(bonus).replace('.', ',')}% de dano</b> (abates mais rápidos). </> : 'Sem bônus de classe: forje a arma e o conjunto da classe. '}A XP de cada abate vai para a especialização da arma usada.</>;
          })()}</p>,
          Bônus: <p>Acima do nível recomendado da zona, cada nível deixa o abate 1% mais rápido (até 50%) e tira 20% do dano: com 5 níveis acima, o monstro não tira mais HP. Abaixo, o abate fica 4% mais lento por nível.</p>,
          Atributos: <p>Nível {skillInfo(state, p.spec).level}. XP total: {num(state.xp[p.spec])}. Vida máxima: {num(hpInfo(state).max)} (sobe com a maior especialização).</p>,
        }} />
      </SkillHeader>
      <Consumables {...p} />

      <section className="art-list">
        {rows.map((r) => (
          <div key={r.def.id} className={`art-row ${r.active ? 'active' : ''}`}>
            <div className="art-row-main">
              <div className="art-row-name">{r.def.name} <span className="tier">T{r.def.tier}</span></div>
              <div className="art-row-meta">
                <span className={r.underLevel ? 'warn-text' : ''}>Nível rec. {r.def.recommendedLevel}</span>
                <span>{r.def.xpPerKill} XP/abate</span><span>{secs(r.durationMs)}/abate</span>
                <span className={r.damage > 0 ? '' : 'ok-text'}>{r.damage > 0 ? `−${r.damage.toFixed(1)} HP/abate` : 'Sem dano'}</span>
                <span><Coin /> {r.def.silver[0]}–{r.def.silver[1]}</span><span>{ITEMS[r.def.hideItem].name}</span>
              </div>
            </div>
            {r.active
              ? <span className="art-running">Caçando</span>
              : <button className="art-btn" onClick={() => p.dispatch({ type: 'hunt', zoneId: r.def.id, spec: p.spec })}>Caçar</button>}
          </div>
        ))}
        <ShowLocked hidden={hidden} show={showLocked} toggle={() => setShowLocked((v) => !v)} noun="zonas acima do seu nível" />
      </section>
    </>
  );
}

function SLOT_ICON(slot?: string) {
  return slot ? SLOT_NAMES[slot]?.icon ?? '' : '';
}

function GearSlotBox(p: SkinProps & { slot: string; meta: { name: string; icon: string }; itemId: string | null; area?: string }) {
  const it = p.itemId ? ITEMS[p.itemId] : null;
  return (
    <div className={`art-gear-slot ${it ? 'filled' : ''}`} style={p.area ? { gridArea: p.area } : undefined}>
      <div className="art-gear-ico">{p.meta.icon}{it && <span className="tier">T{it.tier}</span>}</div>
      <div className="art-gear-info">
        <div className="small muted">{p.meta.name}</div>
        <div className="art-gear-name">{it ? it.name : p.slot === 'arma' ? 'Básica da especialização' : 'Vazio'}</div>
        {it?.uses && <Durability state={p.snap.state} itemId={it.id} />}
        {it ? <div className="small muted">{gearStatText(it.id)}</div> : p.slot === 'arma' && <div className="small muted">Sem bônus. Forje a arma da sua classe.</div>}
      </div>
      {it && <button className="art-btn ghost small" onClick={() => p.dispatch({ type: 'unequip', slot: p.slot })}>Tirar</button>}
    </div>
  );
}

function GearPage(p: SkinProps) {
  const { state } = p.snap;
  const g = gearView(state);
  const areas: Record<string, string> = { capacete: 'head', peitoral: 'chest', luvas: 'hand', botas: 'feet', arma: 'weapon' };
  // Vindo do Ir de uma missão "equipar": destaca a peça e rola até ela (no celular a mochila fica lá embaixo).
  const focus = p.page.name === 'equipamento' && p.page.focus && (state.inventory[p.page.focus] ?? 0) > 0 ? p.page.focus : null;
  const focusRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus) setTimeout(() => focusRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 350);
  }, [focus]);
  return (
    <>
      <div className="art-gear">
        <section className="art-panel">
          <h2>Equipamento</h2>
          <div className="art-doll">
            {g.armor.map((s) => <GearSlotBox key={s.slot} {...p} slot={s.slot} meta={s.meta} itemId={s.item?.id ?? null} area={areas[s.slot]} />)}
          </div>
          <p className="small">Vida máxima: <b>{num(g.maxHp)}</b> · Redução de dano da armadura: <b>{g.defense}%</b>{g.totalDefense !== g.defense ? ` (com comida: ${g.totalDefense}%)` : ''}</p>
          {g.setBonus.length > 0 && <p className="small">Bônus de classe (armadura e arma): {g.setBonus.map((b) => `+${String(b.pct).replace('.', ',')}% de dano de ${SKILLS[b.spec].name}`).join(' · ')}</p>}
        </section>
        <section className="art-panel">
          <h2>Ferramentas</h2>
          <div className="art-tools">
            {g.tools.map((s) => <GearSlotBox key={s.slot} {...p} slot={s.slot} meta={s.meta} itemId={s.item?.id ?? null} />)}
          </div>
          <p className="small muted">Cada ferramenta abre o recurso do tier seguinte (a de pedra já tira cobre). Ela gasta 1 de durabilidade por coleta e, ao quebrar, o herói pega a reserva da mochila.</p>
        </section>
      </div>

      <section className="art-panel" style={{ marginBottom: 14 }}>
        <h2>Mochila de equipamentos</h2>
        {g.owned.length === 0 && <p className="muted">Nada guardado. Forje na Forja ou compre no Mercado.</p>}
        <div className="art-inv">
          {g.owned.map(({ item, qty, canEquip }) => (
            <div key={item.id} className={`art-inv-item ${focus === item.id ? 'focus' : ''}`} ref={focus === item.id ? focusRef : undefined}>
              <div className="art-row-name">{item.name} <span className="tier">T{item.tier}</span></div>
              <div className="muted small">{gearStatText(item.id)} · {qty} un.</div>
              {!canEquip && <div className="small warn-text">Requer nível {item.levelReq}{item.toolFor ? ` em ${SKILLS[item.toolFor].name}` : ' em uma especialização'}</div>}
              <div className="row">
                <button className="art-btn" disabled={!canEquip} onClick={() => p.dispatch({ type: 'equip', itemId: item.id })}>Equipar</button>
                <button className="art-btn ghost" onClick={() => p.dispatch({ type: 'sell', itemId: item.id, qty: 1 })}>Vender (<Coin /> {sellValue(state, item.id, 1)})</button>
              </div>
            </div>
          ))}
        </div>
      </section>


    </>
  );
}

function InventoryPage(p: SkinProps) {
  const rows = inventoryRows(p.snap.state);
  return (
    <section className="art-panel">
      <h2>Inventário</h2>
      <p className="muted">Mochila: {num(bagCount(p.snap.state))} itens{Number.isFinite(BAG_CAPACITY) ? ` de ${num(BAG_CAPACITY)}. Mochila cheia faz o herói parar de render.` : ' (sem limite por enquanto).'} Para vender, use o <a href="#" onClick={(e) => { e.preventDefault(); p.setPage({ name: 'mercado' }); }}>Mercado</a>.</p>
      {rows.length === 0 && <p>A mochila está vazia.</p>}
      <div className="art-inv">
        {rows.map(({ item, qty }) => (
          <div key={item.id} className="art-inv-item">
            <div className="art-row-name">{SLOT_ICON(item.slot)} {item.name} <span className="tier">T{item.tier}</span></div>
            <div className="muted small">{num(qty)} un.{item.slot ? ` · ${gearStatText(item.id)}` : item.food ? ` · ${foodEffectText(item.id)}` : item.healPct ? ` · cura ${item.healPct}%` : ''}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function MarketPage(p: SkinProps) {
  const { state } = p.snap;
  const market = marketView(state);
  const rows = inventoryRows(state);
  const total = rows.reduce((s, r) => s + (r.item.noNpcSell ? 0 : r.qty * r.item.price), 0);
  return (
    <>
      <section className="art-panel" style={{ marginBottom: 14 }}>
        <h2>Mercado de jogadores</h2>
        <p className="muted small">Equipamento não é vendido por NPC: vem da <a href="#" onClick={(e) => { e.preventDefault(); p.setPage({ name: 'producao', skill: 'forja' }); }}>Forja</a>, de dungeons ou de outros jogadores. Por enquanto os anúncios são simulados e mudam a cada hora. Prata: <Coin /> {num(state.silver)}</p>
        {market.length === 0 && <p>Nenhum anúncio agora. Volte na próxima hora.</p>}
        <div className="art-list">
          {market.map((l) => (
            <div key={l.id} className="art-row">
              <div className="art-row-main">
                <div className="art-row-name">{SLOT_ICON(l.item.slot)} {l.item.name} <span className="tier">T{l.item.tier}</span></div>
                <div className="art-row-meta">
                  <span>{gearStatText(l.item.id)}</span><span>Vendedor: {l.seller}</span><span>Some em {duration(l.expiresInMs)}</span>
                  {!l.canEquip && <span className="warn-text">Requer nível {l.item.levelReq}</span>}
                </div>
              </div>
              <button className="art-btn" disabled={!l.affordable} onClick={() => p.dispatch({ type: 'buyListing', listingId: l.id })}><Coin /> {num(l.price)}</button>
            </div>
          ))}
        </div>
      </section>
      <section className="art-panel">
        <h2>Vender ao comerciante</h2>
        <p className="muted small">O comerciante NPC compra recursos, comidas, poções e equipamento forjado a preço fixo. Equipamento de dungeon não é aceito.</p>
        {rows.length === 0 && <p>A mochila está vazia.</p>}
        <div className="art-inv">
          {rows.map(({ item, qty }) => (
            <div key={item.id} className="art-inv-item">
              <div className="art-row-name">{SLOT_ICON(item.slot)} {item.name} <span className="tier">T{item.tier}</span></div>
              <div className="muted small">{num(qty)} un. · <Coin /> {item.price} cada</div>
              {item.noNpcSell ? <div className="small warn-text">Item de dungeon: só entre jogadores</div> : (
                <div className="row">
                  <button className="art-btn ghost" onClick={() => p.dispatch({ type: 'sell', itemId: item.id, qty: 1 })}>Vender 1</button>
                  <button className="art-btn" onClick={() => p.dispatch({ type: 'sell', itemId: item.id, qty })}>Vender tudo</button>
                </div>
              )}
            </div>
          ))}
        </div>
        {rows.length > 0 && <p>Valor total no comerciante: <Coin /> {num(total)}</p>}
      </section>
    </>
  );
}

type QuestRow = NonNullable<ReturnType<typeof questsView>['main']>;

function QuestCard(p: SkinProps & { r: QuestRow; label?: string }) {
  const { r } = p;
  const goTo = () => {
    const g = questGo(p.snap.state, r.q.goal, r.target - r.progress);
    p.setPage(g.page);
    if (g.cmd) p.dispatch(g.cmd);
    p.setGuide(g);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <div className={`art-quest ${r.done && !r.claimed ? 'ready' : ''} ${r.claimed ? 'claimed' : ''}`}>
      <div className="art-row-main">
        {p.label && <div className="small muted">{p.label}</div>}
        <div className="art-row-name">{r.q.title}</div>
        {r.q.title !== goalText(r.q.goal) && <div className="small">{goalText(r.q.goal)}</div>}
        {r.q.hint && <div className="small muted">{r.q.hint}</div>}
        <div className="bar" style={{ marginTop: 6 }}><div className="fill" style={{ width: pct(r.progress / r.target) }} /></div>
        <div className="small muted">{num(r.progress)} / {num(r.target)} · Recompensa: {rewardText(r.q.reward)}</div>
      </div>
      {r.claimed ? <span className="art-running">Resgatada</span>
        : r.done
          ? <button className="art-btn" onClick={() => p.dispatch({ type: 'claimQuest', questId: r.q.id })}>Resgatar</button>
          : <div className="art-quest-btns">
              <button className="art-btn ghost" onClick={goTo}>Ir</button>
              <button className="art-btn" disabled>Resgatar</button>
            </div>}
    </div>
  );
}

function QuestsPage(p: SkinProps) {
  const v = questsView(p.snap.state);
  return (
    <>
      <section className="art-panel" style={{ marginBottom: 14 }}>
        <h2>📜 Missão principal</h2>
        <p className="muted small">Opcional. Ela mostra um caminho para evoluir as habilidades; ao resgatar, abre a próxima.</p>
        {v.main ? <QuestCard {...p} r={v.main} label={`Missão ${v.mainNumber} de ${v.mainTotal}`} /> : <p>Você concluiu todas as missões principais desta versão. Novas em breve.</p>}
      </section>
      <section className="art-panel">
        <h2>📅 Missões diárias</h2>
        <p className="muted small">5 por dia, sorteadas. Novas em {duration(v.nextDailyInMs)}.</p>
        <div className="art-list">{v.dailies.map((r) => <QuestCard key={r.q.id} {...p} r={r} />)}</div>
      </section>
    </>
  );
}

function ConfigPage(p: SkinProps) {
  const s = p.snap.session!;
  return (
    <section className="art-panel">
      <h2>Configurações</h2>
      {!MOBILE && <label className="check"><input type="checkbox" checked={p.prefs.alwaysDocs} onChange={(e) => p.setPrefs({ ...p.prefs, alwaysDocs: e.target.checked })} /> Sempre abrir no modo docs</label>}
      <label className="check"><input type="checkbox" checked={p.prefs.villageScene} onChange={(e) => p.setPrefs({ ...p.prefs, villageScene: e.target.checked })} /> Cena animada da vila no topo (teste de estilo)</label>
      <h3>Música</h3>
      <MusicControls prefs={p.prefs} setPrefs={p.setPrefs} />
      <h3>Efeitos sonoros</h3>
      <SfxControls prefs={p.prefs} setPrefs={p.setPrefs} />
      {!MOBILE && <label className="check"><input type="checkbox" checked={p.prefs.hideOnLeave} onChange={(e) => p.setPrefs({ ...p.prefs, hideOnLeave: e.target.checked })} /> Trocar para docs ao sair do app ou da aba</label>}
      {MOBILE ? <p className="muted">No celular o jogo abre sempre no modo jogo.</p> : <p className="muted">Trocar de modo: botão 📄 no topo ou Esc duas vezes.</p>}
      <p className="muted small">Versão do protótipo: {__BUILD__}</p>
      <Diagnostics state={p.snap.state} />
      <p>{s.kind === 'online' ? `Conta: ${s.username} (sincronizada entre aparelhos)`
        : s.kind === 'cloud' ? `Conta: ${s.auth.email} (sincronizada entre aparelhos)`
        : 'Sem conta: o progresso fica só neste aparelho.'}</p>
      {s.kind === 'guest' && CLOUD && <p className="muted small">Crie uma conta para jogar em outro navegador ou no celular. Se a conta for nova, ela começa com este progresso.</p>}
      <div className="art-actions">
        {p.switchCharacter && <button className="art-btn ghost" onClick={p.switchCharacter}>Trocar personagem</button>}
        <button className="art-btn ghost" onClick={p.logout}>{s.kind === 'guest' && CLOUD ? 'Entrar ou criar conta' : 'Sair'}</button>
      </div>
    </section>
  );
}

function LevelToast(p: SkinProps) {
  const ev = p.snap.events[0];
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    if (!ev) return;
    setShown(ev.id);
    const t = setTimeout(() => setShown(null), 3000);
    return () => clearTimeout(t);
  }, [ev]);
  if (!ev || shown !== ev.id) return null;
  return <div className="art-toast">{SKILLS[ev.skill].icon} {SKILLS[ev.skill].name} subiu para o nível {ev.level}!</div>;
}

/** Marca por personagem: cada herói novo vê as boas-vindas uma vez (antes era uma marca só por aparelho). */
const welcomeKey = (state: SkinProps['snap']['state']) => `codex.welcome.${state.hero?.id ?? state.createdAt}`;

/** Boas-vindas num jogo novo: oferece seguir as missões. Aparece na primeira vez que cada personagem abre o jogo. */
function WelcomeModal(p: SkinProps) {
  const { state } = p.snap;
  const WELCOME_KEY = welcomeKey(state);
  const [open, setOpen] = useState(() => {
    try { return !localStorage.getItem(WELCOME_KEY) && state.quests.main === 0 && state.quests.mainProgress === 0; } catch { return false; }
  });
  if (!open) return null;
  const first = questsView(state).main;
  const close = () => { try { localStorage.setItem(WELCOME_KEY, '1'); } catch { /* sem armazenamento: só fecha */ } setOpen(false); };
  const start = () => {
    if (first) {
      const g = questGo(state, first.q.goal);
      p.setPage(g.page);
      if (g.cmd) p.dispatch(g.cmd);
      p.setGuide(g);
    }
    close();
  };
  return (
    <div className="art-modal-bg">
      <div className="art-modal welcome">
        <h2>Bem-vindo, aventureiro!</h2>
        <p>Seu herói começa sem nada: sem ferramentas, sem armadura e sem prata. Tudo vem do que você coleta, produz e caça.</p>
        <p>O melhor jeito de aprender é seguir as <b>📜 Missões</b>. A missão principal mostra o próximo passo, e o botão <b>Ir</b> leva você até a tela certa e já começa a ação.</p>
        {first && <div className="art-quest welcome-q"><b>Primeira missão: {first.q.title}</b><div className="muted small">{first.q.hint}</div></div>}
        <div className="row welcome-btns">
          <button className="art-btn" onClick={start}>Começar a primeira missão</button>
          <button className="art-btn ghost" onClick={() => { p.setPage({ name: 'missoes' }); close(); }}>Ver as missões</button>
        </div>
        <p className="muted small">O jogo continua rodando mesmo com a aba fechada, por até 8 h.</p>
      </div>
    </div>
  );
}

function AwayModal({ report, onClose }: { report: Report; onClose: () => void }) {
  const xp = Object.entries(report.xp) as [SkillId, number][];
  const items = Object.entries(report.items);
  return (
    <div className="art-modal-bg">
      <div className="art-modal">
        <h2>Enquanto você estava fora…</h2>
        <p className="muted">Fora por {duration(report.elapsedMs)}{report.capped ? ` (rendeu só ${duration(report.effectiveMs)}, o limite offline)` : ''}.</p>
        <ul>
          <li>{num(report.actions)} ações concluídas</li>
          {xp.map(([id, v]) => <li key={id}>{SKILLS[id].icon} {SKILLS[id].name}: +{num(v)} XP</li>)}
          {report.levelUps.map((l) => <li key={l.skill}>⭐ {SKILLS[l.skill].name}: nível {l.from} → {l.to}</li>)}
          {report.silver > 0 && <li><Coin /> +{num(report.silver)} de prata</li>}
          {items.map(([id, q]) => <li key={id}>+{num(q)} {ITEMS[id].name}</li>)}
          {Object.entries(report.used).map(([id, q]) => <li key={`u${id}`} className="muted">−{num(q)} {ITEMS[id].name}</li>)}
          {Object.entries(report.broken ?? {}).map(([id, q]) => <li key={`b${id}`} className="warn-text">🔧 {ITEMS[id].name} quebrou{q > 1 ? ` (${num(q)}×)` : ''}</li>)}
          {report.stopped === 'hp' && <li className="warn-text">O HP chegou a 0 e a caçada parou.</li>}
          {report.stopped === 'ingredientes' && <li className="warn-text">Acabaram os ingredientes e a produção parou.</li>}
          {report.stopped === 'stamina' && <li className="warn-text">A Stamina acabou e o treino parou.</li>}
          {report.stopped === 'concluido' && <li>A produção terminou a quantidade pedida.</li>}
          {report.stopped === 'ferramenta' && <li className="warn-text">Faltou a ferramenta certa e a coleta parou.</li>}
          {report.bagFull && <li className="warn-text">A mochila encheu e o herói parou.</li>}
        </ul>
        <button className="art-btn" onClick={onClose}>Recolher</button>
      </div>
    </div>
  );
}

function FarmPage(p: SkinProps) {
  const { state } = p.snap;
  const farm = farmView(state);
  return (
    <>
      <section className="art-panel" style={{ marginBottom: 14 }}>
        <h2>🌻 Fazenda</h2>
        <p className="muted small">Construa com o que você coleta e produz. Os animais trabalham sozinhos, ao mesmo tempo que o herói, e também enquanto você está fora (até 8 h). Eles comem da mochila.</p>
      </section>
      {farm.map((f) => (
        <section key={f.b.id} className="art-panel" style={{ marginBottom: 14 }}>
          <h2>{f.b.icon} {f.b.name} {!f.unlocked && <span className="art-lock">🔒 {SKILLS[f.b.unlock.skill].name} {f.b.unlock.level}</span>}</h2>
          {!f.built ? (
            <>
              <p className="small">Abriga até {f.b.capacity} {f.b.animal.name.toLowerCase()}s. Cada uma come 1 {ITEMS[f.b.animal.feed].name} e bota 1 {ITEMS[f.b.animal.produce].name} a cada {duration(f.b.animal.everyMs)}.</p>
              <div className="art-cost">
                {f.cost.map((c) => (
                  <span key={c.item.id} className={c.have < c.need ? 'warn-text' : ''}>{c.need}× {c.item.name} ({num(c.have)})</span>
                ))}
                <span className={state.silver < f.b.silver ? 'warn-text' : ''}><Coin /> {f.b.silver}</span>
              </div>
              <button className="art-btn" disabled={!f.build.ok} onClick={() => p.dispatch({ type: 'build', buildingId: f.b.id })}>{f.build.ok ? 'Construir' : f.build.reason}</button>
            </>
          ) : (
            <>
              <div className="art-farm-pen">
                {Array.from({ length: f.b.capacity }, (_, i) => (
                  <div key={i} className={`art-farm-slot ${i < f.state!.animals ? 'on' : ''}`}>{i < f.state!.animals ? f.b.icon : '·'}</div>
                ))}
              </div>
              <div className="art-row-meta">
                <span>{f.state!.animals} de {f.b.capacity} {f.b.animal.name.toLowerCase()}s</span>
                <span>{num(f.perHour)} {ITEMS[f.b.animal.produce].name.toLowerCase()}s/h</span>
                <span className={f.feedQty === 0 && f.state!.animals > 0 ? 'warn-text' : ''}>Ração: {num(f.feedQty)} {ITEMS[f.b.animal.feed].name}{f.state!.animals > 0 && f.feedQty > 0 ? ` (dura ${duration(f.feedLastsMs)})` : ''}</span>
                {f.state!.animals > 0 && f.feedQty > 0 && <span>Próximo em {duration(f.nextInMs)}</span>}
              </div>
              {f.state!.hungry && <p className="small warn-text">As {f.b.animal.name.toLowerCase()}s estão com fome: colha {ITEMS[f.b.animal.feed].name} na Agricultura.</p>}
              <div className="row" style={{ marginTop: 10 }}>
                <button className="art-btn" disabled={f.state!.animals >= f.b.capacity || state.silver < f.b.animal.price} onClick={() => p.dispatch({ type: 'buyAnimal', buildingId: f.b.id })}>
                  Comprar {f.b.animal.name.toLowerCase()} (<Coin /> {f.b.animal.price})
                </button>
              </div>
            </>
          )}
        </section>
      ))}
      <section className="art-panel">
        <h2>Em breve</h2>
        <p className="muted small">Mais construções (chiqueiro, estábulo, colmeia…) e, quem sabe, um modo de plantio.</p>
      </section>
    </>
  );
}

function DungeonsPage(p: SkinProps) {
  const { state } = p.snap;
  return (
    <>
      <section className="art-panel" style={{ marginBottom: 14 }}>
        <h2>🗝️ Dungeons</h2>
        <p className="muted small">Em breve. Chefes derrubam conjuntos exclusivos, que não podem ser vendidos ao comerciante. Cada dungeon tem 3 perícias úteis, nenhuma obrigatória. Quem tem o nível mínimo faz um teste (50% no mínimo, +1,5 por nível acima), e cada perícia aprovada multiplica a chance de item raro: 1 → ×{RARE_MULT[1]}, 2 → ×{RARE_MULT[2]}, 3 → ×{RARE_MULT[3]}.</p>
      </section>
      {dungeonsView(state).map(({ d, checks, dist, expectedRarePct }) => (
        <section key={d.id} className="art-panel" style={{ marginBottom: 14 }}>
          <h2>{d.name} <span className="tier">T{d.tier}</span> <span className="art-lock">🔒 Em breve</span></h2>
          <p className="small muted">{d.kind === 'grupo' ? 'Instância de grupo' : 'Aberta'} · {d.text}</p>
          <div className="art-list">
            {checks.map((c) => (
              <div key={c.skill} className="art-row">
                <div className="art-row-main">
                  <div className="art-row-name">{SKILLS[c.skill].icon} {SKILLS[c.skill].name}</div>
                  <div className="art-row-meta"><span>Mínimo: nível {c.level}</span><span>Seu nível: {c.have}</span>
                    <span className={c.pct ? '' : 'warn-text'}>{c.pct ? `Chance no teste: ${num(c.pct)}%` : 'Abaixo do mínimo: não testa'}</span></div>
                </div>
                <button className="art-btn ghost small" onClick={() => {
                  const g = questGo(state, { kind: 'nivel', skill: c.skill, level: c.level });
                  p.setPage(g.page);
                  if (g.cmd) p.dispatch(g.cmd);
                }}>Treinar</button>
              </div>
            ))}
          </div>
          <p className="small" style={{ marginTop: 8 }}>
            Item raro: base {d.rareBasePct}% · com as suas perícias hoje, em média <b>{expectedRarePct.toFixed(1).replace('.', ',')}%</b>
            {' '}<span className="muted">(passar em 3: {Math.round(dist[3] * 100)}% das vezes)</span>
          </p>
        </section>
      ))}
    </>
  );
}

function PericiasPage(p: SkinProps & { skill: PericiaId }) {
  const { state } = p.snap;
  const st = staminaInfo(state);
  const [showLocked, setShowLocked] = useState(false);
  const { rows, hidden } = collapseLocked(trainRows(state, p.skill), (r) => r.locked, (r) => r.def.levelReq, showLocked);
  const uses = dungeonsFor(p.skill);
  return (
    <>
      <section className="art-panel" style={{ marginBottom: 14 }}>
        <div className="row"><b>⚡ Stamina</b><span className="muted">{st.value} / {st.max}{st.value < st.max ? ` · cheia em ${duration(st.fullInMs)}` : ''}</span></div>
        <div className="bar big"><div className="fill stamina" style={{ width: pct(st.fraction) }} /></div>
        <p className="small muted">Cada treino gasta Stamina. Ela volta sozinha com o tempo (cheia em 1 h), também enquanto você está fora.</p>
      </section>
      <div className="art-cards">
        {PERICIAS.map((id) => {
          const info = skillInfo(state, id);
          return (
            <button key={id} className={`art-card ${id === p.skill ? 'active' : ''}`} onClick={() => p.setPage({ name: 'pericias', skill: id })}>
              <span className="ico">{SKILLS[id].icon}</span>
              <span className="name">{SKILLS[id].name}</span>
              <span className="lvl">Nv {info.level}</span>
              <div className="bar"><div className="fill" style={{ width: pct(info.fraction) }} /></div>
            </button>
          );
        })}
      </div>
      <SkillHeader state={state} id={p.skill}>
        <Tabs tabs={{
          Bônus: <p>{uses.length ? <>Útil em: {uses.map((u) => `${u.d.name} (mín. ${u.level})`).join(', ')}. Cada perícia aprovada no teste multiplica a chance de item raro.</> : 'Ainda não é usada em nenhuma dungeon desta versão.'}</p>,
          Equipamento: <p>Não usa equipamento por enquanto.</p>,
          Atributos: <p>Nível {skillInfo(state, p.skill).level}. XP total: {num(state.xp[p.skill])}.</p>,
        }} />
      </SkillHeader>
      <section className="art-list">
        {rows.map((r) => (
          <div key={r.def.id} className={`art-row ${r.locked ? 'locked' : ''} ${r.active ? 'active' : ''}`}>
            <div className="art-row-main">
              <div className="art-row-name">{r.def.name} <span className="tier">T{r.def.tier}</span></div>
              <div className="art-row-meta"><span>Nível {r.def.levelReq}</span><span>{r.def.xp} XP</span><span>{secs(r.durationMs)}</span><span>⚡ {r.def.stamina} por treino</span></div>
            </div>
            {r.locked ? <span className="art-lock">🔒 Nv {r.def.levelReq}</span>
              : r.active ? <span className="art-running">Treinando</span>
              : <button className="art-btn" disabled={!r.enough} onClick={() => p.dispatch({ type: 'train', actionId: r.def.id })}>{r.enough ? 'Treinar' : 'Sem Stamina'}</button>}
          </div>
        ))}
        <ShowLocked hidden={hidden} show={showLocked} toggle={() => setShowLocked((v) => !v)} noun="treinos bloqueados" />
      </section>
    </>
  );
}

/** Escolhe quantas fazer antes de começar: − / número / + / Máx, e Fazer. */
function CraftQty({ max, onStart }: { max: number; onStart: (qty: number) => void }) {
  const [qty, setQty] = useState(1);
  const n = Math.min(Math.max(1, qty), max);
  return (
    <div className="art-qty">
      <button className="art-btn ghost small" onClick={() => setQty(n - 1)} disabled={n <= 1} aria-label="Menos">−</button>
      <input type="number" min={1} max={max} value={n} onChange={(e) => setQty(Number(e.target.value) || 1)} aria-label="Quantidade" />
      <button className="art-btn ghost small" onClick={() => setQty(n + 1)} disabled={n >= max} aria-label="Mais">+</button>
      <button className="art-btn ghost small" onClick={() => setQty(max)} disabled={n >= max}>Máx ({max})</button>
      <button className="art-btn" onClick={() => onStart(n)}>Fazer {n}</button>
    </div>
  );
}

/** Linha técnica para descobrir por que o jogo não anda num navegador (copiar e mandar). */
function Diagnostics({ state }: { state: SkinProps['snap']['state'] }) {
  let storage = 'ok';
  try { localStorage.setItem('codex.diag', '1'); if (localStorage.getItem('codex.diag') !== '1') storage = 'não grava'; } catch (e) { storage = `bloqueado (${(e as Error).name})`; }
  const d = client.diag;
  const drift = Math.round((Date.now() - state.lastUpdate) / 1000);
  return (
    <p className="muted small" style={{ wordBreak: 'break-all' }}>
      Diagnóstico: ciclos {d.ticks} · relógio − save {drift} s · armazenamento {storage} · clone {typeof structuredClone === 'function' ? 'nativo' : 'JSON'}
      {' '}· atividade {state.activity?.kind ?? 'nenhuma'} · stamina {Math.floor(state.stamina)} · último comando {d.lastCommand || '—'}
      {d.commandError && <> · erro do comando: {d.commandError}</>}{d.tickError && <> · erro: {d.tickError}</>}
    </p>
  );
}

/** Moeda de prata desenhada em SVG: o emoji 🪙 não existe em vários sistemas (aparece como um quadrado). */
function Coin() {
  return (
    <svg className="coin" viewBox="0 0 16 16" width="1em" height="1em" aria-label="prata" role="img">
      <circle cx="8" cy="8" r="7" fill="#d9d9e0" stroke="#8d8d99" strokeWidth="1.2" />
      <circle cx="8" cy="8" r="4.4" fill="none" stroke="#a5a5b0" strokeWidth="1" />
      <path d="M8 5.2v5.6M6.4 6.6h3.2" stroke="#8d8d99" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

/** Mostra o que já está liberado e o próximo passo; o resto fica atrás de um botão. */
function collapseLocked<T>(all: T[], locked: (r: T) => boolean, level: (r: T) => number, show: boolean) {
  const next = Math.min(...all.filter(locked).map(level));
  const rows = show ? all : all.filter((r) => !locked(r) || level(r) === next);
  return { rows, hidden: all.length - rows.length };
}

function ShowLocked({ hidden, show, toggle, noun }: { hidden: number; show: boolean; toggle: () => void; noun: string }) {
  if (!hidden && !show) return null;
  return <button className="art-btn ghost" onClick={toggle}>{show ? 'Esconder as bloqueadas' : `Mostrar mais ${hidden} ${noun}`}</button>;
}

/** O que o herói está vestindo, para desenhar na cena. Do T2 em diante a armadura genérica usa o visual do Guerreiro no metal do tier. */
function wornGear(s: SkinProps['snap']['state']): WornGear {
  const out: WornGear = {};
  for (const slot of ['capacete', 'peitoral', 'luvas', 'botas'] as const) {
    const it = s.gear[slot] ? ITEMS[s.gear[slot]!] : undefined;
    if (it) out[slot] = { set: it.classSet ?? 'guerreiro', tier: it.tier };
  }
  return out;
}
