# Medieval Idle CLT

Jogo idle de fantasia medieval para web e celular, com coleta, caçada, criação e um "modo disfarce"
que troca a tela por uma página com cara de documentação técnica (e continua jogável).

**Jogar no navegador:** https://felipemaf.github.io/medieval-idle-clt/

> Entre com e-mail e senha para o progresso ficar igual em qualquer navegador ou celular,
> ou jogue sem conta (o progresso fica só no aparelho). As contas ficam no Supabase.

## Como rodar

Requer Node 22 ou mais novo.

```bash
npm install --legacy-peer-deps
cd web
npm run dev              # app em http://localhost:5173
```

Para testar com conta, rode também o servidor em outro terminal, na raiz: `npm run dev:server` (API em :8787).
Testes: `npm test` na raiz.

## Conta na nuvem (Supabase)

Com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` no build, a tela de entrada pede e-mail e senha e o save
fica numa conta do Supabase, igual em qualquer navegador ou celular. O progresso é calculado no aparelho;
a nuvem guarda o save com um número de revisão e recusa gravar por cima de um save mais novo de outro aparelho
(o aparelho então pega o save novo e refaz por cima os comandos que ainda não tinham ido).
Sem essas variáveis, o jogo funciona como antes.

Preparar o projeto no Supabase (uma vez):

1. Criar um projeto em https://supabase.com (plano grátis).
2. SQL Editor: colar o conteúdo de `supabase/schema.sql` e clicar em Run.
3. Authentication → Sign In / Providers → Email: desligar "Confirm email" (opcional; ligado, o jogador confirma pelo link do e-mail antes de entrar).
4. Authentication → URL Configuration: Site URL = endereço do site (ex.: `https://<usuario>.github.io/<repo>/`).
5. Project Settings → API Keys: copiar a URL do projeto e a chave publicável (`sb_publishable_...`).
6. No GitHub: Settings → Secrets and variables → Actions → aba Variables: criar `SUPABASE_URL` e
   `SUPABASE_PUBLISHABLE_KEY`. O workflow do Pages usa as duas no build.

Entrar com Google (opcional): no Google Cloud Console criar um cliente OAuth "Aplicativo da Web" com origem
`https://<usuario>.github.io` e URI de redirecionamento `https://<projeto>.supabase.co/auth/v1/callback`;
colar o Client ID e o Client secret em Supabase → Authentication → Sign In / Providers → Google e ativar.

Para testar local: `VITE_SUPABASE_URL=... VITE_SUPABASE_ANON_KEY=... npm run dev:web`.
A chave publicável pode ficar no site: quem protege os saves são as regras do banco (cada conta só lê o próprio save
e só grava pela função `push_save`).

## Estrutura

| Pasta | O que é |
| --- | --- |
| `core/` | Núcleo do jogo em TypeScript puro: dados, fórmulas, XP, coleta, caçada, cálculo offline. |
| `server/` | API Node + SQLite: contas e save por conta, progresso calculado pelo relógio do servidor. |
| `web/` | App React (PWA) com duas peles: `art/` (modo jogo) e `docs/` (modo disfarce). |

O site é publicado automaticamente no GitHub Pages a cada push na `main`.

© Felipe. Todos os direitos reservados.
