import { local, DEMO } from './storage.ts';
import { Cloud, CLOUD, CloudError, type CloudAuth } from './cloud.ts';
import { advance, isGameState, newGame, step, type Command, type GameState, type Report, type SkillId } from '@codex/core';

/**
 * Cliente do jogo. Mantém uma cópia local do estado e a avança a cada 250 ms para a tela andar.
 * - Online: o servidor é a fonte da verdade. Cada comando vai para a API e a resposta substitui a cópia local;
 *   a cada 30 s há uma sincronização. O tempo usa o relógio do servidor (diferença medida na resposta).
 * - Convidado: tudo roda no aparelho e fica salvo no local.
 */

export type Session =
  | { kind: 'guest' }
  | { kind: 'online'; token: string; username: string }
  /** Conta na nuvem (Supabase): o aparelho calcula e grava o save na nuvem. */
  | { kind: 'cloud'; auth: CloudAuth };

export interface GameEvent { id: number; at: number; skill: SkillId; level: number }

export interface Snapshot {
  session: Session | null;
  state: GameState | null;
  /** Relatório de quando o jogador estava fora (só aparece se rendeu algo relevante). */
  awayReport: Report | null;
  events: GameEvent[];
  error: string | null;
  offline: boolean;
  /** Aviso curto e informativo (ex.: progresso trazido de outro aparelho). */
  notice: string | null;
}

const SESSION_KEY = 'codex.session';
const GUEST_KEY = 'codex.guest';
const AWAY_MIN_MS = 60_000;
/** Cópia local do save da nuvem, para abrir rápido e não perder nada sem internet. */
const cloudCacheKey = (uid: string) => `codex.cloud.${uid}`;
/** Sem comandos novos, grava de tempos em tempos só para a nuvem não ficar muito atrás (limite offline de 8 h). */
const CLOUD_PUSH_MS = 5 * 60_000;

async function api<T>(path: string, token?: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data: any = null;
  try { data = await res.json(); } catch { /* sem corpo */ }
  if (!res.ok) throw new ApiError(res.status, data?.error ?? `Erro ${res.status}`);
  return data as T;
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

interface ServerPlay { state: GameState; report: Report; serverNow: number }

export class GameClient {
  private snap: Snapshot = { session: null, state: null, awayReport: null, events: [], error: null, offline: false, notice: null };
  private cloud = CLOUD ? new Cloud(CLOUD) : null;
  /** Revisão do save da nuvem que este aparelho tem (0 = a conta ainda não tem save). */
  private rev = 0;
  private pushing: Promise<void> | null = null;
  private pushTimer = 0;
  /** Comandos feitos aqui que a nuvem ainda não recebeu. Se outro aparelho gravou antes, são refeitos sobre o save dele. */
  private pending: Command[] = [];
  private listeners = new Set<() => void>();
  private clockOffset = 0; // serverNow - Date.now()
  private eventSeq = 0;
  private timers: number[] = [];
  /** Para a tela de Configurações: ajuda a achar por que o jogo trava num navegador. */
  diag = { ticks: 0, tickError: '', commandError: '', lastCommand: '' };

  constructor() {
    if (this.cloud && /[#&](access_token|error)=/.test(location.hash) && !location.hash.includes('type=recovery')) {
      void this.finishGoogle();
      return;
    }
    const raw = local.getItem(SESSION_KEY) ?? (DEMO && !CLOUD ? JSON.stringify({ kind: 'guest' }) : null);
    if (raw) {
      try {
        const s = JSON.parse(raw) as Session;
        if (s.kind === 'cloud' && !this.cloud) throw new Error('sem nuvem');
        if (s.kind === 'online' && CLOUD) throw new Error('sem servidor');
        this.start(s);
      } catch { local.removeItem(SESSION_KEY); }
    }
  }

  subscribe = (fn: () => void) => { this.listeners.add(fn); return () => this.listeners.delete(fn); };
  getSnapshot = () => this.snap;

  private set(patch: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  now() { return Date.now() + this.clockOffset; }

  // ---------- sessão ----------

  async login(username: string, password: string, register: boolean) {
    const data = await api<ServerPlay & { token: string; username: string }>(
      register ? '/api/register' : '/api/login', undefined, { username, password });
    const session: Session = { kind: 'online', token: data.token, username: data.username };
    local.setItem(SESSION_KEY, JSON.stringify(session));
    this.start(session, data);
  }

  /** Entra ou cria conta na nuvem. Devolve 'confirm' quando o Supabase pede para confirmar o e-mail primeiro. */
  async loginCloud(email: string, password: string, register: boolean): Promise<'ok' | 'confirm'> {
    const c = this.cloud!;
    const auth = register ? await c.signUp(email, password) : await c.signIn(email, password);
    if (!auth) return 'confirm';
    const session: Session = { kind: 'cloud', auth };
    local.setItem(SESSION_KEY, JSON.stringify(session));
    this.start(session);
    return 'ok';
  }

  /** Vai para o Google; ao voltar, finishGoogle termina a entrada. */
  loginGoogle() {
    location.assign(this.cloud!.googleUrl(location.origin + import.meta.env.BASE_URL));
  }

  private async finishGoogle() {
    const hash = location.hash;
    history.replaceState(null, '', location.pathname + location.search); // tira o token do endereço
    try {
      const auth = await this.cloud!.fromRedirect(hash);
      if (!auth) return;
      const session: Session = { kind: 'cloud', auth };
      local.setItem(SESSION_KEY, JSON.stringify(session));
      this.start(session);
    } catch (e) {
      this.set({ error: e instanceof TypeError ? 'Sem conexão. Tente de novo.' : `Não deu para entrar com Google: ${(e as Error).message}` });
    }
  }

  async recoverPassword(email: string) {
    await this.cloud!.recover(email, location.origin + import.meta.env.BASE_URL);
  }

  async setNewPassword(accessToken: string, password: string) {
    await this.cloud!.updatePassword(accessToken, password);
  }

  playAsGuest() {
    const session: Session = { kind: 'guest' };
    local.setItem(SESSION_KEY, JSON.stringify(session));
    this.start(session);
  }

  logout() {
    const s = this.snap.session;
    if (s?.kind === 'online') api('/api/logout', s.token, {}).catch(() => {});
    if (s?.kind === 'guest') this.saveGuest();
    if (s?.kind === 'cloud') {
      const auth = s.auth;
      this.saveCloudCache();
      // grava o que falta antes de sair; depois encerra a sessão na nuvem
      const c = this.cloud!;
      const last = this.snap.state;
      const final = last && this.pending.length ? c.push(auth, last, this.rev).catch(() => {}) : Promise.resolve();
      final.finally(() => c.signOut(auth).catch(() => {}));
    }
    local.removeItem(SESSION_KEY);
    this.timers.forEach(clearInterval);
    this.timers = [];
    clearTimeout(this.pushTimer);
    this.pending = [];
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.set({ session: null, state: null, awayReport: null, events: [], error: null, offline: false, notice: null });
  }

  private start(session: Session, first?: ServerPlay) {
    this.set({ session, error: null });
    if (session.kind === 'guest') {
      let state: GameState;
      try {
        const saved = JSON.parse(local.getItem(GUEST_KEY) ?? 'null');
        state = isGameState(saved) ? saved : newGame(Date.now());
      } catch { state = newGame(Date.now()); }
      const report = advance(state, Date.now());
      this.set({ state, awayReport: this.worthShowing(report) });
      this.saveGuest();
      this.timers.push(window.setInterval(() => this.saveGuest(), 5000));
    } else if (session.kind === 'cloud') {
      this.startCloud(session.auth);
    } else if (first) {
      this.applyServer(first, true);
    } else {
      this.sync(true);
    }
    this.timers.push(window.setInterval(() => this.tick(), 250));
    if (session.kind === 'online') this.timers.push(window.setInterval(() => this.sync(false), 30_000));
    if (session.kind === 'cloud') {
      this.timers.push(window.setInterval(() => { void this.pushCloud(); }, CLOUD_PUSH_MS));
      this.timers.push(window.setInterval(() => this.saveCloudCache(), 5000));
    }
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  private onVisibility = () => {
    if (document.visibilityState === 'hidden' && this.snap.session?.kind === 'guest') this.saveGuest();
    if (document.visibilityState === 'visible' && this.snap.session?.kind === 'online') this.sync(true);
    if (this.snap.session?.kind === 'cloud') {
      if (document.visibilityState === 'hidden') { this.saveCloudCache(); void this.pushCloud(); }
      else void this.pullCloud(true);
    }
  };

  private worthShowing(r: Report): Report | null {
    return r.elapsedMs >= AWAY_MIN_MS && (r.actions > 0 || r.bagFull) ? r : null;
  }

  private saveGuest() {
    if (this.snap.session?.kind === 'guest' && this.snap.state) local.setItem(GUEST_KEY, JSON.stringify(this.snap.state));
  }

  private applyServer(data: ServerPlay, showAway: boolean) {
    this.clockOffset = data.serverNow - Date.now();
    this.set({
      state: data.state,
      offline: false,
      awayReport: showAway ? this.worthShowing(data.report) ?? this.snap.awayReport : this.snap.awayReport,
    });
  }

  private async sync(showAway: boolean) {
    const s = this.snap.session;
    if (s?.kind !== 'online') return;
    try {
      this.applyServer(await api<ServerPlay>('/api/state', s.token), showAway);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { this.logout(); this.set({ error: 'Sessão expirada. Entre de novo.' }); }
      else this.set({ offline: true });
    }
  }

  // ---------- nuvem ----------

  private async startCloud(auth: CloudAuth) {
    // abre na hora com a cópia local; a nuvem confirma logo em seguida
    const cached = this.readCloudCache(auth.userId);
    if (cached) {
      this.rev = cached.rev;
      const state = cached.state;
      const report = advance(state, Date.now());
      this.set({ state, awayReport: this.worthShowing(report) });
    } else {
      this.rev = 0;
    }
    await this.pullCloud(true, true);
  }

  /** Token válido (renova uns minutos antes de vencer). Sessão perdida: volta para a tela de entrada. */
  private async cloudAuth(): Promise<CloudAuth | null> {
    const s = this.snap.session;
    if (s?.kind !== 'cloud') return null;
    if (s.auth.expiresAt - Date.now() > 120_000) return s.auth;
    try {
      const auth = await this.cloud!.refresh(s.auth);
      const session: Session = { kind: 'cloud', auth };
      local.setItem(SESSION_KEY, JSON.stringify(session));
      this.set({ session });
      return auth;
    } catch (e) {
      if (e instanceof CloudError && e.status >= 400 && e.status < 500) {
        this.logout();
        this.set({ error: 'Sessão expirada. Entre de novo.' });
        return null;
      }
      throw e;
    }
  }

  /** Busca o save da nuvem. first: primeira leitura desta sessão (decide o que fazer com conta nova). */
  private async pullCloud(showAway: boolean, first = false) {
    try {
      const auth = await this.cloudAuth();
      if (!auth) return;
      const remote = await this.cloud!.pull<GameState>(auth);
      if (this.snap.session?.kind !== 'cloud' || this.snap.session.auth.userId !== auth.userId) return;
      if (remote.state && isGameState(remote.state)) {
        if (remote.rev !== this.rev || !this.snap.state) {
          const hadLocal = !!this.snap.state && !first;
          const before = activityKey(this.snap.state);
          this.adoptCloud(remote.state, remote.rev, showAway);
          if (this.pending.length) this.schedulePush();
          if (hadLocal && activityKey(this.snap.state) !== before) this.set({ notice: 'Progresso atualizado com o de outro aparelho.' });
        }
      } else if (first) {
        // conta sem save: começa com o progresso sem conta deste aparelho (se houver) ou um jogo novo
        let state = this.snap.state;
        let fromGuest = false;
        if (!state) {
          try {
            const g = JSON.parse(local.getItem(GUEST_KEY) ?? 'null');
            if (isGameState(g)) { state = g; fromGuest = true; }
          } catch { /* save sem conta estragado */ }
        }
        state ??= newGame(Date.now());
        this.rev = 0;
        const report = advance(state, Date.now());
        this.set({ state, awayReport: this.worthShowing(report),
          notice: fromGuest ? 'O progresso sem conta deste aparelho foi levado para a sua conta.' : this.snap.notice });
        await this.pushCloud();
      }
      this.set({ offline: false });
    } catch {
      if (!this.snap.state) { const state = newGame(Date.now()); this.set({ state }); }
      this.set({ offline: true });
    }
  }

  /** Passa a usar o save da nuvem e refaz por cima os comandos deste aparelho que ela ainda não tinha. */
  private adoptCloud(state: GameState, rev: number, showAway: boolean) {
    this.rev = rev;
    const report = advance(state, Date.now());
    for (const cmd of this.pending) {
      try { step(state, Date.now(), cmd); } catch { /* não vale mais no save novo (ex.: item já gasto) */ }
    }
    this.set({ state, awayReport: showAway ? this.worthShowing(report) ?? this.snap.awayReport : this.snap.awayReport });
    this.saveCloudCache();
  }

  /** Grava o save na nuvem (uma gravação por vez). Se outro aparelho gravou antes, passa a usar o save dele. */
  pushCloud(): Promise<void> {
    if (this.pushing) return this.pushing;
    this.pushing = (async () => {
      try {
        const state = this.snap.state;
        if (!state || this.snap.session?.kind !== 'cloud') return;
        const auth = await this.cloudAuth();
        if (!auth) return;
        const sent = this.pending.length;
        const r = await this.cloud!.push(auth, state, this.rev);
        if (this.snap.session?.kind !== 'cloud' || this.snap.session.auth.userId !== auth.userId) return; // saiu enquanto gravava
        if (r.ok) {
          this.rev = r.rev;
          this.pending = this.pending.slice(sent);
        } else if (r.state && isGameState(r.state)) {
          const before = activityKey(this.snap.state);
          this.adoptCloud(r.state, r.rev, false);
          if (this.pending.length) this.schedulePush();
          else if (activityKey(this.snap.state) !== before) this.set({ notice: 'Progresso atualizado com o de outro aparelho.' });
        } else {
          this.rev = r.rev; // save sumiu da nuvem: grava de novo na próxima
        }
        this.saveCloudCache();
        this.set({ offline: false });
      } catch {
        this.set({ offline: true });
      } finally {
        this.pushing = null;
      }
    })();
    return this.pushing;
  }

  private schedulePush() {
    clearTimeout(this.pushTimer);
    this.pushTimer = window.setTimeout(() => { void this.pushCloud(); }, 1500);
  }

  private readCloudCache(uid: string): { rev: number; state: GameState } | null {
    try {
      const c = JSON.parse(local.getItem(cloudCacheKey(uid)) ?? 'null');
      return c && typeof c.rev === 'number' && isGameState(c.state) ? c : null;
    } catch { return null; }
  }

  private saveCloudCache() {
    const s = this.snap.session;
    if (s?.kind === 'cloud' && this.snap.state) local.setItem(cloudCacheKey(s.auth.userId), JSON.stringify({ rev: this.rev, state: this.snap.state }));
  }

  // ---------- jogo ----------

  private tick() {
    const cur = this.snap.state;
    if (!cur) return;
    try {
      const next = clone(cur);
      const r = advance(next, this.now());
      const events = r.levelUps.length ? this.pushEvents(r) : this.snap.events;
      this.diag.ticks++;
      this.set({ state: next, events });
    } catch (e) {
      this.diag.tickError = String((e as Error)?.stack ?? e).slice(0, 300);
      this.set({ error: `Erro interno: ${(e as Error)?.message ?? e}` });
    }
  }

  private pushEvents(r: Report): GameEvent[] {
    const add = r.levelUps.map((l) => ({ id: ++this.eventSeq, at: Date.now(), skill: l.skill, level: l.to }));
    return [...add.reverse(), ...this.snap.events].slice(0, 20);
  }

  async dispatch(cmd: Command) {
    const cur = this.snap.state;
    const s = this.snap.session;
    if (!cur || !s) return;
    // aplica na hora (resposta imediata na tela); o servidor confirma ou corrige
    this.diag.lastCommand = cmd.type;
    let next: GameState;
    try {
      next = clone(cur);
      step(next, this.now(), cmd);
    } catch (e) {
      this.diag.commandError = String((e as Error)?.message ?? e).slice(0, 200);
      this.set({ error: (e as Error).message });
      return;
    }
    this.set({ state: next, error: null });
    if (s.kind === 'guest') { this.saveGuest(); return; }
    if (s.kind === 'cloud') { this.pending.push(cmd); this.saveCloudCache(); this.schedulePush(); return; }
    try {
      this.applyServer(await api<ServerPlay>('/api/command', s.token, { cmd }), false);
    } catch (e) {
      if (e instanceof ApiError) this.set({ error: e.message });
      else this.set({ offline: true, error: 'Sem conexão com o servidor; o comando não foi salvo.' });
      this.sync(false);
    }
  }

  dismissReport() { this.set({ awayReport: null }); }
  dismissError() { this.set({ error: null }); }
  dismissNotice() { this.set({ notice: null }); }
}

export const client = new GameClient();

/** structuredClone não existe em alguns navegadores embutidos antigos: o estado é JSON puro, então JSON serve. */
function clone<T>(v: T): T {
  return typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v));
}

/** Identifica a atividade em curso, para avisar quando outro aparelho trocou de atividade. */
function activityKey(s: GameState | null): string {
  if (!s?.activity) return '';
  const { progressMs: _p, remaining: _r, ...rest } = s.activity as typeof s.activity & { progressMs?: number; remaining?: number };
  return JSON.stringify(rest);
}
