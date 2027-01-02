const { test } = require('node:test');
const assert = require('node:assert/strict');
const { existsSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { Writable } = require('node:stream');
const products = require('../public/data/products.json');
const server = require('../server');
const dir = path.join(__dirname, '../web/out');
const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
const skip = !existsSync(path.join(dir, 'index.html')) && 'Run the Next.js build in web/ first';

test('the exported storefront has a page per product and all internal links resolve', { skip }, () => {
  for (const route of ['/', ...products.map(item => '/item/' + item.id + '/')]) {
    const html = readFileSync(path.join(dir, route, 'index.html'), 'utf8');
    assert.match(html, /_next\/static/);
    for (const [, ref] of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)) {
      assert.ok(ref.startsWith(base + '/'), 'Unexpected path ' + ref);
      const url = decodeURIComponent(ref.slice(base.length).split(/[?#]/)[0]);
      const resource = path.join(dir, url, url.endsWith('/') ? 'index.html' : '');
      assert.ok(existsSync(resource), 'Missing asset ' + ref);
    }
  }
});

async function request(url, method = 'GET') {
  let body = '';
  const res = new Writable({
    write(chunk, encoding, callback) { body += chunk.toString(); callback(); }
  });
  const headers = {};
  res.setHeader = (name, value) => { headers[name] = value; };
  res.writeHead = (status, values) => { res.status = status; Object.assign(headers, values); };
  await new Promise((resolve, reject) => {
    res.on('finish', resolve).on('error', reject);
    server.emit('request', { method, url, headers: {host: 'localhost'} }, res);
  });
  return { status: res.status, headers, body };
}

test('the local server serves Next pages and redirects directory links', { skip }, async () => {
  assert.match((await request('/')).body, /_next\/static/);
  const detail = '/item/' + products[0].id;
  assert.equal((await request(detail)).headers.Location, detail + '/');
  assert.ok((await request(detail + '/')).body.includes(products[0].name));
  assert.equal((await request('/item/unknown/')).status, 404);
  assert.equal((await request('/..%2F..%2Fserver.js')).status, 404);
});

test('only the local catalog opts into the demo order API on HEAD', async () => {
  const response = await request('/data/products.json', 'HEAD');
  assert.equal(response.headers['X-Demo-Orders'], 'enabled');
  assert.equal(response.body, '');
});

test('old product bookmarks lead to relative item URLs under both base paths', { skip }, () => {
  const vm = require('node:vm');
  const html = readFileSync(path.join(dir, 'product.html'), 'utf8');
  const source = html.match(/<script>([\s\S]+)<\/script>/)[1];
  for (const id of [products[0].id, '', '../missing']) {
    let redirect;
    const location = {search: '?id=' + id, replace: path => { redirect = path; }};
    vm.runInNewContext(source, { location, URLSearchParams });
    assert.equal(redirect, id === products[0].id ? './item/' + id + '/' : './#catalog');
  }
});

test('the Next build includes catalog, cart and mobile styles', { skip }, () => {
  const html = readFileSync(path.join(dir, 'index.html'), 'utf8');
  const css = Array.from(html.matchAll(/href="(\/[^"]+\.css)"/g), match =>
    readFileSync(path.join(dir, match[1].slice(base.length)), 'utf8')
  ).join('');
  assert.match(css, /\.cardPhoto/);
  assert.match(css, /\.basket/);
  assert.match(css, /\.receipt/);
  assert.match(css, /@media[^{}]*max-width/);
});
