const http = require('http');
const fs = require('fs');
const path = require('path');

const port = process.env.PORT || 8000;
const root = process.cwd();

const mime = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.wasm': 'application/wasm'
};

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const type = mime[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.statusCode = 500;
      res.end('Server error');
      return;
    }
    res.setHeader('Content-Type', type);
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const safePath = path.normalize(decodeURIComponent(req.url.split('?')[0] || '/'));
  let filePath = path.join(root, safePath);
  if (safePath === '/' || safePath.endsWith('/')) {
    filePath = path.join(filePath, 'index.html');
  }
  fs.stat(filePath, (err, stats) => {
    if (!err && stats.isFile()) {
      sendFile(res, filePath);
      return;
    }
    // fallback to served_index.html if index.html not present
    const fallback = path.join(root, 'served_index.html');
    fs.stat(fallback, (fe, fsStats) => {
      if (!fe && fsStats.isFile()) {
        sendFile(res, fallback);
        return;
      }
      res.statusCode = 404;
      res.end('Not found');
    });
  });
});

server.listen(port, () => {
  console.log(`MCP static server serving ${root} on http://localhost:${port}`);
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
