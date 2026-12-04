import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { renderPage } from './layout.mjs';
import { releases } from './releases.mjs';
import { redirects, security } from '../worker.mjs';

const base = '/cube-engine-mirror';
const releaseBase = 'https://github.com/CaffeinatedAndroid/cube-engine-mirror/releases/download/archived-releases/';
const source = resolve('public');
const output = resolve('docs');
const origin = 'https://mirror.invalid';
const entries = (await readdir(source, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile());
const paths = entries.map(entry => '/' + relative(source, join(entry.parentPath, entry.name)).split(sep).join('/'));
const published = new Set(paths);
const aliases = new Map(Object.entries(redirects));
for (const path of paths) {
  if (/^\/wiki\/[^/]+\.html$/.test(path)) aliases.set(path.slice(0, -5), path);
}

function escapeAttribute(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll("'", '&#39;').replaceAll('<', '&lt;');
}

function publicUrl(value, page) {
  if (!value || value.startsWith('#') || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) return value;
  const url = new URL(value.replaceAll('&amp;', '&'), origin + page);
  if (url.pathname.startsWith('/downloads/')) {
    const name = url.pathname.slice('/downloads/'.length);
    if (!releases.has(name)) throw new Error(`Unknown download: ${value} in ${page}`);
    return releaseBase + name;
  }
  const path = aliases.get(url.pathname) ?? url.pathname;
  const target = path.endsWith('/') ? path + 'index.html' : path;
  if (!published.has(target)) throw new Error(`Missing route or asset: ${value} in ${page}`);
  return escapeAttribute(base + path + url.search + url.hash);
}

const metaPolicy = security['Content-Security-Policy'].replace(/; frame-ancestors[^;]*/, '');

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await writeFile(join(output, '.nojekyll'), '');
for (const path of paths) {
  const target = join(output, path);
  await mkdir(dirname(target), { recursive: true });
  if (!path.endsWith('.html')) {
    await copyFile(join(source, path), target);
    continue;
  }
  const page = path.replace(/\/index\.html$/, '/');
  const html = renderPage(await readFile(join(source, path), 'utf8'), path)
    .replace(/<[A-Za-z][^<>]*>/g, tag => tag.replace(/(\s(?:href|src)=)(["'])(.*?)\2/g,
      (_, attr, quote, value) => attr + quote + publicUrl(value, page) + quote))
    .replace('<head>', `<head>\n  <meta http-equiv="Content-Security-Policy" content="${escapeAttribute(metaPolicy)}">\n  <meta name="referrer" content="no-referrer">`);
  await writeFile(target, html);
}

for (const [oldPath, canonical] of aliases) {
  if (published.has(oldPath) || published.has(oldPath + '/index.html')) continue;
  const target = join(output, oldPath.endsWith('.html') ? oldPath : oldPath + '/index.html');
  await mkdir(dirname(target), { recursive: true });
  const url = escapeAttribute(base + canonical);
  await writeFile(target, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Page moved</title><meta http-equiv="refresh" content="0; url=${url}"></head><body><p><a href="${url}">Open the mirrored page</a></p></body></html>\n`);
}
console.log(`Built ${paths.filter(path => path.endsWith('.html')).length} Pages documents under ${base}/.`);
