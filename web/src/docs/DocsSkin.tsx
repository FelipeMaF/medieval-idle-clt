import { PERICIAS, type PericiaId, goalDocsText, CRAFT_SKILLS, GATHER_SKILLS, ITEMS, SKILLS, SPECS, type CraftSkillId, type GatherSkillId, type Report, type SkillId, type SpecId } from '@codex/core';
import type { SkinProps } from '../App.tsx';
import { stepTrack } from '../audio/tracks.ts';
import { CLOUD } from '../cloud.ts';
import type { Page } from '../disguise.ts';
import { duration, num, pct, perHour, secs } from '../format.ts';
import {
  durability, gatherClosed, BAG_CAPACITY, bagCount, craftRows, gearStatText, gearView, staminaInfo, trainRows, dungeonsFor, dungeonsView, farmView, questGo, marketView, questsView, rewardText, inputLabel, activityQuests, currentActivity, foodEffectText, gatherRows, hpInfo, huntRows, inventoryRows, isUnlocked, skillInfo, slotOptions, totalLevel,
} from '../view.ts';

/**
 * Modo disfarce: documentação técnica genérica, só texto, totalmente jogável.
 * Sem imagens, sem emoji, sem animação, sem cor saturada. Valores só mudam no lugar.
 * Vocabulário: nível = versão, XP = progresso de build, prata = créditos, zona = região,
 * mochila = dependências, mercado = registro de pacotes, herói = instância worker-01.
 */
export function DocsSkin(p: SkinProps) {
  const { state } = p.snap;
  const link = (pg: Page, label: string, active: boolean) => (
    <li key={label}><a href="#" className={active ? 'active' : ''} onClick={(e) => { e.preventDefault(); p.setPage(pg); }}>{label}</a></li>
  );
  const nav = (
    <>
      <div className="docs-nav-title">Módulos</div>
      <ul>
        {GATHER_SKILLS.map((id) => link({ name: 'habilidades', skill: id }, SKILLS[id].docsName, p.page.name === 'habilidades' && p.page.skill === id))}
        {CRAFT_SKILLS.map((id) => link({ name: 'producao', skill: id }, SKILLS[id].docsName, p.page.name === 'producao' && p.page.skill === id))}
      </ul>
      <div className="docs-nav-title">Workers</div>
      <ul>{SPECS.map((id) => link({ name: 'cacada', spec: id }, SKILLS[id].docsName, p.page.name === 'cacada' && p.page.spec === id))}</ul>
      <div className="docs-nav-title">Plugins</div>
      <ul>{PERICIAS.map((id) => link({ name: 'pericias', skill: id }, SKILLS[id].docsName, p.page.name === 'pericias' && p.page.skill === id))}</ul>
      <div className="docs-nav-title">Referência</div>
      <ul>
        {link({ name: 'equipamento' }, 'Runtime e drivers', p.page.name === 'equipamento')}
        {link({ name: 'inventario' }, 'Dependências', p.page.name === 'inventario')}
        {link({ name: 'mercado' }, 'Registro de pacotes', p.page.name === 'mercado')}
        {link({ name: 'missoes' }, `Roadmap e tickets${questsView(state).claimable ? ` (${questsView(state).claimable})` : ''}`, p.page.name === 'missoes')}
        {link({ name: 'fazenda' }, 'Infraestrutura', p.page.name === 'fazenda')}
        {link({ name: 'dungeons' }, 'Ambientes de staging', p.page.name === 'dungeons')}
        {link({ name: 'config' }, 'Configuração', p.page.name === 'config')}
      </ul>
    </>
  );

  return (
    <div className="docs">
      <header className="docs-top">
        <span className="docs-brand">Codex Docs</span>
        {p.switchCharacter && state.hero && <a href="#" className="docs-top-meta" title="Trocar instância" onClick={(e) => { e.preventDefault(); p.switchCharacter!(); }}>{state.hero.name}</a>}
        <span className="docs-top-meta">Créditos: {num(state.silver)}</span>
        <span className="docs-top-meta hide-sm">Build total: {num(totalLevel(state))}</span>
        <span className="docs-top-meta hide-sm">Cota: {staminaInfo(state).value}/{staminaInfo(state).max}</span>
        <span className="docs-top-meta hide-sm">Memória: {num(hpInfo(state).hp)}/{num(hpInfo(state).max)} MB</span>
        <button type="button" className="docs-theme" title={p.prefs.docsDark ? 'Tema claro' : 'Tema escuro'} aria-label={p.prefs.docsDark ? 'Usar tema claro' : 'Usar tema escuro'}
          onClick={() => p.setPrefs({ ...p.prefs, docsDark: !p.prefs.docsDark })}>{p.prefs.docsDark ? '☀' : '☾'}</button>
        <a href="#" className="docs-version" onClick={(e) => { e.preventDefault(); p.toggleSkin(); }}>Versão 2.4</a>
      </header>
      <div className="docs-body">
        <aside className="docs-nav">{nav}</aside>
        <main className="docs-main">
          <details className="docs-nav-mobile" key={JSON.stringify(p.page)}><summary>Índice</summary>{nav}</details>
          <JobStatus {...p} />
          {p.snap.awayReport && <AwayNote report={p.snap.awayReport} onClose={p.dismissReport} />}
          {p.snap.events[0] && Date.now() - p.snap.events[0].at < 60_000 && (
            <p className="docs-note">Changelog: {SKILLS[p.snap.events[0].skill].docsName} versão {p.snap.events[0].level} publicada.</p>
          )}
          {p.snap.notice && <p className="docs-note">{p.snap.notice} <a href="#" onClick={(e) => { e.preventDefault(); p.dismissNotice(); }}>[fechar]</a></p>}
          {p.snap.error && <p className="docs-note warn">Erro: {p.snap.error} <a href="#" onClick={(e) => { e.preventDefault(); p.dismissError(); }}>[fechar]</a></p>}
          {p.guide?.docsNote && <p className="docs-note">{p.guide.docsNote} <a href="#" onClick={(e) => { e.preventDefault(); p.setGuide(null); }}>[OK]</a></p>}
          {questsView(state).claimable > 0 && p.page.name !== 'missoes' && (
            <p className="docs-note">{questsView(state).claimable} ticket(s) prontos para fechar. <a href="#" onClick={(e) => { e.preventDefault(); p.setPage({ name: 'missoes' }); }}>Ver roadmap</a></p>
          )}
          {p.snap.offline && <p className="docs-note warn">Falha ao contatar o servidor. Nova tentativa em breve.</p>}
          {p.page.name === 'habilidades' && <ModulePage {...p} skill={p.page.skill} />}
          {p.page.name === 'producao' && <PipelinePage {...p} skill={p.page.skill} />}
          {p.page.name === 'cacada' && <WorkerPage {...p} spec={p.page.spec} />}
          {p.page.name === 'inventario' && <DepsPage {...p} />}
          {p.page.name === 'equipamento' && <RuntimePage {...p} />}
          {p.page.name === 'mercado' && <RegistryPage {...p} />}
          {p.page.name === 'missoes' && <RoadmapPage {...p} />}
          {p.page.name === 'fazenda' && <InfraPage {...p} />}
          {p.page.name === 'dungeons' && <StagingPage {...p} />}
          {p.page.name === 'pericias' && <PluginPage {...p} skill={p.page.skill} />}
          {p.page.name === 'config' && <ConfigPage {...p} />}
          <footer className="docs-footer">Última atualização: {new Date().toLocaleDateString('pt-BR')} · Licença interna</footer>
        </main>
      </div>
    </div>
  );
}

function JobStatus(p: SkinProps) {
  const act = currentActivity(p.snap.state);
  return (
    <div className="docs-status">
      <b>Status do job:</b>{' '}
      {act
        ? <>{act.full ? <>suspenso (limite de dependências atingido)</> : <>em execução <code>{act.docsLabel}</code> · {pct(act.fraction)} · ciclo {secs(act.durationMs)}</>}
          {' '}<a href="#" onClick={(e) => { e.preventDefault(); p.dispatch({ type: 'stop' }); }}>[Encerrar]</a>
          {activityQuests(p.snap.state).map((r) => <span key={r.q.id} className="docs-linked"><br />Ticket vinculado ({r.main ? 'roadmap' : 'diário'}): {goalDocsText(r.q.goal)} · {r.done ? <b>pronto para fechar</b> : `${num(Math.min(r.progress, r.target))}/${num(r.target)}`}</span>)}</>
        : p.snap.state.lastStop === 'hp' ? 'encerrado (memória esgotada; liberando memória)'
          : p.snap.state.lastStop === 'ingredientes' ? 'encerrado (entradas insuficientes)'
          : p.snap.state.lastStop === 'ferramenta' ? 'encerrado (driver incompatível)'
          : p.snap.state.lastStop === 'stamina' ? 'encerrado (cota esgotada; renovando)'
          : p.snap.state.lastStop === 'concluido' ? 'concluído (lote finalizado)'
          : 'nenhum job em execução'}
    </div>
  );
}

function Exec({ label = 'Executar', onClick }: { label?: string; onClick: () => void }) {
  return <a href="#" onClick={(e) => { e.preventDefault(); onClick(); }}>{label}</a>;
}

function VersionLine({ state, id }: { state: SkinProps['snap']['state']; id: SkillId }) {
  const info = skillInfo(state, id);
  return (
    <p className="docs-lead">
      Versão atual: <b>{info.level}</b> de 100 · progresso de build {info.xpNeeded ? `${num(info.xpInLevel)}/${num(info.xpNeeded)} (${pct(info.fraction)})` : 'concluído'}
    </p>
  );
}

function ModulePage(p: SkinProps & { skill: GatherSkillId }) {
  const { state } = p.snap;
  const def = SKILLS[p.skill];
  const rows = gatherRows(state, p.skill);
  return (
    <article>
      <h1>{def.docsName}</h1>
      <VersionLine state={state} id={p.skill} />
      <p>O módulo <code>{def.docsName}</code> processa pacotes de entrada em ciclos. Cada ciclo concluído incrementa o progresso de build. Endpoints de nível mais alto exigem uma versão mínima.</p>
      {gatherClosed(state, p.skill) && <p className="docs-note">Módulo inativo: instale o driver <code>{ITEMS[`ferramenta_${p.skill}_t1`].docsName}</code> em Runtime e drivers para liberar os endpoints.</p>}
      <h2>Endpoints</h2>
      <div className="docs-table-wrap">
        <table>
          <thead><tr><th>Endpoint</th><th>Versão mín.</th><th>Progresso/ciclo</th><th>Latência</th><th>Throughput</th><th></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.def.id}>
                <td><code>{r.def.docsName}</code></td>
                <td>{r.def.levelReq}</td>
                <td>{r.def.xp}</td>
                <td>{secs(r.durationMs)}{r.byHand && !r.locked && !r.needsTool ? ' (driver genérico)' : ''}</td>
                <td>{num(perHour(r.durationMs))} req/h</td>
                <td>{r.locked ? <span className="muted">requer v{r.def.levelReq}</span> : r.needsTool ? <span className="muted">requer {r.tool.docsName}</span> : r.active ? 'em execução' : <Exec onClick={() => p.dispatch({ type: 'gather', actionId: r.def.id })} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h2>Exemplo</h2>
      <pre><code>{`codex run ${rows.find((r) => !r.locked)?.def.docsName ?? def.docsName} --worker worker-01`}</code></pre>
    </article>
  );
}

function PipelinePage(p: SkinProps & { skill: CraftSkillId }) {
  const { state } = p.snap;
  const def = SKILLS[p.skill];
  if (!isUnlocked(state, p.skill)) {
    const u = def.unlock!;
    return (
      <article>
        <h1>{def.docsName}</h1>
        <p className="docs-note">Este módulo requer <code>{SKILLS[u.skill].docsName}</code> na versão {u.level} ou superior (atual: {skillInfo(state, u.skill).level}).</p>
      </article>
    );
  }
  const rows = craftRows(state, p.skill);
  return (
    <article>
      <h1>{def.docsName}</h1>
      <VersionLine state={state} id={p.skill} />
      <p>O módulo <code>{def.docsName}</code> combina pacotes de entrada em artefatos. Cada ciclo consome as entradas listadas; sem entradas, o job é encerrado.</p>
      <h2>Pipelines</h2>
      <div className="docs-table-wrap">
        <table>
          <thead><tr><th>Pipeline</th><th>Versão mín.</th><th>Entradas</th><th>Saída</th><th>Latência</th><th></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.def.id}>
                <td><code>{r.def.docsName}</code></td>
                <td>{r.def.levelReq}</td>
                <td>{Object.entries(r.def.inputs).map(([id, q]) => { const l = inputLabel(state, id, true); return `${q}× ${l.name} (${num(l.have)})`; }).join(', ')}</td>
                <td><code>{ITEMS[r.def.output].docsName}</code></td>
                <td>{secs(r.durationMs)}</td>
                <td>{r.locked ? <span className="muted">requer v{r.def.levelReq}</span> : r.active ? 'em execução' : r.canMake ? <>
                  <Exec label="Executar 1" onClick={() => p.dispatch({ type: 'craft', recipeId: r.def.id, qty: 1 })} />
                  {r.batches >= 5 && <> · <Exec label="5" onClick={() => p.dispatch({ type: 'craft', recipeId: r.def.id, qty: 5 })} /></>}
                  {r.batches > 1 && <> · <Exec label={`todos (${r.batches})`} onClick={() => p.dispatch({ type: 'craft', recipeId: r.def.id, qty: r.batches })} /></>}
                </> : <span className="muted">sem entradas</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

/** Hooks = quadradinhos de comida (configuração) e poção (coleta de lixo). */
function Hooks(p: SkinProps) {
  const { state } = p.snap;
  const hp = hpInfo(state);
  const select = (kind: 'food' | 'potion') => {
    const cur = state.slots[kind];
    const opts = slotOptions(state, kind);
    return (
      <select value={cur ?? ''} onChange={(e) => p.dispatch({ type: 'slot', slot: kind, itemId: e.target.value || null })}>
        <option value="">nenhum</option>
        {cur && !opts.some((o) => o.item.id === cur) && <option value={cur}>{ITEMS[cur].docsName} (0)</option>}
        {opts.map((o) => <option key={o.item.id} value={o.item.id}>{o.item.docsName} ({o.qty})</option>)}
      </select>
    );
  };
  return (
    <>
      <h2>Hooks</h2>
      <p>Memória livre da instância: {num(hp.hp)} de {num(hp.max)} MB ({pct(hp.fraction)}). Com memória zerada, o job é encerrado.</p>
      <div className="docs-table-wrap">
        <table>
          <thead><tr><th>Hook</th><th>Pacote</th><th>Efeito</th></tr></thead>
          <tbody>
            <tr><td><code>pre-run</code></td><td>{select('food')}</td><td>{state.slots.food ? foodEffectText(state.slots.food, true) : '—'}{state.buff ? ` · ativo: ${ITEMS[state.buff.itemId].docsName}, ${duration(Math.max(0, state.buff.remainingMs))} restantes` : ''}</td></tr>
            <tr><td><code>on-low-memory</code></td><td>{select('potion')}</td><td>{state.slots.potion ? `libera ${ITEMS[state.slots.potion].healPct}% da memória` : '—'}</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        Gatilho de <code>on-low-memory</code>: memória livre abaixo de{' '}
        <select value={state.autoPotionPct} onChange={(e) => p.dispatch({ type: 'autoPotion', pct: Number(e.target.value) })}>
          {Array.from({ length: 19 }, (_, i) => i * 5).map((v) => <option key={v} value={v}>{v}%</option>)}
        </select>
      </p>
    </>
  );
}

function WorkerPage(p: SkinProps & { spec: SpecId }) {
  const { state } = p.snap;
  const def = SKILLS[p.spec];
  const rows = huntRows(state, p.spec);
  return (
    <article>
      <h1>{def.docsName}</h1>
      <VersionLine state={state} id={p.spec} />
      <p>Perfil de execução da instância <code>worker-01</code> com o runtime <code>{def.docsName.replace('worker-', '')}-runtime@0.1</code>. O progresso de cada requisição é atribuído a este perfil.</p>
      <h2>Regiões</h2>
      <div className="docs-table-wrap">
        <table>
          <thead><tr><th>Região</th><th>Versão recom.</th><th>Progresso/req</th><th>Latência</th><th>Memória/req</th><th>Créditos/req</th><th></th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.def.id}>
                <td><code>{r.def.docsName}</code></td>
                <td>{r.def.recommendedLevel}{r.underLevel ? ' (acima da atual)' : ''}</td>
                <td>{r.def.xpPerKill}</td>
                <td>{secs(r.durationMs)}</td>
                <td>{r.damage > 0 ? `${r.damage.toFixed(1)} MB` : '0'}</td>
                <td>{r.def.silver[0]}–{r.def.silver[1]}</td>
                <td>{r.active ? 'em execução' : <Exec label="Implantar" onClick={() => p.dispatch({ type: 'hunt', zoneId: r.def.id, spec: p.spec })} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">Requisições podem gerar artefatos adicionais (<code>hide-pack</code> 60%, <code>raw-pack</code> 50%).</p>
      <Hooks {...p} />
    </article>
  );
}

/** Equipamento = camadas de segurança (armadura) e drivers (ferramentas). */
function RuntimePage(p: SkinProps) {
  const { state } = p.snap;
  const g = gearView(state);
  const table = (rows: typeof g.armor) => (
    <div className="docs-table-wrap">
      <table>
        <thead><tr><th>Slot</th><th>Instalado</th><th>Efeito</th><th></th></tr></thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.slot}>
              <td><code>{(s.meta as { docs: string }).docs}</code></td>
              <td>{s.item ? <code>{s.item.docsName}</code> : <span className="muted">vazio</span>}</td>
              <td>{s.item ? gearStatText(s.item.id, true) : '—'}{(() => { const d = durability(state, s.item?.id); return d ? ` (restam ${num(d.left)})` : ''; })()}</td>
              <td>{s.item && <Exec label="Remover" onClick={() => p.dispatch({ type: 'unequip', slot: s.slot })} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <article>
      <h1>Runtime e drivers</h1>
      <p className="docs-lead">Memória máxima: {num(g.maxHp)} MB · redução de consumo: {g.defense}%{g.totalDefense !== g.defense ? ` (${g.totalDefense}% com pre-run)` : ''}</p>
      <h2>Camadas de segurança</h2>
      {table(g.armor)}
      <h2>Drivers</h2>
      <p>Cada driver atende até o tier seguinte ao dele e expira após o número de ciclos indicado; ao expirar, o pacote local de reserva é instalado.</p>
      {table(g.tools)}
      <h2>Pacotes locais</h2>
      {g.owned.length === 0 ? <p className="muted">Nenhum pacote local.</p> : (
        <div className="docs-table-wrap">
          <table>
            <thead><tr><th>Pacote</th><th>Qtd.</th><th>Efeito</th><th>Requisito</th><th></th></tr></thead>
            <tbody>
              {g.owned.map(({ item, qty, canEquip }) => (
                <tr key={item.id} className={p.page.name === 'equipamento' && p.page.focus === item.id ? 'docs-focus' : undefined}>
                  <td><code>{item.docsName}</code></td><td>{qty}</td><td>{gearStatText(item.id, true)}</td><td>v{item.levelReq}</td>
                  <td>{canEquip ? <Exec label="Instalar" onClick={() => p.dispatch({ type: 'equip', itemId: item.id })} /> : <span className="muted">versão insuficiente</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

/** Mercado = registro de pacotes: anúncios de terceiros + venda ao NPC. */
function RegistryPage(p: SkinProps) {
  const { state } = p.snap;
  const market = marketView(state);
  const rows = inventoryRows(state);
  return (
    <article>
      <h1>Registro de pacotes</h1>
      <h2>Pacotes de terceiros</h2>
      <p>Pacotes publicados por terceiros. O índice é renovado a cada hora. Créditos disponíveis: {num(state.silver)}.</p>
      {market.length === 0 ? <p className="muted">Nenhum pacote publicado nesta janela.</p> : (
        <div className="docs-table-wrap">
          <table>
            <thead><tr><th>Pacote</th><th>Efeito</th><th>Publicado por</th><th>Expira em</th><th>Créditos</th><th></th></tr></thead>
            <tbody>
              {market.map((l) => (
                <tr key={l.id}>
                  <td><code>{l.item.docsName}</code></td><td>{gearStatText(l.item.id, true)}</td><td>{l.seller.toLowerCase()}</td>
                  <td>{duration(l.expiresInMs)}</td><td>{num(l.price)}</td>
                  <td>{l.affordable ? <Exec label="Adquirir" onClick={() => p.dispatch({ type: 'buyListing', listingId: l.id })} /> : <span className="muted">créditos insuficientes</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h2>Publicar dependências</h2>
      <p>Publicar remove a dependência local e credita o valor de referência. Pacotes com assinatura restrita não podem ser publicados aqui.</p>
      {rows.length === 0 ? <p className="muted">Nenhuma dependência instalada.</p> : (
        <div className="docs-table-wrap">
          <table>
            <thead><tr><th>Pacote</th><th>Qtd.</th><th>Créditos/un.</th><th></th></tr></thead>
            <tbody>
              {rows.map(({ item, qty }) => (
                <tr key={item.id}>
                  <td><code>{item.docsName}</code></td><td>{num(qty)}</td><td>{item.price}</td>
                  <td>{item.noNpcSell ? <span className="muted">restrito</span> : <><Exec label="Publicar 1" onClick={() => p.dispatch({ type: 'sell', itemId: item.id, qty: 1 })} /> · <Exec label="Publicar todos" onClick={() => p.dispatch({ type: 'sell', itemId: item.id, qty })} /></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

/** Missões = roadmap (principal) e tickets do dia (diárias). */
function RoadmapPage(p: SkinProps) {
  const v = questsView(p.snap.state);
  const row = (r: NonNullable<typeof v.main>, key: string) => (
    <tr key={r.q.id}>
      <td><code>{key}</code></td>
      <td>{goalDocsText(r.q.goal)}</td>
      <td>{num(r.progress)}/{num(r.target)}</td>
      <td>{rewardText(r.q.reward, true)}</td>
      <td>{r.claimed ? <span className="muted">fechado</span> : r.done ? <Exec label="Fechar ticket" onClick={() => p.dispatch({ type: 'claimQuest', questId: r.q.id })} /> : <Exec label="Executar" onClick={() => {
        const g = questGo(p.snap.state, r.q.goal, r.target - r.progress);
        p.setPage(g.page);
        if (g.cmd) p.dispatch(g.cmd);
        p.setGuide(g);
      }} />}</td>
    </tr>
  );
  const head = <thead><tr><th>Ticket</th><th>Critério de aceite</th><th>Progresso</th><th>Créditos</th><th></th></tr></thead>;
  return (
    <article>
      <h1>Roadmap e tickets</h1>
      <p className="docs-lead">Tickets são opcionais. Ao fechar um ticket do roadmap, o próximo é aberto.</p>
      <h2>Roadmap</h2>
      {v.main
        ? <div className="docs-table-wrap"><table>{head}<tbody>{row(v.main, `RM-${String(v.mainNumber).padStart(3, '0')}`)}</tbody></table></div>
        : <p className="muted">Roadmap concluído nesta versão.</p>}
      <p className="muted">Item {Math.min(v.mainNumber, v.mainTotal)} de {v.mainTotal}.</p>
      <h2>Tickets do dia</h2>
      <p>Renovados em {duration(v.nextDailyInMs)}.</p>
      <div className="docs-table-wrap"><table>{head}<tbody>{v.dailies.map((r, i) => row(r, `OPS-${i + 1}`))}</tbody></table></div>
    </article>
  );
}

function DepsPage(p: SkinProps) {
  const rows = inventoryRows(p.snap.state);
  return (
    <article>
      <h1>Dependências</h1>
      <p className="docs-lead">Dependências instaladas: {num(bagCount(p.snap.state))}{Number.isFinite(BAG_CAPACITY) ? ` de ${num(BAG_CAPACITY)}. Ao atingir o limite, os jobs são suspensos.` : ' (sem limite).'}</p>
      <p>Para liberar espaço ou obter créditos, use o <a href="#" onClick={(e) => { e.preventDefault(); p.setPage({ name: 'mercado' }); }}>Registro de pacotes</a>.</p>
      {rows.length === 0
        ? <p className="muted">Nenhuma dependência instalada.</p>
        : (
          <div className="docs-table-wrap">
            <table>
              <thead><tr><th>Pacote</th><th>Qtd.</th><th>Créditos/un.</th></tr></thead>
              <tbody>
                {rows.map(({ item, qty }) => (
                  <tr key={item.id}>
                    <td><code>{item.docsName}</code></td>
                    <td>{num(qty)}</td>
                    <td>{item.price}</td>
                    
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </article>
  );
}

function ConfigPage(p: SkinProps) {
  const s = p.snap.session!;
  return (
    <article>
      <h1>Configuração</h1>
      <label className="check"><input type="checkbox" checked={p.prefs.alwaysDocs} onChange={(e) => p.setPrefs({ ...p.prefs, alwaysDocs: e.target.checked })} /> Abrir sempre nesta visualização</label>
      <label className="check"><input type="checkbox" checked={p.prefs.docsDark} onChange={(e) => p.setPrefs({ ...p.prefs, docsDark: e.target.checked })} /> Tema escuro</label>
      <label className="check"><input type="checkbox" checked={p.prefs.hideOnLeave} onChange={(e) => p.setPrefs({ ...p.prefs, hideOnLeave: e.target.checked })} /> Restaurar esta visualização ao sair</label>
      {p.prefs.musicDocs && <p><label><input type="checkbox" checked={p.prefs.music} onChange={(e) => p.setPrefs({ ...p.prefs, music: e.target.checked })} /> Áudio de fundo</label>{' '}
        <Exec label="Próximo item" onClick={() => p.setPrefs({ ...p.prefs, music: true, musicTrack: stepTrack(p.prefs.musicTrack, 1) })} /></p>}
      <p>Sessão: {s.kind === 'online' ? <code>{s.username}</code> : s.kind === 'cloud' ? <code>{s.auth.email}</code> : 'local'}.{' '}
        <Exec label={s.kind === 'guest' && CLOUD ? 'Autenticar' : 'Encerrar sessão'} onClick={p.logout} /></p>
      {p.switchCharacter && <p>Instância: <code>{p.snap.state.hero?.name ?? 'worker-01'}</code>. <Exec label="Trocar instância" onClick={p.switchCharacter} /></p>}
    </article>
  );
}

function AwayNote({ report, onClose }: { report: Report; onClose: () => void }) {
  const xp = Object.entries(report.xp) as [SkillId, number][];
  const items = Object.entries(report.items);
  const parts = [
    `${num(report.actions)} operações`,
    ...xp.map(([id, v]) => `+${num(v)} de progresso em ${SKILLS[id].docsName}`),
    ...report.levelUps.map((l) => `${SKILLS[l.skill].docsName} ${l.from} → ${l.to}`),
    ...(report.silver > 0 ? [`+${num(report.silver)} créditos`] : []),
    ...items.map(([id, q]) => `+${num(q)} ${ITEMS[id].docsName}`),
    ...Object.entries(report.used).map(([id, q]) => `-${num(q)} ${ITEMS[id].docsName}`),
  ];
  return (
    <div className="docs-note">
      <b>Changelog desde o último acesso</b> ({duration(report.elapsedMs)}{report.capped ? `, janela de processamento limitada a ${duration(report.effectiveMs)}` : ''}): {parts.join('; ')}.
      {report.bagFull && ' Job suspenso por limite de dependências.'}
      {Object.entries(report.broken ?? {}).map(([id, q]) => ` Driver expirado: ${ITEMS[id].docsName}${q > 1 ? ` (${num(q)}×)` : ''}.`).join('')}
      {report.stopped === 'hp' && ' Job encerrado: memória esgotada.'}
      {report.stopped === 'ingredientes' && ' Job encerrado: entradas insuficientes.'}
      {report.stopped === 'ferramenta' && ' Job encerrado: driver incompatível.'}
      {report.stopped === 'concluido' && ' Lote finalizado.'}
      {report.stopped === 'stamina' && ' Job encerrado: cota esgotada.'}{' '}
      <a href="#" onClick={(e) => { e.preventDefault(); onClose(); }}>[Dispensar]</a>
    </div>
  );
}

/** Fazenda = infraestrutura: nós provisionados com recursos; réplicas geram pacotes consumindo uma entrada. */
function InfraPage(p: SkinProps) {
  const { state } = p.snap;
  return (
    <article>
      <h1>Infraestrutura</h1>
      <p className="docs-lead">Nós provisionados executam réplicas em segundo plano, em paralelo ao job atual, inclusive com o cliente fechado (até 8 h). Cada ciclo consome uma entrada das dependências locais.</p>
      {farmView(state).map((f) => (
        <section key={f.b.id}>
          <h2><code>{f.b.docsName}</code></h2>
          {!f.built ? (
            <>
              <p>Requer {SKILLS[f.b.unlock.skill].docsName} v{f.b.unlock.level}. Capacidade: {f.b.capacity} {f.b.animal.docsName}s. Saída: 1× <code>{ITEMS[f.b.animal.produce].docsName}</code> por {f.b.animal.docsName} a cada {duration(f.b.animal.everyMs)}, consumindo 1× <code>{ITEMS[f.b.animal.feed].docsName}</code>.</p>
              <div className="docs-table-wrap">
                <table>
                  <thead><tr><th>Recurso</th><th>Necessário</th><th>Disponível</th></tr></thead>
                  <tbody>
                    {f.cost.map((c) => <tr key={c.item.id}><td><code>{c.item.docsName}</code></td><td>{c.need}</td><td>{num(c.have)}</td></tr>)}
                    <tr><td>créditos</td><td>{f.b.silver}</td><td>{num(state.silver)}</td></tr>
                  </tbody>
                </table>
              </div>
              <p>{f.build.ok ? <Exec label="Provisionar" onClick={() => p.dispatch({ type: 'build', buildingId: f.b.id })} /> : <span className="muted">Indisponível: {!f.unlocked ? `requer ${SKILLS[f.b.unlock.skill].docsName} v${f.b.unlock.level}` : state.silver < f.b.silver ? 'créditos insuficientes' : 'recursos insuficientes'}.</span>}</p>
            </>
          ) : (
            <>
              <ul>
                <li>{f.b.animal.docsName}s: {f.state!.animals}/{f.b.capacity}</li>
                <li>Throughput: {num(f.perHour)} pacotes/h</li>
                <li>Entrada disponível: {num(f.feedQty)}× <code>{ITEMS[f.b.animal.feed].docsName}</code>{f.state!.animals > 0 && f.feedQty > 0 ? ` (autonomia ${duration(f.feedLastsMs)})` : ''}</li>
                {f.state!.hungry && <li>Status: <b>pausado</b> (entrada esgotada)</li>}
              </ul>
              <p>{f.state!.animals < f.b.capacity && state.silver >= f.b.animal.price
                ? <Exec label={`Adicionar ${f.b.animal.docsName} (${f.b.animal.price} créditos)`} onClick={() => p.dispatch({ type: 'buyAnimal', buildingId: f.b.id })} />
                : <span className="muted">{f.state!.animals >= f.b.capacity ? 'Capacidade máxima.' : 'Créditos insuficientes.'}</span>}</p>
            </>
          )}
        </section>
      ))}
    </article>
  );
}

function StagingPage(p: SkinProps) {
  return (
    <article>
      <h1>Ambientes de staging</h1>
      <p className="docs-lead">Planejado para uma próxima versão.</p>
      <p>Cada ambiente valida 3 plugins opcionais. Com o plugin na versão mínima, a validação passa em 50% dos casos, +1,5 ponto por versão acima (máx. 95%). Cada validação aprovada multiplica a taxa de pacotes assinados: 1 → ×2, 2 → ×3, 3 → ×5.</p>
      {dungeonsView(p.snap.state).map(({ d, checks, expectedRarePct }) => (
        <section key={d.id}>
          <h2><code>{d.docsName}</code> <span className="muted">tier {d.tier} · {d.kind === 'grupo' ? 'isolado' : 'compartilhado'} · planejado</span></h2>
          <div className="docs-table-wrap">
            <table>
              <thead><tr><th>Plugin</th><th>Versão mín.</th><th>Instalada</th><th>Taxa de aprovação</th></tr></thead>
              <tbody>
                {checks.map((c) => (
                  <tr key={c.skill}>
                    <td><a href="#" onClick={(e) => { e.preventDefault(); p.setPage({ name: 'pericias', skill: c.skill }); }}>{SKILLS[c.skill].docsName}</a></td>
                    <td>{c.level}</td><td>{c.have}</td><td>{c.pct ? `${num(c.pct)}%` : <span className="muted">não elegível</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>Taxa de pacotes assinados: base {d.rareBasePct}%, estimada {expectedRarePct.toFixed(1).replace('.', ',')}%.</p>
        </section>
      ))}
    </article>
  );
}

/** Perícias = plugins: treinos consomem cota (Stamina). */
function PluginPage(p: SkinProps & { skill: PericiaId }) {
  const { state } = p.snap;
  const st = staminaInfo(state);
  const uses = dungeonsFor(p.skill);
  return (
    <article>
      <h1>{SKILLS[p.skill].docsName}</h1>
      <VersionLine state={state} id={p.skill} />
      <p>Cota disponível: {st.value}/{st.max}{st.value < st.max ? ` (renovação completa em ${duration(st.fullInMs)})` : ''}. Cada execução consome cota; a cota se renova com o tempo.</p>
      {uses.length > 0 && <p>Validado em: {uses.map((u) => `${u.d.docsName} (v${u.level}+)`).join(', ')}.</p>}
      <div className="docs-table-wrap">
        <table>
          <thead><tr><th>Rotina</th><th>Versão mín.</th><th>Progresso/ciclo</th><th>Latência</th><th>Cota</th><th></th></tr></thead>
          <tbody>
            {trainRows(state, p.skill).map((r) => (
              <tr key={r.def.id}>
                <td><code>{r.def.docsName}</code></td><td>{r.def.levelReq}</td><td>{r.def.xp}</td><td>{secs(r.durationMs)}</td><td>{r.def.stamina}</td>
                <td>{r.locked ? <span className="muted">requer v{r.def.levelReq}</span> : r.active ? 'em execução' : r.enough ? <Exec onClick={() => p.dispatch({ type: 'train', actionId: r.def.id })} /> : <span className="muted">cota insuficiente</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
