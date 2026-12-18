/**
 * 静态预览服务器（供 Next.js 静态导出 out/ 使用）
 * 运行：node static-server.js [port]
 * 特点：只读取 out/ 下的静态文件，不依赖 .next，运行期不会被缓存损坏影响。
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { loadEnvFiles } = require('./server/env');

loadEnvFiles([path.join(__dirname, '.env.local')]);

const { handleAuthApi } = require('./server/auth-api');

const ROOT = path.join(__dirname, 'out');
const PORT = Number(process.argv[2] || process.env.PORT || 3000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.map': 'application/json; charset=utf-8',
};

function safeJoin(root, urlPath) {
  const decoded = decodeURIComponent(urlPath.split('?')[0].split('#')[0]);
  const clean = path.normalize(decoded).replace(/^([\/\\])+/, '');
  const full = path.join(root, clean);
  return full.startsWith(root) ? full : null;
}

function isFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function resolveFile(urlPath) {
  const target = safeJoin(ROOT, urlPath);
  if (!target) return null;

  if (isFile(target)) return target;

  // /products -> /products.html
  if (isFile(target + '.html')) return target + '.html';

  // /foo -> /foo/index.html
  const idx = path.join(target, 'index.html');
  if (isFile(idx)) return idx;

  return null;
}

const server = http.createServer(async (req, res) => {
  let pathname = '/';
  try {
    pathname = new URL(req.url || '/', 'http://localhost').pathname;
  } catch {
    pathname = (req.url || '/').split('?')[0];
  }

  try {
    if (await handleAuthApi(req, res, pathname)) return;
  } catch (err) {
    console.error('[api] 未处理异常:', err);
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, message: '服务器内部错误' }));
    }
    return;
  }

  // Next.js 静态导出的 RSC 数据文件（*.txt）只应被前端路由以 fetch 方式请求。
  // 如果用户在地址栏/新标签页直接打开了 *.txt，重定向回对应页面，避免显示原始 RSC 文本。
  if (req.method === 'GET' && pathname.endsWith('.txt')) {
    const requestUrl = new URL(req.url || '/', 'http://localhost');
    const mode = String(req.headers['sec-fetch-mode'] || '');
    const dest = String(req.headers['sec-fetch-dest'] || '');
    const isRscRequest =
      Boolean(req.headers.rsc) ||
      requestUrl.searchParams.has('_rsc') ||
      mode === 'cors' ||
      dest === 'empty';

    if (!isRscRequest) {
      const pagePath = pathname.slice(0, -4) || '/';
      const targetPath = pagePath === '/index' ? '/' : pagePath;
      res.writeHead(302, { Location: `${targetPath}${requestUrl.search || ''}`, 'Cache-Control': 'no-store' });
      res.end();
      return;
    }
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end('Method Not Allowed');
    return;
  }

  let file = resolveFile(req.url || '/');

  if (!file) {
    const notFound = path.join(ROOT, '404.html');
    if (isFile(notFound)) {
      const body = fs.readFileSync(notFound);
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(req.method === 'HEAD' ? undefined : body);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
    }
    return;
  }

  const ext = path.extname(file).toLowerCase();
  const isHtml = ext === '.html';
  const isRscData = ext === '.txt';
  const isHashedAsset = file.includes(`${path.sep}_next${path.sep}static${path.sep}`);
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control':
      isHtml || isRscData
        ? 'no-store'
        : isHashedAsset
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=3600',
  };

  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('500 Internal Server Error');
      return;
    }
    headers['Content-Length'] = data.length;
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

server.listen(PORT, () => {
  console.log(`Static preview: http://localhost:${PORT}  (root: ${ROOT})`);
});
