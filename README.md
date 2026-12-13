# Medieval Idle CLT

Jogo idle de fantasia medieval para web e celular, com coleta, caçada, criação e um "modo disfarce"
que troca a tela por uma página com cara de documentação técnica (e continua jogável).

**Jogar no navegador:** https://felipemaf.github.io/medieval-idle-clt/

> A versão publicada roda no modo sem conta: o progresso fica salvo só no aparelho.
> O servidor com conta sincronizada ainda não está publicado.

## Como rodar

Requer Node 22 ou mais novo.

```bash
npm install --legacy-peer-deps
cd web
npm run dev              # app em http://localhost:5173
```

Para testar com conta, rode também o servidor em outro terminal, na raiz: `npm run dev:server` (API em :8787).
Testes: `npm test` na raiz.

## Estrutura

| Pasta | O que é |
| --- | --- |
| `core/` | Núcleo do jogo em TypeScript puro: dados, fórmulas, XP, coleta, caçada, cálculo offline. |
| `server/` | API Node + SQLite: contas e save por conta, progresso calculado pelo relógio do servidor. |
| `web/` | App React (PWA) com duas peles: `art/` (modo jogo) e `docs/` (modo disfarce). |

O site é publicado automaticamente no GitHub Pages a cada push na `main`.

© Felipe. Todos os direitos reservados.
