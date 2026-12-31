const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const Shop = require('../public/shop');
const products = require('../public/data/products.json');

async function loadStore(localStorage, headers = {}) {
  const window = Object.assign(new EventTarget(), { localStorage });
  const source = fs.readFileSync(path.join(__dirname, '../public/cart-store.js'), 'utf8');
  vm.runInNewContext(source, {
    Shop, window, CustomEvent: Event,
    fetch: async () => Response.json(products, { headers })
  });
  await window.CartStore.ready;
  return window.CartStore;
}

test('the static storefront retains quantities across pages and never enables orders', async () => {
  const values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
  const home = await loadStore(storage);
  const { id, inStock } = products[0];
  assert.equal((await home.ready).canOrder, false);
  assert.equal(home.addItem(id, inStock), true);
  const detail = await loadStore(storage);
  assert.equal(detail.addItem(id, 1), false);
  assert.equal(detail.readCart()[0].quantity, inStock);
  detail.writeCart([]);
  assert.equal(home.readCart().length, 0);
});

test('storage failure keeps the current page usable and the demo server can opt into orders', async () => {
  const store = await loadStore({
    getItem: () => 'malformed',
    setItem: () => { throw new Error('storage full'); }
  }, { 'X-Demo-Orders': 'enabled' });
  assert.equal((await store.ready).canOrder, true);
  assert.equal(store.addItem(products[0].id, 1), true);
  assert.equal(store.readCart()[0].quantity, 1);
});
