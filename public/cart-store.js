(() => {
  const STORAGE_KEY = 'poc-cart';
  let products = [];
  let memory = [];
  let storage;
  try {
    storage = window.localStorage;
  } catch {
    // Private browsing can block access to storage.
  }

  const ready = fetch('data/products.json').then(async response => {
    if (!response.ok) throw new Error('無法取得商品資料');
    const data = await response.json();
    products = Array.isArray(data) ? data : data.items;
    if (!Array.isArray(products)) throw new Error('商品格式有誤');
    return { products, canOrder: response.headers.get('X-Demo-Orders') === 'enabled' };
  });

  function readCart() {
    if (storage) {
      try {
        memory = Shop.restoreCart(products, JSON.parse(storage.getItem(STORAGE_KEY)));
      } catch {
        memory = [];
      }
    }
    return memory;
  }

  function writeCart(items) {
    memory = Shop.restoreCart(products, items);
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify(memory.map(({ id, quantity }) => ({ id, quantity }))));
    } catch {
      storage = null;
    }
    window.dispatchEvent(new CustomEvent('cart:updated'));
  }

  function addItem(id, quantity) {
    const next = [...readCart(), { id, quantity }];
    if (!Shop.validOrder(products, next)) return false;
    writeCart(next);
    return true;
  }

  window.CartStore = { ready, readCart, writeCart, addItem };
})();
