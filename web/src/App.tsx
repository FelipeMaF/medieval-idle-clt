import { useState, useSyncExternalStore, type FormEvent } from 'react';
import type { Command } from '@codex/core';
import { client, type Snapshot } from './client.ts';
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
}

export default function App() {
  const snap = useSyncExternalStore(client.subscribe, client.getSnapshot);
  const d = useDisguise();

  if (!snap.session || !snap.state) return <Login error={snap.error} skin={d.skin} />;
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
