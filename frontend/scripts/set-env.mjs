import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const targetPath = join(__dirname, '../src/environments/environment.prod.ts');

const rawUrl = (process.env.API_URL || process.env.BACKEND_URL || '').trim();
// Remove barra final e eventual sufixo "/api" duplicado
const normalizedUrl = rawUrl.replace(/\/+$/, '').replace(/\/api$/, '');

const content = `export const environment = {
  production: true,
  apiBaseUrl: ${JSON.stringify(normalizedUrl)}
};
`;

writeFileSync(targetPath, content, 'utf8');
console.log(`[set-env] environment.prod.ts configurado com apiBaseUrl = "${normalizedUrl}"`);
