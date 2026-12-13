import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';

let clock = 1_700_000_000_000;
let server: Server;
let base = '';

beforeAll(async () => {
  server = createServer(createApp({ dbPath: ':memory:', now: () => clock }));
  await new Promise<void>((r) => server.listen(0, r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

const call = async (path: string, body?: unknown, token?: string) => {
  const res = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json() as any };
};

describe('api', () => {
  it('conta, comando, progresso pelo relógio do servidor e login em outro aparelho', async () => {
    const reg = await call('/api/register', { username: 'felipe', password: 'segredo1' });
    expect(reg.status).toBe(200);
    const token = reg.data.token;

    const start = await call('/api/command', { cmd: { type: 'gather', actionId: 'mineracao_ore_t1' } }, token);
    expect(start.data.state.activity.actionId).toBe('mineracao_ore_t1');

    clock += 60_000;
    const later = await call('/api/state', undefined, token);
    expect(later.data.report.actions).toBe(10); // à mão: 6 s por pedra

    // "outro aparelho": novo login vê o mesmo save
    const login = await call('/api/login', { username: 'Felipe', password: 'segredo1' });
    expect(login.data.state.inventory.ore_t1).toBe(10);

    expect((await call('/api/login', { username: 'felipe', password: 'errada1' })).status).toBe(401);
    expect((await call('/api/register', { username: 'felipe', password: 'segredo1' })).status).toBe(409);
    expect((await call('/api/state')).status).toBe(401);
    const bad = await call('/api/command', { cmd: { type: 'gather', actionId: 'mineracao_ore_t5' } }, token);
    expect(bad.status).toBe(400);
  });
});
