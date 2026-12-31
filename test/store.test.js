const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const products = require('../public/data/products.json');
const { search, restoreCart, validOrder } = require('../public/shop');
const server = require('../server');
const { Readable, Writable } = require('node:stream');
const [gift, lamp] = products;

test('catalog names are readable and each photo resolves under the static root', () => {
  assert.equal(new Set(products.map(p => p.id)).size, products.length);
  for (const product of products) {
    assert.match(product.name, /\p{Script=Han}/u);
    assert.ok(fs.existsSync(path.join(__dirname, '../public', product.image)));
    assert.equal(new Set(product.gallery).size, product.gallery.length);
  }
});

test('search combines terms, product tags and a category without changing inventory order', () => {
  const result = search(products, {keyword: '  元寶　虎爺 ', categoryId: 'C'});
  assert.deepEqual(result.map(item => item.name), ['虎爺抱元寶']);
  assert.deepEqual(search(products, {keyword: '虎爺', categoryId: 'A'}), []);
  assert.equal(search(products, {keyword: '五行', sort: 'high'})[0].price, 800);
  assert.equal(search(products, {keyword: '五行', sort: 'low'})[0].price, 740);
  assert.equal(products[0].price, 680);
});

test('restoring a saved cart uses current prices, merges duplicates and caps stock', () => {
  const saved = [
    null, {id: 'gone', quantity: 2}, {id: lamp.id, quantity: 1.5},
    {id: gift.id, name: 'old name', price: 0, quantity: 5}, {id: gift.id, quantity: 6}
  ];
  assert.deepEqual(restoreCart(products, saved), [
    {id: gift.id, name: gift.name, price: 680, quantity: 8, inStock: 8}
  ]);
});

test('an order may use the remaining stock but cannot exceed it across lines', () => {
  assert.equal(validOrder(products, [{id: gift.id, quantity: 8}]), true);
  assert.equal(validOrder(products, [{id: gift.id, quantity: 7},{id: gift.id, quantity: 2}]), false);
  assert.equal(validOrder(products, [{id: gift.id, quantity: 2},{id: lamp.id, quantity: 1}]), true);
});

test('reject invalid order items, missing products and empty orders', () => {
  for (const quantity of [0, -1, 1.1, '1', 9, Infinity]) {
    assert.equal(validOrder(products, [{id: gift.id,quantity}]), false);
  }
  for (const cart of [null, [], [null], [{id: 'unknown', quantity: 3}]]) {
    assert.equal(validOrder(products, cart), false);
  }
});

function request(method, url, body) {
  const req = Readable.from(body ? [JSON.stringify(body)] : []);
  Object.assign(req, { method, url, headers: { host: 'localhost' } });
  return new Promise(resolve => {
    server.emit('request', req, {
      writeHead(status) { this.status = status; },
      end(data) { resolve({ status: this.status, data: JSON.parse(data) }); }
    });
  });
}

test('GET /api/products applies the same multi-term search as the catalog', async () => {
  const { status, data } = await request('GET', '/api/products?q=虎爺+元寶');
  assert.equal(status, 200);
  assert.deepEqual(data.items.map(p => p.name), ['虎爺抱元寶']);
});

test('POST /api/orders accepts a test order and rejects quantities over stock', async () => {
  const order = cart => request('POST', '/api/orders', { cart });
  const cart = [{ id: gift.id, quantity: 8 }];
  const { status, data } = await order(cart);
  assert.equal(status, 201);
  assert.deepEqual(data.order.cart, cart);
  assert.equal((await order([...cart, { id: gift.id, quantity: 1 }])).status, 400);
  assert.equal((await order([null])).status, 400);
  assert.equal((await order([])).status, 422);
});

test('the local catalog response opts into demo checkout', async () => {
  const req = { method: 'GET', url: '/data/products.json', headers: { host: 'localhost' } };
  const headers = new Map();
  let raw = '';
  const res = new Writable({
    write(chunk, encoding, callback) {
      raw += chunk;
      callback();
    }
  });
  res.setHeader = (name, value) => headers.set(name, value);
  res.writeHead = status => { res.status = status; };
  await new Promise((resolve, reject) => {
    res.on('finish', resolve).on('error', reject);
    server.emit('request', req, res);
  });
  assert.equal(res.status, 200);
  assert.equal(headers.get('X-Demo-Orders'), 'enabled');
  assert.deepEqual(JSON.parse(raw), products);
});
