import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dataDir = process.env.DATA_DIR ?? join(root, 'server', 'data');
mkdirSync(dataDir, { recursive: true });

const handler = createApp({
  dbPath: join(dataDir, 'codex.sqlite'),
  staticDir: process.env.STATIC_DIR ?? join(root, 'web', 'dist'),
});

const port = Number(process.env.PORT ?? 8787);
createServer(handler).listen(port, () => console.log(`Servidor em http://localhost:${port}`));
