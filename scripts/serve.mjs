import { createServer as createHttp } from 'node:http';
import { createServer as createHttps } from 'node:https';
import { open, readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import worker, { security } from '../dist/server/index.js';
import { releases } from './releases.mjs';

const host = '127.0.0.1';
const httpsPort = Number(process.env.MIRROR_PREVIEW_TLS_PORT || 8443);
const httpPort = Number(process.env.MIRROR_PREVIEW_HTTP_PORT || 8080);
const origin = `https://${host}:${httpsPort}`;
const downloadDirectory = resolve(process.env.MIRROR_DOWNLOAD_DIR || 'downloads');

function parseRoute(path) {
  if (typeof path !== 'string' || !path.startsWith('/') || /^\/[/\\]/.test(path)) return null;
  const route = new URL(path, origin);
  return route.origin === origin ? route : null;
}

function parseRange(value, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1] && !match[2])) return null;

  if (!match[1]) {
    const suffix = Number(match[2]);
    return Number.isSafeInteger(suffix) && suffix > 0
      ? [Math.max(0, size - suffix), size - 1] : null;
  }

  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return Number.isSafeInteger(start) && start <= end ? [start, end] : null;
}

async function sendDownload(request, response, name) {
  const release = releases.get(name);
  if (!release) return response.writeHead(404, security).end();
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return response.writeHead(405, { ...security, Allow: 'GET, HEAD' }).end();
  }

  const file = await open(join(downloadDirectory, name), 'r').catch(error => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!file) return response.writeHead(404, security).end('This installer is unavailable on the local mirror.');

  try {
    const { size, mode } = await file.stat();
    if ((mode & 0o170000) !== 0o100000 || size !== release.size) {
      return response.writeHead(503, security).end('This installer is unavailable on the local mirror.');
    }
    const etag = `"sha256-${release.sha256}"`;
    const useRange = request.headers.range && (!request.headers['if-range'] || request.headers['if-range'] === etag);
    const range = useRange ? parseRange(request.headers.range, size) : [0, size - 1];
    const headers = { ...security, 'Accept-Ranges': 'bytes', ETag: etag };
    if (!range) {
      return response.writeHead(416, { ...headers, 'Content-Range': `bytes */${size}` }).end();
    }

    const [start, end] = range;
    const bodyHeaders = {
      ...headers,
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${name}"`,
      'Content-Length': end - start + 1,
    };
    if (useRange) bodyHeaders['Content-Range'] = `bytes ${start}-${end}/${size}`;
    response.writeHead(useRange ? 206 : 200, bodyHeaders);
    if (request.method === 'HEAD') return response.end();
    await pipeline(file.createReadStream({ start, end, autoClose: false }), response);
  } finally {
    await file.close();
  }
}

const secure = createHttps({
  cert: await readFile('.local-tls/cert.pem'),
  key: await readFile('.local-tls/key.pem'),
  minVersion: 'TLSv1.2',
}, async (incoming, outgoing) => {
  const route = parseRoute(incoming.url);
  if (!route) return outgoing.writeHead(400).end();
  incoming.resume();
  try {
    if (route.pathname.startsWith('/downloads/')) {
      return await sendDownload(incoming, outgoing, route.pathname.slice('/downloads/'.length));
    }
    const response = await worker.fetch(new Request(route, { method: incoming.method }));
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(response.body ? Buffer.from(await response.arrayBuffer()) : undefined);
  } catch (error) {
    if (!outgoing.headersSent) outgoing.writeHead(500, security).end();
    else if (!outgoing.destroyed) outgoing.destroy(error);
  }
});

const redirect = createHttp((incoming, outgoing) => {
  const route = parseRoute(incoming.url);
  if (!route) return outgoing.writeHead(400).end();
  outgoing.writeHead(308, { Location: route.href }).end();
});

secure.listen(httpsPort, host, () => console.log(origin + '/'));
redirect.listen(httpPort, host);
