import { local, DEMO } from './storage.ts';
import { advance, isGameState, newGame, step, type Command, type GameState, type Report, type SkillId } from '@codex/core';

/**
 * Cliente do jogo. Mantém uma cópia local do estado e a avança a cada 250 ms para a tela andar.
 * - Online: o servidor é a fonte da verdade. Cada comando vai para a API e a resposta substitui a cópia local;
 *   a cada 30 s há uma sincronização. O tempo usa o relógio do servidor (diferença medida na resposta).
 * - Convidado: tudo roda no aparelho e fica salvo no local.
 */

export type Session = { kind: 'guest' } | { kind: 'online'; token: string; username: string };

export interface GameEvent { id: number; at: number; skill: SkillId; level: number }

export interface Snapshot {
  session: Session | null;
  state: GameState | null;
  /** Relatório de quando o jogador estava fora (só aparece se rendeu algo relevante). */
  awayReport: Report | null;
  events: GameEvent[];
  error: string | null;
  offline: boolean;
}

const SESSION_KEY = 'codex.session';
const GUEST_KEY = 'codex.guest';
const AWAY_MIN_MS = 60_000;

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
  private snap: Snapshot = { session: null, state: null, awayReport: null, events: [], error: null, offline: false };
  private listeners = new Set<() => void>();
  private clockOffset = 0; // serverNow - Date.now()
  private eventSeq = 0;
  private timers: number[] = [];
  /** Para a tela de Configurações: ajuda a achar por que o jogo trava num navegador. */
  diag = { ticks: 0, tickError: '', commandError: '', lastCommand: '' };

  constructor() {
    const raw = local.getItem(SESSION_KEY) ?? (DEMO ? JSON.stringify({ kind: 'guest' }) : null);
    if (raw) {
      try { this.start(JSON.parse(raw) as Session); } catch { local.removeItem(SESSION_KEY); }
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

  playAsGuest() {
    const session: Session = { kind: 'guest' };
    local.setItem(SESSION_KEY, JSON.stringify(session));
    this.start(session);
  }

  logout() {
    const s = this.snap.session;
    if (s?.kind === 'online') api('/api/logout', s.token, {}).catch(() => {});
    if (s?.kind === 'guest') this.saveGuest();
    local.removeItem(SESSION_KEY);
    this.timers.forEach(clearInterval);
    this.timers = [];
    this.set({ session: null, state: null, awayReport: null, events: [], error: null });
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
    } else if (first) {
      this.applyServer(first, true);
    } else {
      this.sync(true);
    }
    this.timers.push(window.setInterval(() => this.tick(), 250));
    if (session.kind === 'online') this.timers.push(window.setInterval(() => this.sync(false), 30_000));
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  private onVisibility = () => {
    if (document.visibilityState === 'hidden' && this.snap.session?.kind === 'guest') this.saveGuest();
    if (document.visibilityState === 'visible' && this.snap.session?.kind === 'online') this.sync(true);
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
}

export const client = new GameClient();

/** structuredClone não existe em alguns navegadores embutidos antigos: o estado é JSON puro, então JSON serve. */
function clone<T>(v: T): T {
  return typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v));
}
