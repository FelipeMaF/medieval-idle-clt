/**
 * Conta na nuvem (Supabase): login por e-mail e senha e um save por conta.
 * Usa só fetch (sem biblioteca) para a página única da demo continuar leve.
 *
 * O progresso é calculado no aparelho; a nuvem guarda o save com um número de revisão (rev).
 * Ao gravar, o aparelho manda a rev que leu: se outro aparelho gravou antes, a nuvem recusa e devolve
 * o save mais novo, que o aparelho passa a usar. A tabela e a função estão em supabase/schema.sql.
 */

/** anonKey: a chave publicável do projeto (sb_publishable_...) ou a anon antiga. Pode ficar no site; quem protege os dados são as regras do banco. */
export interface CloudConfig { url: string; anonKey: string }

export interface CloudAuth {
  accessToken: string;
  refreshToken: string;
  /** Quando o accessToken vence (ms desde 1970). */
  expiresAt: number;
  userId: string;
  email: string;
}

export interface CloudSave<S> { state: S | null; rev: number }
export type PushResult<S> = { ok: true; rev: number } | { ok: false; rev: number; state: S | null };

export class CloudError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

const env = import.meta.env ?? {};
/** Configurada no build (VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY). Sem ela, o login na nuvem não aparece. */
export const CLOUD: CloudConfig | null = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
  ? { url: String(env.VITE_SUPABASE_URL).replace(/\/+$/, ''), anonKey: String(env.VITE_SUPABASE_ANON_KEY) }
  : null;

/** Mensagens do Supabase em português (as mais comuns). */
function translate(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return 'E-mail ou senha incorretos';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Este e-mail já tem conta. Use "Entrar".';
  if (m.includes('email not confirmed')) return 'Confirme o e-mail (veja a caixa de entrada) e depois entre.';
  if (m.includes('password should be at least')) return 'Senha: no mínimo 6 caracteres';
  if (m.includes('unable to validate email') || m.includes('invalid format')) return 'E-mail inválido';
  if (m.includes('rate limit') || m.includes('too many')) return 'Muitas tentativas. Espere um pouco e tente de novo.';
  if (m.includes('refresh token')) return 'Sessão expirada. Entre de novo.';
  return msg;
}

export class Cloud {
  private cfg: CloudConfig;
  private fetcher: typeof fetch;
  constructor(cfg: CloudConfig, fetcher: typeof fetch = (...a) => fetch(...a)) { this.cfg = cfg; this.fetcher = fetcher; }

  private async call<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
    const res = await this.fetcher(this.cfg.url + path, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      // Chave publicável (sb_publishable_...) ou anon antiga vai no apikey; o token do jogador, quando há, no authorization.
      headers: {
        apikey: this.cfg.anonKey,
        'content-type': 'application/json',
        ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const text = await res.text();
    let data: any = null;
    try { data = text ? JSON.parse(text) : null; } catch { /* sem JSON */ }
    if (!res.ok) {
      const msg = data?.msg ?? data?.error_description ?? data?.message ?? data?.error ?? `Erro ${res.status}`;
      throw new CloudError(res.status, translate(String(msg)));
    }
    return data as T;
  }

  private toAuth(d: any): CloudAuth {
    return {
      accessToken: d.access_token,
      refreshToken: d.refresh_token,
      expiresAt: Date.now() + (Number(d.expires_in) || 3600) * 1000,
      userId: d.user.id,
      email: d.user.email,
    };
  }

  /** Cria a conta. Devolve null quando o Supabase pede confirmação por e-mail antes de entrar. */
  async signUp(email: string, password: string): Promise<CloudAuth | null> {
    const d = await this.call<any>('/auth/v1/signup', { body: { email, password } });
    if (d?.access_token) return this.toAuth(d);
    // Com confirmação ligada, e-mail já usado volta como usuário sem identidades.
    if (d?.identities && d.identities.length === 0) throw new CloudError(400, translate('already registered'));
    return null;
  }

  async signIn(email: string, password: string): Promise<CloudAuth> {
    return this.toAuth(await this.call('/auth/v1/token?grant_type=password', { body: { email, password } }));
  }

  async refresh(a: CloudAuth): Promise<CloudAuth> {
    return this.toAuth(await this.call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: a.refreshToken } }));
  }

  async signOut(a: CloudAuth): Promise<void> {
    await this.call('/auth/v1/logout', { body: {}, token: a.accessToken });
  }

  /** Endereço para entrar com Google: o Supabase manda para o Google e volta para redirectTo com o token no #. */
  googleUrl(redirectTo: string): string {
    return `${this.cfg.url}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(redirectTo)}`;
  }

  /** Lê o retorno do Google (#access_token=...&refresh_token=...). null se o endereço não é um retorno de login. */
  async fromRedirect(hash: string): Promise<CloudAuth | null> {
    const q = new URLSearchParams(hash.replace(/^#/, ''));
    const err = q.get('error_description') ?? q.get('error');
    if (err) {
      let text = err.replace(/\+/g, ' ');
      try { text = decodeURIComponent(text); } catch { /* já estava legível */ }
      throw new CloudError(400, translate(text));
    }
    const access = q.get('access_token');
    const refresh = q.get('refresh_token');
    if (!access || !refresh || q.get('type') === 'recovery') return null;
    const user = await this.call<any>('/auth/v1/user', { token: access });
    return this.toAuth({ access_token: access, refresh_token: refresh, expires_in: q.get('expires_in'), user });
  }

  /** Manda o e-mail de troca de senha; o link volta para esta página. */
  async recover(email: string, redirectTo: string): Promise<void> {
    await this.call(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, { body: { email } });
  }

  /** Troca a senha com o token que veio no link do e-mail. */
  async updatePassword(accessToken: string, password: string): Promise<void> {
    await this.call('/auth/v1/user', { method: 'PUT', body: { password }, token: accessToken });
  }

  async pull<S>(a: CloudAuth): Promise<CloudSave<S>> {
    const rows = await this.call<{ state: S; rev: number }[]>(
      `/rest/v1/saves?select=state,rev&user_id=eq.${encodeURIComponent(a.userId)}`, { token: a.accessToken });
    return rows[0] ? { state: rows[0].state, rev: rows[0].rev } : { state: null, rev: 0 };
  }

  async push<S>(a: CloudAuth, state: S, rev: number): Promise<PushResult<S>> {
    return this.call<PushResult<S>>('/rest/v1/rpc/push_save', { body: { p_state: state, p_rev: rev }, token: a.accessToken });
  }
}
