import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import worker from '../dist/server/index.js';

const request = (path, options) => worker.fetch(new Request(new URL(path, 'https://localhost'), options));
const redirect = request('http://localhost/docs/game.html');
assert.equal(redirect.status, 308);
assert.equal(redirect.headers.get('location'), 'https://localhost/docs/game.html');

const menuPaths = ['/', '/cubeengine/cube/', '/files/', '/source/', '/docs/', '/wiki/', '/wiki/FAQ.html', '/videos/'];
const engineMenuPaths = ['/cubeengine/', '/cubeengine/cube/', '/', '/cubeengine/files/', '/cubeengine/source/', '/cubeengine/docs/', '/wiki/', '/wiki/FAQ.html'];
const classicMenuPaths = ['/cubeengine/cube/', '/cubeengine/', '/', '/cubeengine/cube/files/', '/cubeengine/cube/source/', '/cubeengine/cube/manual/', '/cubeengine/cube/screenshots/', '/wiki/'];
for (const path of [...menuPaths, ...engineMenuPaths, ...classicMenuPaths, '/cubeengine/cube/screenshots/', '/README.html', '/docs/editing.html', '/lee/', '/wiki/', '/wiki/FAQ.html', '/wiki/Videos.html', '/assets/subtitle.png', '/assets/site.css']) {
  const response = request(path);
  assert.equal(response.status, 200, path);
  assert.equal(response.headers.get('strict-transport-security'), 'max-age=31536000');
  assert.match(response.headers.get('content-security-policy'), /script-src 'none'.*frame-ancestors 'none'/);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
}
const homepage = await request('/').text();
assert.match(homepage, /alt="Un-official Mirror"/);
assert.doesNotMatch(homepage.replace('href="http://sauerbraten.org/"', ''), /<(?:script|form)\b|(?:href|src)="http:/i);
assert.match(homepage, /href="http:\/\/sauerbraten\.org\/"[^>]*>Visit the original Sauerbraten website \(HTTP\)/);
assert.match(homepage, /autoplay=1&amp;mute=1&amp;playsinline=1/);
assert.match(homepage, /allow="autoplay;/);
assert.match(homepage, /class="masthead-lockup"/);
const videoPage = await request('/videos/').text();
assert.equal([...videoPage.matchAll(/<iframe[^>]+src="([^"]+)"/g)].length, 13);
for (const [, iframeUrl] of videoPage.matchAll(/<iframe[^>]+src="([^"]+)"/g)) {
  assert.equal(new URL(iframeUrl).origin, 'https://www.youtube-nocookie.com');
}
assert.match(request('/').headers.get('content-security-policy'), /frame-src https:\/\/www\.youtube-nocookie\.com/);
assert.equal(request('/wiki/FAQ').headers.get('location'), '/wiki/FAQ.html');
assert.match(await request('/wiki/FAQ.html').text(), /Frequently|FAQ/);
assert.match(await request('/wiki/').text(), /Performance_Guide/);
assert.equal(request('/wiki/Multiplayer_Guide').headers.get('location'), '/wiki/Multiplayer_Guide.html');
assert.match(await request('/wiki/Multiplayer_Guide.html').text(), /src="\/assets\/wiki\/wiki-09-Ogros\.jpg"/);
assert.equal(request('/assets/wiki/wiki-09-Ogros.jpg').headers.get('content-type'), 'image/jpeg');
const publicDirectory = resolve('public');
const publicPages = (await readdir(publicDirectory, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name.endsWith('.html'))
  .map(entry => ('/' + relative(publicDirectory, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .replace(/\/index\.html$/, '/'));
for (const path of publicPages) {
  const response = request(path);
  assert.equal(response.status, 200, path);
  const page = await response.text();
  const isClassic = path.startsWith('/cubeengine/cube/');
  const isEngine = path.startsWith('/cubeengine/') || path.startsWith('/wiki/');
  if (isEngine) {
    assert.match(page, /<header class="masthead engine-masthead">[\s\S]*?class="engine-wordmark"[\s\S]*?src="\/assets\/subtitle\.png"/, path);
  } else assert.match(page, /<header class="masthead">[\s\S]*?src="\/assets\/cube2logo_wide\.png"[\s\S]*?src="\/assets\/subtitle\.png"[\s\S]*?<\/header>/, path);
  assert.match(page, /<main(?=[^>]*\bid="main")(?=[^>]*\bclass="site-panel\b)/, path);
  assert.match(page, /<footer class="site-footer">/, path);
  assert.equal([...page.matchAll(/aria-label="Main navigation"/g)].length, 1, path);
  const menu = page.match(/<nav[^>]*aria-label="Main navigation"[^>]*>.*?<\/nav>/s)?.[0];
  assert.ok(menu, `Main menu on ${path}`);
  const destinations = [...menu.matchAll(/href="([^"]+)"/g)].map(([, href]) => new URL(href, new URL(path, 'https://localhost')).pathname);
  assert.deepEqual(destinations, isClassic ? classicMenuPaths : isEngine ? engineMenuPaths : menuPaths, path);
  assert.doesNotMatch(menu, /forum/i);
  if (path.startsWith('/wiki/')) {
    const sidebar = page.match(/<nav class="wiki-nav" aria-label="Wiki topics">[\s\S]*?<\/nav>/)?.[0];
    assert.ok(sidebar, `Wiki sidebar on ${path}`);
    assert.ok(sidebar.includes(`href="${path}" aria-current="page"`), path);
    for (const [, destination] of sidebar.matchAll(/href="([^"]+)"/g)) {
      assert.equal(request(destination).status, 200, destination);
    }
  }
}
for (const [path, expected] of [
  ['/files/', ['sauerbraten_2020_12_21_windows.exe', 'sauerbraten_2020_12_29_linux.tar.bz2', 'sauerbraten_2020_12_21_macos.dmg']],
  ['/cubeengine/cube/files/', ['cube_2005_08_29_win32.exe', 'cube_2005_08_29_unix.tar.gz', 'cube_2005_08_29_mac.dmg']],
  ['/source/', ['sauerbraten-2020-release-source.zip']],
  ['/cubeengine/cube/source/', ['cube_2005_08_29_src_zlib.zip', 'cube_2005_08_29_src.zip']],
]) {
  const page = await request(path).text();
  const archives = [...page.matchAll(/href="\/downloads\/([^"]+)"/g)].map(([, name]) => name);
  assert.deepEqual(archives, expected, path);
  assert.doesNotMatch(page, /href="https?:/);
}
const engineFiles = await request('/cubeengine/files/').text();
assert.match(engineFiles, /href="\/cubeengine\/cube\/files\/"/);
assert.match(engineFiles, /href="\/files\/"/);
assert.doesNotMatch(engineFiles, /href="\/downloads\//);
assert.equal(request('/files.php').headers.get('location'), '/cubeengine/files/');
assert.equal(request('/cubeengine/files.php').headers.get('location'), '/cubeengine/files/');
assert.equal(request('/source').headers.get('location'), '/source/');
assert.match(await request('/source/').text(), /id="sauerbraten-source-sha256">[a-f0-9]{64}</);
assert.equal(request('/cube.php').headers.get('location'), '/cubeengine/cube/');
assert.equal(request('/cubeengine/index.php').headers.get('location'), '/cubeengine/');
assert.match(await request('/cubeengine/').text(), /href="http:\/\/cubeengine\.com\/"/);
assert.match(await request('/cubeengine/cube/').text(), /href="http:\/\/cubeengine\.com\/cube\.php"/);
const gallery = await request('/cubeengine/cube/screenshots/').text();
const thumbs = [...gallery.matchAll(/src="(\/assets\/cubeengine\/images\/thumbs2?\/[^"]+)"/g)];
assert.equal(thumbs.length, 36);
for (const [, src] of thumbs) assert.equal(request(src).status, 200);
assert.match(await request('/wiki/FAQ.html').text(), /<details[^>]*class="wiki-contents"/);
assert.deepEqual(Buffer.from(await request('/assets/subtitle.png').arrayBuffer()), await readFile('public/assets/subtitle.png'));
assert.equal((await request('/', { method: 'HEAD' }).text()), '');
assert.equal(request('/', { method: 'POST' }).status, 405);
assert.equal(request('/.openai/hosting.json').status, 404);
assert.equal(request('/worker.mjs').status, 404);
assert.equal(request('/missing').status, 404);
console.log(`Verified the shared layout on ${publicPages.length} pages, HTTPS headers, assets and routes.`);
