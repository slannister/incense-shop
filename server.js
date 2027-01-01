const Shop = require('./public/shop');
const http = require('http');
const fs = require('fs');
const path = require('path');

const HOST = process.env.HOST || '127.0.0.1';
const PORT = process.env.PORT || 3000;
const STATIC_DIR = path.join(__dirname, 'web', 'out');
const PRODUCTS_PATH = path.join(__dirname, 'public', 'data', 'products.json');

let productsCache = [];
let orders = [];

function loadProducts() {
  try {
    const raw = fs.readFileSync(PRODUCTS_PATH, 'utf-8');
    productsCache = JSON.parse(raw);
  } catch (error) {
    console.error('無法載入商品資料:', error);
    productsCache = [];
  }
}

loadProducts();

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function parseRequestBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';

    req.on('data', chunk => {
      data += chunk;
      if (data.length > 1e6) {
        reject(new Error('Payload too large'));
        req.connection.destroy();
      }
    });

    req.on('end', () => {
      try {
        const parsed = data ? JSON.parse(data) : {};
        resolve(parsed);
      } catch (error) {
        reject(error);
      }
    });

    req.on('error', reject);
  });
}

function handleApi(req, res, url) {
  const { pathname, searchParams } = url;

  if (req.method === 'GET' && pathname === '/api/products') {
    const keyword = (searchParams.get('q') || '').trim().toLowerCase();
    const items = Shop.search(productsCache, { keyword });
    return sendJson(res, 200, { items });
  }

  if (req.method === 'GET' && pathname.startsWith('/api/products/')) {
    const id = pathname.split('/').pop();
    const product = productsCache.find(item => item.id === id);

    if (!product) {
      return sendJson(res, 404, { message: '查無此商品' });
    }

    return sendJson(res, 200, product);
  }

  if (req.method === 'POST' && pathname === '/api/orders') {
    parseRequestBody(req)
      .then(body => {
        const { cart, customer } = body;

        if (!Array.isArray(cart) || cart.length === 0) {
          return sendJson(res, 422, { message: '購物車為空' });
        }

        if (!Shop.validOrder(productsCache, cart)) {
          return sendJson(res, 400, { message: '購物車內容有誤' });
        }

        const order = {
          id: `order_${Date.now()}`,
          cart,
          customer: customer || {},
          createdAt: new Date().toISOString()
        };

        orders.push(order);
        return sendJson(res, 201, { message: '已建立測試訂單', order });
      })
      .catch(error => {
        console.error('訂單建立失敗:', error);
        sendJson(res, 400, { message: '無法解析訂單資料' });
      });
    return;
  }

  sendJson(res, 404, { message: 'API 路徑不存在' });
}

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function serveStatic(req, res, pathname) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
    if (decoded.includes('\0')) throw new Error('Invalid path');
  } catch {
    res.writeHead(400);
    return res.end();
  }
  const catalog = decoded === '/data/products.json';
  const target = path.resolve(STATIC_DIR, '.' + decoded);
  if (target !== STATIC_DIR && !target.startsWith(STATIC_DIR + path.sep)) {
    res.writeHead(404);
    return res.end();
  }
  const filePath = catalog ? PRODUCTS_PATH :
    (decoded.endsWith('/') ? path.join(target, 'index.html') : target);
  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) {
      res.writeHead(308, { Location: '/' + pathname.replace(/^\/+/, '') + '/' });
      return res.end();
    }
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('找不到頁面');
    }

    const ext = path.extname(filePath).toLowerCase();
    if (catalog) res.setHeader('X-Demo-Orders', 'enabled');
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).on('error', () => res.destroy()).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host}`);

  if (requestUrl.pathname.startsWith('/api/')) {
    handleApi(req, res, requestUrl);
    return;
  }

  serveStatic(req, res, requestUrl.pathname);
});

if (require.main === module) {
  if (!fs.existsSync(path.join(STATIC_DIR, 'index.html'))) {
    throw new Error('Build the storefront first with npm --prefix web run build');
  }
  server.listen(PORT, HOST, () => {
    console.log(`金紙香店展示站 http://${HOST}:${PORT}`);
  });
}

module.exports = server;
