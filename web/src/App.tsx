import { useState, useSyncExternalStore, type FormEvent } from 'react';
import type { Command } from '@codex/core';
import { client, type Snapshot } from './client.ts';
import { CLOUD } from './cloud.ts';
import { useDisguise, type Page, type Prefs, type Skin } from './disguise.ts';
import { ArtSkin } from './art/ArtSkin.tsx';
import { DocsSkin } from './docs/DocsSkin.tsx';
import './docs/docs.css';
import './art/art.css';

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
}

export default function App() {
  const snap = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const d = useDisguise();

  const recovery = readRecoveryToken();
  if (recovery) return <NewPassword token={recovery} />;
  if (!snap.session) return CLOUD ? <CloudLogin error={snap.error} skin={d.skin} /> : <Login error={snap.error} skin={d.skin} />;
  if (!snap.state) return <div className="docs login" data-skin={d.skin}><div className="login-box"><h1>Codex Docs</h1><p className="muted">Carregando…</p></div></div>;
  if (!d.chosen) return <ModeChooser choose={d.choose} alwaysDocs={(v) => d.setPrefs({ ...d.prefs, alwaysDocs: v })} />;

  const props: SkinProps = {
    snap: snap as SkinProps['snap'],
    page: d.page,
    setPage: d.setPage,
    dispatch: (c) => void client.dispatch(c),
    toggleSkin: d.toggle,
    prefs: d.prefs,
    setPrefs: d.setPrefs,
    logout: () => client.logout(),
    dismissReport: () => client.dismissReport(),
    dismissError: () => client.dismissError(),
    dismissNotice: () => client.dismissNotice(),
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

/** Entrada com conta na nuvem (e-mail e senha). Mesmo visual discreto de portal de documentação. */
function CloudLogin({ error, skin }: { error: string | null; skin: Skin }) {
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
          <button type="button" className="secondary google" disabled={busy} onClick={() => { setBusy(true); client.loginGoogle(); }}>
            <svg viewBox="0 0 48 48" width="16" height="16" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.6 5.9c4.4-4.1 7-10.1 7-17.6z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>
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
        <h1>Codex Docs</h1>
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

/** Primeira tela ao abrir numa janela nova (só PC): escolhe o modo. Discreta, com o visual do modo docs. */
function ModeChooser({ choose, alwaysDocs }: { choose: (s: Skin) => void; alwaysDocs: (v: boolean) => void }) {
  const [always, setAlways] = useState(false);
  return (
    <div className="docs chooser">
      <div className="chooser-box">
        <h1>Codex</h1>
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
