// Gera uma página única (dist-demo/demo.html) com JS e CSS embutidos, sem servidor: modo sem conta.
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

execSync('npx vite build --outDir dist-demo --emptyOutDir', { stdio: 'inherit', env: { ...process.env, VITE_DEMO: '1' } });
const dir = 'dist-demo';
let html = readFileSync(join(dir, 'index.html'), 'utf8');
const assets = readdirSync(join(dir, 'assets'));
for (const f of assets) {
  const code = readFileSync(join(dir, 'assets', f), 'utf8');
  if (f.endsWith('.css')) html = html.replace(new RegExp(`<link rel="stylesheet"[^>]*${f}">`), () => `<style>${code}</style>`);
  if (f.endsWith('.js')) {
    html = html.replace(new RegExp(`<script type="module" crossorigin src="[^"]*${f}"></script>`), '');
    html = html.replace('</body>', () => `<script type="module">${code.replace(/<\/script/g, '<\\/script')}</script>\n</body>`);
  }
}
html = html
  .replace(/<link rel="manifest"[^>]*>\n?/, '')
  .replace(/<link rel="icon"[^>]*>/, '<link rel="icon" href="data:,">')
  .replace('<title>Codex Docs</title>', '<title>Codex Docs</title>\n    <meta name="claude:search" content="Protótipo jogável de um jogo idle de fantasia com coleta e caçada, que alterna para uma página de documentação técnica só de texto. Também chamado de RPG idle com modo disfarce.">');
writeFileSync(join(dir, 'demo.html'), html);
console.log('demo.html', html.length, 'bytes');
