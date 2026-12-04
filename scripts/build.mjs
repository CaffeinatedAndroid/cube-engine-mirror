import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { extname, relative, resolve, sep } from 'node:path';
import { renderPage } from './layout.mjs';

const root = resolve('public');
const mime = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.gif', 'image/gif'], ['.ico', 'image/x-icon'],
]);
const assets = {};
for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = resolve(entry.parentPath, entry.name);
  const type = mime.get(extname(path));
  if (!type) throw new Error(`Unexpected public file: ${path}`);
  const url = '/' + relative(root, path).split(sep).join('/');
  const bytes = await readFile(path);
  const binary = type.startsWith('image/');
  const body = bytes.toString(binary ? 'base64' : 'utf8');
  assets[url] = { type, binary, body: extname(path) === '.html' ? renderPage(body, url) : body };
}
await mkdir('dist/server', { recursive: true });
const handler = await readFile('worker.mjs', 'utf8');
await writeFile('dist/server/index.js', 'const assets = ' + JSON.stringify(assets) + ';\n' + handler);
