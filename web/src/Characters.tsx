import { useState, type FormEvent } from 'react';
import { MAX_HEROES, RACES, RACE_BY_ID, cleanHeroName, type GameState, type Hero, type HeroLook, type RaceId, type Sex } from '@codex/core';
import { client, LAST_CHAR_KEY } from './client.ts';
import { CLOUD } from './cloud.ts';
import { local } from './storage.ts';
import { num } from './format.ts';
import { currentActivity, totalLevel } from './view.ts';
import { heroId, newHeroId } from './roster.ts';
import { GameScene } from './art/Scene.tsx';
import { Portrait } from './art/Portrait.tsx';
import {
  BEARDS, BROWS, EYES, EYE_COLORS, FEATURES, HAIR, HAIR_COLORS, MARKS, MARK_COLORS, MOUTHS, NOSES, SCARS, SKINS,
  defaultLook, fitLook, randomLook, type LookOption,
} from './art/looks.ts';
import type { Skin } from './disguise.ts';

interface Props { chars: GameState[]; guest: boolean; offline: boolean; notice: string | null; dismissNotice: () => void }

const SEX_NAME: Record<Sex, string> = { masculino: 'Masculino', feminino: 'Feminino' };
const heroOf = (c: GameState) => c.hero!;
/** Versão sem conta e sem nuvem (demo): não há tela de entrada para onde voltar. */
const DEMO_GUEST = () => !CLOUD && client.getSnapshot().session?.kind === 'guest';

// =====================================================================
// Modo Normal
// =====================================================================

/** Primeira tela depois da entrada: escolher um personagem ou criar um novo. */
export function ArtCharacters(p: Props) {
  const [editing, setEditing] = useState<Hero | 'new' | null>(() => (p.chars.length === 0 ? 'new' : null));
  if (editing) {
    return (
      <CharacterEditor
        initial={editing === 'new' ? null : editing}
        canCancel={p.chars.length > 0}
        onCancel={() => setEditing(null)}
        onSave={(h) => {
          if (editing === 'new') client.createCharacter(h);
          else { client.updateHero(h); setEditing(null); }
        }}
      />
    );
  }
  return <CharacterSelect {...p} edit={setEditing} />;
}

function CharacterSelect(p: Props & { edit: (h: Hero | 'new') => void }) {
  const last = local.getItem(LAST_CHAR_KEY);
  const [confirm, setConfirm] = useState<string | null>(null);
  return (
    <div className="art art-login art-chars">
      <div className="art-login-scene" aria-hidden="true"><GameScene scene="vila" tool={null} anim="hold" working={false} /></div>
      <div className="chars-box">
        <h1 className="art-login-title">Escolha seu personagem</h1>
        <p className="art-login-sub">Cada personagem tem o próprio progresso, inventário e prata.</p>
        {p.offline && <p className="art-login-error">Sem conexão. Mostrando a cópia deste aparelho.</p>}
        {p.notice && <p className="art-login-info" onClick={p.dismissNotice}>{p.notice}</p>}
        <div className="chars-grid">
          {p.chars.map((c) => {
            const h = heroOf(c);
            const act = currentActivity(c);
            return (
              <div key={h.id} className={`char-card${h.id === last ? ' last' : ''}`}>
                <button type="button" className="char-portrait" onClick={() => client.pickCharacter(h.id)} title={`Jogar com ${h.name}`}>
                  <Portrait race={h.race} sex={h.sex} look={h.look} size={128} title={h.name} zoom />
                </button>
                <div className="char-name">{h.name}</div>
                <div className="char-meta">{RACE_BY_ID[h.race].name} · {SEX_NAME[h.sex]}</div>
                <div className="char-meta">⭐ Nível total {num(totalLevel(c))}</div>
                <div className="char-meta char-act">{act ? act.label : 'Descansando na vila'}</div>
                {h.unset && <div className="char-unset">Personagem de antes desta tela: escolha a aparência dele.</div>}
                {confirm === h.id ? (
                  <div className="char-confirm">
                    <p>Excluir {h.name}? O progresso dele some e não volta.</p>
                    <div className="char-actions">
                      <button type="button" className="art-btn small danger" onClick={() => { client.deleteCharacter(h.id); setConfirm(null); }}>Excluir de vez</button>
                      <button type="button" className="art-btn small ghost" onClick={() => setConfirm(null)}>Cancelar</button>
                    </div>
                  </div>
                ) : (
                  <div className="char-actions">
                    <button type="button" className="art-btn" onClick={() => client.pickCharacter(h.id)}>Jogar</button>
                    <button type="button" className="art-btn small ghost" onClick={() => p.edit(h)}>{h.unset ? 'Personalizar' : 'Aparência'}</button>
                    <button type="button" className="art-btn small ghost" onClick={() => setConfirm(h.id)} title="Excluir personagem" aria-label={`Excluir ${h.name}`}>🗑</button>
                  </div>
                )}
              </div>
            );
          })}
          {p.chars.length < MAX_HEROES && (
            <button type="button" className="char-card char-new" onClick={() => p.edit('new')}>
              <span className="char-plus">+</span>
              <span>Criar personagem</span>
              <span className="char-meta">{p.chars.length} de {MAX_HEROES}</span>
            </button>
          )}
        </div>
        {!(p.guest && !CLOUD) && (
          <p className="art-login-links">
            <a href="#" onClick={(e) => { e.preventDefault(); client.logout(); }}>{p.guest ? 'Entrar com uma conta' : 'Sair da conta'}</a>
          </p>
        )}
      </div>
    </div>
  );
}

type Tab = 'raca' | 'corpo' | 'cabelo' | 'rosto' | 'barba' | 'marcas' | 'traco';

/** Editor: monta o personagem por partes, com o retrato atualizando na hora. */
function CharacterEditor({ initial, canCancel, onCancel, onSave }: { initial: Hero | null; canCancel: boolean; onCancel: () => void; onSave: (h: Hero) => void }) {
  const [name, setName] = useState(initial?.unset ? '' : initial?.name ?? '');
  const [race, setRace] = useState<RaceId>(initial?.race ?? 'humano');
  const [sex, setSex] = useState<Sex>(initial?.sex ?? 'masculino');
  const [look, setLook] = useState<HeroLook>(initial?.look ?? defaultLook('humano', 'masculino'));
  /** Enquanto nada foi mexido à mão, trocar raça ou sexo aplica a aparência padrão dela. */
  const [touched, setTouched] = useState(!!initial && !initial.unset);
  const [tab, setTab] = useState<Tab>('raca');
  const [err, setErr] = useState<string | null>(null);

  const set = <K extends keyof HeroLook>(k: K, v: HeroLook[K]) => { setLook((l) => ({ ...l, [k]: v })); setTouched(true); };
  const chooseRace = (r: RaceId) => { setRace(r); setLook((l) => (touched ? fitLook(l, r) : defaultLook(r, sex))); };
  const chooseSex = (s: Sex) => { setSex(s); if (!touched) setLook(defaultLook(race, s)); };
  const shuffle = () => { setLook(randomLook(race, sex)); setTouched(true); };

  function submit(e: FormEvent) {
    e.preventDefault();
    const n = cleanHeroName(name);
    if (n.length < 2) { setErr('Dê um nome ao personagem (2 letras ou mais).'); return; }
    onSave({ id: initial?.id ?? newHeroId(), name: n, race, sex, look, createdAt: initial?.createdAt ?? Date.now() });
  }

  const feats = FEATURES[race];
  const tabs: [Tab, string][] = [['raca', 'Raça'], ['corpo', 'Sexo e pele'], ['cabelo', 'Cabelo'], ['rosto', 'Rosto'], ['barba', 'Barba'], ['marcas', 'Marcas e cicatrizes'], ...(feats.length ? [['traco', 'Traço da raça'] as [Tab, string]] : [])];
  // miniaturas: o retrato com só aquela opção trocada
  const thumbs = (k: keyof HeroLook, opts: LookOption[]) => (
    <div className="opt-grid">
      {opts.map((o) => (
        <button key={o.id} type="button" className={`opt${look[k] === o.id ? ' on' : ''}`} onClick={() => set(k, o.id)} aria-pressed={look[k] === o.id}>
          <Portrait race={race} sex={sex} look={{ ...look, [k]: o.id }} size={64} zoom />
          <span>{o.name}</span>
        </button>
      ))}
    </div>
  );
  const swatches = (k: keyof HeroLook, colors: string[]) => (
    <div className="swatches">
      {colors.map((c) => (
        <button key={c} type="button" className={`swatch${look[k] === c ? ' on' : ''}`} style={{ background: c }} onClick={() => set(k, c)} aria-label={`Cor ${c}`} aria-pressed={look[k] === c} />
      ))}
    </div>
  );

  return (
    <div className="art art-login art-editor">
      <form className="editor" onSubmit={submit}>
        <div className="editor-preview">
          <div className="editor-portrait"><Portrait race={race} sex={sex} look={look} size={210} title={name || 'Novo personagem'} /></div>
          <label className="editor-name">Nome
            <input value={name} maxLength={20} onChange={(e) => { setName(e.target.value); setErr(null); }} placeholder="Como vão te chamar no reino?" autoComplete="off" />
          </label>
          <div className="editor-race"><b>{RACE_BY_ID[race].name}</b> · {SEX_NAME[sex]}<br /><span className="muted">{RACE_BY_ID[race].blurb}</span></div>
          <button type="button" className="art-btn ghost" onClick={shuffle}>🎲 Aparência aleatória</button>
        </div>

        <div className="editor-options">
          <h1 className="art-login-title editor-title">{initial && !initial.unset ? 'Aparência do personagem' : 'Criar personagem'}</h1>
          <div className="editor-tabs" role="tablist">
            {tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>)}
          </div>
          <div className="editor-panel">
            {tab === 'raca' && (
              <div className="race-grid">
                {RACES.map((r) => (
                  <button key={r.id} type="button" className={`race${race === r.id ? ' on' : ''}`} onClick={() => chooseRace(r.id)} aria-pressed={race === r.id}>
                    <Portrait race={r.id} sex={sex} look={race === r.id ? look : defaultLook(r.id, sex)} size={72} zoom />
                    <b>{r.name}</b>
                    <span>{r.blurb}</span>
                  </button>
                ))}
              </div>
            )}
            {tab === 'corpo' && (<>
              <h3>Sexo</h3>
              <div className="seg">
                {(['masculino', 'feminino'] as Sex[]).map((s) => <button key={s} type="button" className={sex === s ? 'on' : ''} onClick={() => chooseSex(s)}>{SEX_NAME[s]}</button>)}
              </div>
              <h3>{race === 'draconiano' ? 'Cor das escamas' : race === 'felino' ? 'Cor do pelo' : 'Cor da pele'}</h3>
              {swatches('skin', SKINS[race])}
            </>)}
            {tab === 'cabelo' && (<><h3>Cor do cabelo</h3>{swatches('hairColor', HAIR_COLORS)}<h3>Penteado</h3>{thumbs('hair', HAIR)}</>)}
            {tab === 'rosto' && (<>
              <h3>Olhos</h3>{thumbs('eyes', EYES)}
              <h3>Cor dos olhos</h3>{swatches('eyeColor', EYE_COLORS)}
              <h3>Sobrancelhas</h3>{thumbs('brows', BROWS)}
              <h3>Nariz</h3>{thumbs('nose', NOSES)}
              <h3>Boca</h3>{thumbs('mouth', MOUTHS)}
            </>)}
            {tab === 'barba' && (<><h3>Barba</h3>{thumbs('beard', BEARDS)}<p className="muted small">A cor da barba segue a do cabelo.</p></>)}
            {tab === 'marcas' && (<>
              <h3>Marcas na pele</h3>{thumbs('marks', MARKS)}
              {['pintura', 'tatuagem', 'runas'].includes(look.marks) && (<><h3>Cor da marca</h3>{swatches('markColor', MARK_COLORS)}</>)}
              <h3>Cicatriz</h3>{thumbs('scar', SCARS)}
            </>)}
            {tab === 'traco' && (<><h3>Traço da raça</h3>{thumbs('feature', feats)}</>)}
          </div>
          {err && <p className="art-login-error">{err}</p>}
          <div className="editor-foot">
            {canCancel && <button type="button" className="art-btn ghost" onClick={onCancel}>Cancelar</button>}
            {!canCancel && !DEMO_GUEST() && <button type="button" className="art-btn ghost" onClick={() => client.logout()}>Sair</button>}
            <button type="submit" className="art-btn">{initial ? 'Salvar' : 'Criar e jogar'}</button>
          </div>
        </div>
      </form>
    </div>
  );
}

// =====================================================================
// Modo Docs: a mesma escolha, com cara de lista de instâncias
// =====================================================================

export function DocsCharacters(p: Props & { skin: Skin }) {
  const [name, setName] = useState('');
  const [race, setRace] = useState<RaceId>('humano');
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);

  function create(e: FormEvent) {
    e.preventDefault();
    const n = cleanHeroName(name);
    if (n.length < 2) { setErr('Nome da instância: 2 caracteres ou mais.'); return; }
    const sex: Sex = Math.random() < 0.5 ? 'masculino' : 'feminino';
    client.createCharacter({ id: newHeroId(), name: n, race, sex, look: randomLook(race, sex), createdAt: Date.now() });
  }

  return (
    <div className="docs login docs-chars" data-skin={p.skin}>
      <div className="login-box docs-chars-box">
        <h1>Instâncias</h1>
        <p className="muted">Selecione a instância para abrir o painel. Cada instância tem configuração e histórico próprios.</p>
        {p.offline && <p className="error">Sem conexão. Exibindo a cópia local.</p>}
        {p.notice && <p className="muted" onClick={p.dismissNotice}>{p.notice}</p>}
        {p.chars.length > 0 ? (
          <table>
            <thead><tr><th>Nome</th><th>Template</th><th>Versão</th><th>Job</th><th /></tr></thead>
            <tbody>
              {p.chars.map((c) => {
                const h = heroOf(c);
                const act = currentActivity(c);
                return (
                  <tr key={heroId(c)}>
                    <td><a href="#" onClick={(e) => { e.preventDefault(); client.pickCharacter(h.id); }}>{h.name}</a></td>
                    <td><code>{RACE_BY_ID[h.race].docsName}</code></td>
                    <td>{num(totalLevel(c))}</td>
                    <td>{act ? <code>{act.docsLabel}</code> : 'ocioso'}</td>
                    <td>
                      {confirm === h.id
                        ? <><a href="#" onClick={(e) => { e.preventDefault(); client.deleteCharacter(h.id); setConfirm(null); }}>Confirmar remoção</a> · <a href="#" onClick={(e) => { e.preventDefault(); setConfirm(null); }}>Cancelar</a></>
                        : <><a href="#" onClick={(e) => { e.preventDefault(); client.pickCharacter(h.id); }}>Abrir</a> · <a href="#" onClick={(e) => { e.preventDefault(); setConfirm(h.id); }}>Remover</a></>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : <p>Nenhuma instância ainda.</p>}
        {p.chars.length < MAX_HEROES ? (
          <form onSubmit={create}>
            <h2>Nova instância</h2>
            <label>Nome<input value={name} maxLength={20} onChange={(e) => { setName(e.target.value); setErr(null); }} autoComplete="off" /></label>
            <label>Template
              <select value={race} onChange={(e) => setRace(e.target.value as RaceId)}>
                {RACES.map((r) => <option key={r.id} value={r.id}>{r.docsName}</option>)}
              </select>
            </label>
            {err && <p className="error">{err}</p>}
            <div className="row"><button type="submit">Criar instância</button></div>
            <p className="muted small">Parâmetros visuais são gerados automaticamente e podem ser ajustados no Modo Normal.</p>
          </form>
        ) : <p className="muted small">Limite de {MAX_HEROES} instâncias atingido.</p>}
        {!(p.guest && !CLOUD) && <p className="muted small"><a href="#" onClick={(e) => { e.preventDefault(); client.logout(); }}>{p.guest ? 'Autenticar' : 'Encerrar sessão'}</a></p>}
      </div>
    </div>
  );
}
