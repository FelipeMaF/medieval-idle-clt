import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { CommandError, newGame, step, type Command, type GameState } from '@codex/core';

/**
 * Servidor do protótipo: contas, save único por conta e progresso calculado com o relógio do servidor
 * (o relógio do aparelho não conta, para evitar trapaça).
 */
export interface AppOptions { dbPath: string; staticDir?: string; now?: () => number }

export function createApp(opts: AppOptions) {
  const now = opts.now ?? Date.now;
  const db = new DatabaseSync(opts.dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      pass_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS saves (
      user_id INTEGER PRIMARY KEY REFERENCES users(id),
      state TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  const hashPassword = (pw: string, salt = randomBytes(16).toString('hex')) =>
    `${salt}:${scryptSync(pw, salt, 32).toString('hex')}`;
  const checkPassword = (pw: string, stored: string) => {
    const [salt, hash] = stored.split(':');
    const got = scryptSync(pw, salt, 32);
    return timingSafeEqual(got, Buffer.from(hash, 'hex'));
  };
  const sha = (t: string) => createHash('sha256').update(t).digest('hex');

  function newSession(userId: number): string {
    const token = randomBytes(32).toString('base64url');
    db.prepare('INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?, ?, ?)').run(sha(token), userId, now());
    return token;
  }

  function userFromRequest(req: IncomingMessage): number | null {
    const auth = req.headers.authorization ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return null;
    const row = db.prepare('SELECT user_id FROM sessions WHERE token_hash = ?').get(sha(token)) as { user_id: number } | undefined;
    return row?.user_id ?? null;
  }

  function loadState(userId: number): GameState {
    const row = db.prepare('SELECT state FROM saves WHERE user_id = ?').get(userId) as { state: string } | undefined;
    return row ? JSON.parse(row.state) : newGame(now());
  }
  function saveState(userId: number, s: GameState) {
    db.prepare(`INSERT INTO saves (user_id, state, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at`)
      .run(userId, JSON.stringify(s), now());
  }

  /** Lê o save, avança até agora, aplica o comando (se houver) e grava. */
  function play(userId: number, cmd?: Command) {
    const s = loadState(userId);
    const report = step(s, now(), cmd);
    saveState(userId, s);
    return { state: s, report, serverNow: now() };
  }

  async function readJson(req: IncomingMessage): Promise<any> {
    let body = '';
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 10_000) throw new HttpError(413, 'Corpo grande demais');
    }
    try { return body ? JSON.parse(body) : {}; } catch { throw new HttpError(400, 'JSON inválido'); }
  }

  function send(res: ServerResponse, status: number, data: unknown) {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(data));
  }

  async function api(req: IncomingMessage, res: ServerResponse, path: string) {
    if (req.method === 'POST' && (path === '/api/register' || path === '/api/login')) {
      const { username, password } = await readJson(req);
      if (typeof username !== 'string' || !/^[\w.-]{3,24}$/.test(username)) throw new HttpError(400, 'Usuário: 3 a 24 letras, números, ponto, traço ou _');
      if (typeof password !== 'string' || password.length < 6) throw new HttpError(400, 'Senha: no mínimo 6 caracteres');
      let userId: number;
      if (path === '/api/register') {
        const exists = db.prepare('SELECT 1 FROM users WHERE username = ?').get(username);
        if (exists) throw new HttpError(409, 'Usuário já existe');
        const r = db.prepare('INSERT INTO users (username, pass_hash, created_at) VALUES (?, ?, ?)').run(username, hashPassword(password), now());
        userId = Number(r.lastInsertRowid);
        saveState(userId, newGame(now()));
      } else {
        const u = db.prepare('SELECT id, pass_hash FROM users WHERE username = ?').get(username) as { id: number; pass_hash: string } | undefined;
        if (!u || !checkPassword(password, u.pass_hash)) throw new HttpError(401, 'Usuário ou senha incorretos');
        userId = u.id;
      }
      return send(res, 200, { token: newSession(userId), username, ...play(userId) });
    }

    const userId = userFromRequest(req);
    if (userId === null) throw new HttpError(401, 'Sessão expirada');

    if (req.method === 'GET' && path === '/api/state') return send(res, 200, play(userId));
    if (req.method === 'POST' && path === '/api/command') {
      const { cmd } = await readJson(req);
      if (!cmd || typeof cmd.type !== 'string') throw new HttpError(400, 'Comando inválido');
      return send(res, 200, play(userId, cmd as Command));
    }
    if (req.method === 'POST' && path === '/api/logout') {
      const token = (req.headers.authorization ?? '').slice(7);
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token));
      return send(res, 200, { ok: true });
    }
    throw new HttpError(404, 'Não encontrado');
  }

  const MIME: Record<string, string> = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
    '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.ico': 'image/x-icon',
  };

  async function serveStatic(res: ServerResponse, path: string) {
    if (!opts.staticDir) return send(res, 404, { error: 'Não encontrado' });
    const safe = normalize(decodeURIComponent(path)).replace(/^(\.\.[/\\])+/, '');
    let file = join(opts.staticDir, safe);
    const isFile = await stat(file).then((s) => s.isFile(), () => false);
    if (!isFile) file = join(opts.staticDir, 'index.html'); // rotas do app (ex.: /docs/guia) caem no index
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  }

  return async function handler(req: IncomingMessage, res: ServerResponse) {
    const path = new URL(req.url ?? '/', 'http://x').pathname;
    try {
      if (path.startsWith('/api/')) await api(req, res, path);
      else await serveStatic(res, path);
    } catch (e) {
      if (e instanceof HttpError) send(res, e.status, { error: e.message });
      else if (e instanceof CommandError) send(res, 400, { error: e.message });
      else { console.error(e); send(res, 500, { error: 'Erro interno' }); }
    }
  };
}

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
