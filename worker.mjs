export const security = {
  'Strict-Transport-Security': 'max-age=31536000',
  'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'autoplay=(self "https://www.youtube-nocookie.com"), camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cache-Control': 'private, no-store',
};

export const redirects = {
  '/cubeengine': '/cubeengine/',
  '/index.php': '/cubeengine/',
  '/cubeengine/index.php': '/cubeengine/',
  '/cube.php': '/cubeengine/cube/',
  '/cubeengine/cube.php': '/cubeengine/cube/',
  '/cubeengine/cube': '/cubeengine/cube/',
  '/files.php': '/cubeengine/files/',
  '/cubeengine/files.php': '/cubeengine/files/',
  '/cubeengine/files': '/cubeengine/files/',
  '/cubeengine/source': '/cubeengine/source/',
  '/cubeengine/docs': '/cubeengine/docs/',
  '/cubeengine/cube/files': '/cubeengine/cube/files/',
  '/cubeengine/cube/source': '/cubeengine/cube/source/',
  '/readme.html': '/cubeengine/cube/manual/',
  '/cubeengine/readme.html': '/cubeengine/cube/manual/',
  '/shots.php': '/cubeengine/cube/screenshots/',
  '/screenshots.html': '/cubeengine/cube/screenshots/',
  '/cubeengine/shots.php': '/cubeengine/cube/screenshots/',
  '/files': '/files/',
  '/source': '/source/',
  '/docs': '/docs/',
  '/videos': '/videos/',
  '/wiki': '/wiki/',
  '/wiki/Main_Page': '/wiki/',
};

export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.protocol === 'http:') {
      url.protocol = 'https:';
      return new Response(null, { status: 308, headers: { Location: url.href } });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', {
        status: 405,
        headers: { ...security, Allow: 'GET, HEAD', 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    if (Object.hasOwn(redirects, url.pathname)) {
      return new Response(null, { status: 308, headers: { ...security, Location: redirects[url.pathname] } });
    }
    const article = url.pathname + '.html';
    if (url.pathname.startsWith('/wiki/') && Object.hasOwn(assets, article)) {
      return new Response(null, { status: 308, headers: { ...security, Location: article } });
    }
    const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    const asset = Object.hasOwn(assets, path) ? assets[path] : undefined;
    if (!asset) {
      return new Response(request.method === 'HEAD' ? null : 'Page not found', {
        status: 404, headers: { ...security, 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }
    const body = request.method === 'HEAD' ? null
      : asset.binary ? Uint8Array.from(atob(asset.body), char => char.charCodeAt(0)) : asset.body;
    return new Response(body, { headers: { ...security, 'Content-Type': asset.type } });
  },
};
