import { describe, expect, it } from 'vitest';
import { Cloud, CloudError } from '../src/cloud.ts';

/** fetch falso: guarda as chamadas e responde com o que a função devolver. */
function fake(reply: (url: string, init: RequestInit) => [number, unknown]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    const [status, body] = reply(url, init);
    return new Response(body === null ? '' : JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { f, calls };
}
const cfg = { url: 'https://x.supabase.co', anonKey: 'sb_publishable_teste' };
const sessionBody = { access_token: 'at', refresh_token: 'rt', expires_in: 3600, user: { id: 'u1', email: 'a@b.com' } };

describe('cloud', () => {
  it('entra, lê e grava o save com a chave só no apikey e o token do jogador no authorization', async () => {
    const { f, calls } = fake((url) =>
      url.includes('/token') ? [200, sessionBody]
      : url.includes('/rest/v1/saves') ? [200, [{ state: { v: 1 }, rev: 4 }]]
      : [200, { ok: true, rev: 5 }]);
    const c = new Cloud(cfg, f);
    const auth = await c.signIn('a@b.com', 'segredo1');
    expect(auth.userId).toBe('u1');
    const h0 = calls[0].init.headers as Record<string, string>;
    expect(h0.apikey).toBe(cfg.anonKey);
    expect(h0.authorization).toBeUndefined();

    expect(await c.pull(auth)).toEqual({ state: { v: 1 }, rev: 4 });
    expect(calls[1].url).toContain('user_id=eq.u1');
    expect((calls[1].init.headers as Record<string, string>).authorization).toBe('Bearer at');

    expect(await c.push(auth, { v: 2 }, 4)).toEqual({ ok: true, rev: 5 });
    expect(JSON.parse(calls[2].init.body as string)).toEqual({ p_state: { v: 2 }, p_rev: 4 });
  });

  it('conta sem save e erros traduzidos', async () => {
    const { f } = fake((url) => url.includes('/rest/') ? [200, []] : [400, { error_description: 'Invalid login credentials' }]);
    const c = new Cloud(cfg, f);
    await expect(c.signIn('a@b.com', 'x')).rejects.toThrow('E-mail ou senha incorretos');
    await expect(c.signIn('a@b.com', 'x')).rejects.toBeInstanceOf(CloudError);
    expect(await c.pull({ ...sessionBody, accessToken: 'at', refreshToken: 'rt', expiresAt: 0, userId: 'u1', email: '' })).toEqual({ state: null, rev: 0 });
  });

  it('cadastro com confirmação por e-mail devolve null; e-mail repetido dá erro', async () => {
    let body: unknown = { id: 'u1', identities: [{}] };
    const c = new Cloud(cfg, fake(() => [200, body]).f);
    expect(await c.signUp('a@b.com', 'segredo1')).toBeNull();
    body = { id: 'u1', identities: [] };
    await expect(c.signUp('a@b.com', 'segredo1')).rejects.toThrow('já tem conta');
  });

  it('entrar com Google: endereço de ida e leitura do retorno', async () => {
    const { f, calls } = fake(() => [200, { id: 'u9', email: 'g@gmail.com' }]);
    const c = new Cloud(cfg, f);
    expect(c.googleUrl('https://site/jogo/')).toBe('https://x.supabase.co/auth/v1/authorize?provider=google&redirect_to=https%3A%2F%2Fsite%2Fjogo%2F');
    const auth = await c.fromRedirect('#access_token=at9&expires_in=3600&refresh_token=rt9&token_type=bearer');
    expect(auth).toMatchObject({ accessToken: 'at9', refreshToken: 'rt9', userId: 'u9', email: 'g@gmail.com' });
    expect(calls[0].url).toBe('https://x.supabase.co/auth/v1/user');
    expect(await c.fromRedirect('#access_token=a&refresh_token=b&type=recovery')).toBeNull();
    await expect(c.fromRedirect('#error=access_denied&error_description=Usuário+cancelou')).rejects.toThrow('Usuário cancelou');
  });
});
