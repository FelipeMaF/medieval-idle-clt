import { useState, useSyncExternalStore, type FormEvent } from 'react';
import type { Command } from '@codex/core';
import { client, type Snapshot } from './client.ts';
import { CLOUD } from './cloud.ts';
import { GameScene } from './art/Scene.tsx';
import { useMusic } from './audio/music.ts';
import { stepTrack } from './audio/tracks.ts';
import type { QuestGo } from './view.ts';
import { useDisguise, type Page, type Prefs, type Skin } from './disguise.ts';
import { ArtSkin } from './art/ArtSkin.tsx';
import { DocsSkin } from './docs/DocsSkin.tsx';
import { ArtCharacters, DocsCharacters } from './Characters.tsx';
import './docs/docs.css';
import './art/art.css';

export type Guide = Pick<QuestGo, 'note' | 'docsNote'>;

/** Tudo que uma pele recebe. As duas mostram o mesmo estado e disparam os mesmos comandos. */
export interface SkinProps {
  snap: Snapshot & { state: NonNullable<Snapshot['state']> };
  page: Page;
  setPage: (p: Page) => void;
  dispatch: (c: Command) => void;
  toggleSkin: () => void;
  prefs: Prefs;
  setPrefs: (p: Prefs) => void;
  logout: () => void;
  dismissReport: () => void;
  dismissError: () => void;
  dismissNotice: () => void;
  /** Orientação do botão Ir das missões. Fica na tela até o jogador clicar em OK, mesmo trocando de tela ou de modo. */
  guide: Guide | null;
  setGuide: (g: Guide | null) => void;
  /** Volta para a tela de personagens. null quando não há (modo servidor). */
  switchCharacter: (() => void) | null;
}

export default function App() {
  const snap = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const d = useDisguise();
  const [guide, setGuide] = useState<Guide | null>(null);
  // Só dentro do jogo, onde existe o botão para desligar; no modo docs, só se a pessoa pediu.
  useMusic({
    on: d.prefs.music && d.chosen && (d.skin === 'art' || d.prefs.musicDocs) && !!snap.session && !!snap.state && !snap.picking,
    volume: d.prefs.musicVolume, track: d.prefs.musicTrack, repeat: d.prefs.musicRepeat, background: d.prefs.musicBackground,
  }, () => d.setPrefs({ ...d.prefs, musicTrack: stepTrack(d.prefs.musicTrack, 1) }));

  const recovery = readRecoveryToken();
  if (recovery) return <NewPassword token={recovery} />;
  // Primeiro o modo (Normal ou Docs); depois a entrada com a cara do modo escolhido.
  if (!d.chosen) return <ModeChooser choose={d.choose} alwaysDocs={(v) => d.setPrefs({ ...d.prefs, alwaysDocs: v })} />;
  if (!snap.session) {
    if (!CLOUD) return <Login error={snap.error} skin={d.skin} />;
    return d.skin === 'art' ? <ArtLogin error={snap.error} /> : <CloudLogin error={snap.error} skin={d.skin} />;
  }
  if (snap.picking && snap.chars) {
    const cp = { chars: snap.chars, guest: snap.session.kind === 'guest', offline: snap.offline, notice: snap.notice, dismissNotice: () => client.dismissNotice() };
    return d.skin === 'art' ? <ArtCharacters {...cp} /> : <DocsCharacters {...cp} skin={d.skin} />;
  }
  if (!snap.state) {
    return d.skin === 'art'
      ? <div className="art art-login"><div className="art-login-box"><h1 className="art-login-title">Medieval Idle CLT</h1><p className="muted">Carregando…</p></div></div>
      : <div className="docs login" data-skin={d.skin}><div className="login-box"><h1>Codex Docs</h1><p className="muted">Carregando…</p></div></div>;
  }

  const props: SkinProps = {
    snap: snap as SkinProps['snap'],
    page: d.page,
    setPage: d.setPage,
    dispatch: (c) => void client.dispatch(c),
    toggleSkin: d.toggle,
    prefs: d.prefs,
    setPrefs: d.setPrefs,
    guide,
    setGuide,
    logout: () => { setGuide(null); client.logout(); },
    dismissReport: () => client.dismissReport(),
    dismissError: () => client.dismissError(),
    dismissNotice: () => client.dismissNotice(),
    switchCharacter: snap.chars ? () => { setGuide(null); client.leaveToCharacters(); } : null,
  };
  return d.skin === 'docs' ? <DocsSkin {...props} /> : <ArtSkin {...props} />;
}

/** Tela de entrada com cara de portal de documentação, para não entregar nada ao abrir. */
function Login({ error, skin }: { error: string | null; skin: Skin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(error);

  async function submit(e: FormEvent, register: boolean) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try { await client.login(username.trim(), password, register); }
    catch (err) { setMsg(err instanceof TypeError ? 'Servidor indisponível. Use "Continuar sem conta".' : (err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="docs login" data-skin={skin}>
      <form className="login-box" onSubmit={(e) => submit(e, false)}>
        <h1>Codex Docs</h1>
        <p className="muted">Entre para acessar o portal. A mesma conta funciona no navegador e no celular.</p>
        <label>Usuário<input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label>
        <label>Senha<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
        {msg && <p className="error">{msg}</p>}
        <div className="row">
          <button type="submit" disabled={busy}>Entrar</button>
          <button type="button" className="secondary" disabled={busy} onClick={(e) => submit(e, true)}>Criar conta</button>
        </div>
        <p className="muted small">
          <a href="#" onClick={(e) => { e.preventDefault(); client.playAsGuest(); }}>Continuar sem conta</a> (salvo só neste aparelho)
        </p>
      </form>
    </div>
  );
}

/** Estado e ações da entrada com conta na nuvem, usados pelas duas telas (Docs e Normal). */
function useCloudLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function run(fn: () => Promise<string | void>) {
    setBusy(true);
    setMsg(null);
    setInfo(null);
    try { const r = await fn(); if (r) setInfo(r); }
    catch (err) { setMsg(err instanceof TypeError ? 'Sem conexão. Tente de novo ou use "Continuar sem conta".' : (err as Error).message); }
    finally { setBusy(false); }
  }
  const valid = () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Digite um e-mail válido');
    if (password.length < 6) throw new Error('Senha: no mínimo 6 caracteres');
  };
  const submit = (e: FormEvent | null, register: boolean) => {
    e?.preventDefault();
    void run(async () => {
      valid();
      const r = await client.loginCloud(email.trim(), password, register);
      if (r === 'confirm') return 'Conta criada. Abra o link que enviamos para o seu e-mail e depois clique em Entrar.';
    });
  };
  const forgot = () => void run(async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) throw new Error('Digite o seu e-mail acima e clique de novo em "Esqueci a senha"');
    await client.recoverPassword(email.trim());
    return 'Se houver conta com esse e-mail, enviamos um link para criar uma senha nova.';
  });
  const google = () => { setBusy(true); client.loginGoogle(); };
  return { email, setEmail, password, setPassword, busy, msg, info, submit, forgot, google };
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" width="16" height="16" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>
  );
}

/** Entrada do modo Normal: tela temática do jogo, com a vila animada ao fundo. */
function ArtLogin({ error }: { error: string | null }) {
  const f = useCloudLogin();
  const err = f.msg ?? error;
  return (
    <div className="art art-login">
      <div className="art-login-scene" aria-hidden="true">
        <GameScene scene="vila" tool={null} anim="hold" working={false} />
      </div>
      <form className="art-login-box" onSubmit={(e) => f.submit(e, false)}>
        <div className="art-login-crest" aria-hidden="true">⚔️</div>
        <h1 className="art-login-title">Medieval Idle CLT</h1>
        <p className="art-login-sub">Colete, crie e cace enquanto o expediente passa. Sua conta guarda o progresso no navegador e no celular.</p>
        <button type="button" className="art-btn art-login-google" disabled={f.busy} onClick={f.google}><GoogleIcon /> Entrar com Google</button>
        <div className="art-login-or"><span>ou com e-mail</span></div>
        <label>E-mail<input type="email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} autoComplete="email" inputMode="email" /></label>
        <label>Senha<input type="password" value={f.password} onChange={(e) => f.setPassword(e.target.value)} autoComplete="current-password" /></label>
        {err && <p className="art-login-error">{err}</p>}
        {f.info && <p className="art-login-info">{f.info}</p>}
        <div className="art-login-row">
          <button type="submit" className="art-btn" disabled={f.busy}>Entrar</button>
          <button type="button" className="art-btn ghost" disabled={f.busy} onClick={() => f.submit(null, true)}>Criar conta</button>
        </div>
        <p className="art-login-links">
          <a href="#" onClick={(e) => { e.preventDefault(); f.forgot(); }}>Esqueci a senha</a>
          {' · '}
          <a href="#" onClick={(e) => { e.preventDefault(); client.playAsGuest(); }}>Jogar sem conta</a>
        </p>
      </form>
    </div>
  );
}

/** Entrada do modo Docs (com conta na nuvem): visual discreto de portal de documentação. */
function CloudLogin({ error, skin }: { error: string | null; skin: Skin }) {
  const { email, setEmail, password, setPassword, busy, msg, info, submit, forgot, google } = useCloudLogin();

  return (
    <div className="docs login" data-skin={skin}>
      <form className="login-box" onSubmit={(e) => submit(e, false)}>
        <h1>Codex Docs</h1>
        <p className="muted">Entre para acessar o portal. A mesma conta funciona no navegador e no celular.</p>
        <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" inputMode="email" /></label>
        <label>Senha<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
        {(msg ?? error) && <p className="error">{msg ?? error}</p>}
        {info && <p className="muted">{info}</p>}
        <div className="row">
          <button type="submit" disabled={busy}>Entrar</button>
          <button type="button" className="secondary" disabled={busy} onClick={() => submit(null, true)}>Criar conta</button>
        </div>
        <div className="row">
          <button type="button" className="secondary google" disabled={busy} onClick={google}>
            <GoogleIcon />
            Entrar com Google
          </button>
        </div>
        <p className="muted small">
          <a href="#" onClick={(e) => { e.preventDefault(); forgot(); }}>Esqueci a senha</a>
          {' · '}
          <a href="#" onClick={(e) => { e.preventDefault(); client.playAsGuest(); }}>Continuar sem conta</a> (salvo só neste aparelho)
        </p>
      </form>
    </div>
  );
}

/** O link do e-mail de troca de senha volta com #access_token=...&type=recovery. */
function readRecoveryToken(): string | null {
  if (!CLOUD || !location.hash.includes('type=recovery')) return null;
  return new URLSearchParams(location.hash.slice(1)).get('access_token');
}

function NewPassword({ token }: { token: string }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const leave = () => { history.replaceState(null, '', location.pathname + location.search); location.reload(); };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (password.length < 6) return setMsg('Senha: no mínimo 6 caracteres');
    setBusy(true);
    setMsg(null);
    try { await client.setNewPassword(token, password); setDone(true); }
    catch (err) { setMsg((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="docs login">
      <form className="login-box" onSubmit={submit}>
        <h1>Medieval Idle CLT</h1>
        {done ? (
          <>
            <p>Senha trocada.</p>
            <div className="row"><button type="button" onClick={leave}>Ir para a entrada</button></div>
          </>
        ) : (
          <>
            <p className="muted">Escolha uma senha nova.</p>
            <label>Senha nova<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
            {msg && <p className="error">{msg}</p>}
            <div className="row">
              <button type="submit" disabled={busy}>Salvar</button>
              <button type="button" className="secondary" onClick={leave}>Cancelar</button>
            </div>
          </>
        )}
      </form>
    </div>
  );
}

/** Primeira tela ao abrir numa janela nova (só PC): escolhe o modo. */
function ModeChooser({ choose, alwaysDocs }: { choose: (s: Skin) => void; alwaysDocs: (v: boolean) => void }) {
  const [always, setAlways] = useState(false);
  return (
    <div className="docs chooser">
      <div className="chooser-box">
        <h1>Medieval Idle CLT</h1>
        <p className="muted">Como deseja abrir?</p>
        <div className="chooser-btns">
          <button onClick={() => choose('art')}>Modo Normal</button>
          <button onClick={() => { if (always) alwaysDocs(true); choose('docs'); }}>Modo Docs</button>
        </div>
        <label className="chooser-check">
          <input type="checkbox" checked={always} onChange={(e) => setAlways(e.target.checked)} /> Sempre abrir no Modo Docs, sem perguntar
        </label>
        <p className="muted small">Atalho: Esc duas vezes abre no Modo Docs. Dá para trocar depois a qualquer momento.</p>
      </div>
    </div>
  );
}
