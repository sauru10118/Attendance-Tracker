const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 8765;
const ROOT = __dirname;
const DB_PATH = path.join(ROOT, 'database.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function sendJson(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) {
        req.destroy();
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, db: path.basename(DB_PATH) });
  }

  if (urlPath === '/api/db' && req.method === 'GET') {
    try {
      const content = fs.readFileSync(DB_PATH, 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(content);
    } catch {
      return sendJson(res, 500, { error: 'Could not read database.json' });
    }
  }

  if (urlPath === '/api/db' && req.method === 'PUT') {
    try {
      const raw = await readBody(req);
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.students) || !Array.isArray(parsed.teachers) || typeof parsed.sessions !== 'object' || !parsed.sessions) {
        return sendJson(res, 400, { error: 'Invalid database schema' });
      }
      if (!Array.isArray(parsed.notifications)) parsed.notifications = [];
      const tmp = DB_PATH + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(parsed, null, 2), 'utf8');
      fs.renameSync(tmp, DB_PATH);
      return sendJson(res, 200, { ok: true, students: parsed.students.length, teachers: parsed.teachers.length });
    } catch {
      return sendJson(res, 400, { error: 'Could not save database.json' });
    }
  }

  const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, relPath);
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Attendance Tracker server running at http://localhost:${PORT} (DB: ${DB_PATH})`);
});
