const Shop = (() => {
  function search(products, { keyword = '', categoryId = 'all', sort = '' } = {}) {
    const terms = keyword.normalize('NFKC').trim().toLowerCase().split(/\s+/);
    const matches = products.filter(product => {
      if (categoryId !== 'all' && product.categoryId !== categoryId) return false;
      const text = [product.name, product.description, product.category, ...(product.highlights || [])]
        .join(' ').normalize('NFKC').toLowerCase();
      return terms.every(term => text.includes(term));
    });
    if (sort === 'low') matches.sort((a, b) => a.price - b.price);
    if (sort === 'high') matches.sort((a, b) => b.price - a.price);
    return matches;
  }

  function restoreCart(products, saved) {
    const lines = new Map();
    if (!Array.isArray(saved)) return [];
    for (const item of saved) {
      if (!Number.isSafeInteger(item?.quantity) || item.quantity < 1) continue;
      const product = products.find(p => p.id === item.id);
      if (!product || product.inStock <= 0) continue;
      const { id, name, price, inStock } = product;
      const quantity = Math.min(inStock, (lines.get(id)?.quantity || 0) + item.quantity);
      lines.set(id, { id, name, price, inStock, quantity });
    }
    return Array.from(lines.values());
  }

  function validOrder(products, cart) {
    if (!Array.isArray(cart) || !cart.length) return false;
    const remaining = new Map(products.map(p => [p.id, p.inStock]));
    for (const item of cart) {
      if (!Number.isSafeInteger(item?.quantity) || item.quantity < 1) return false;
      const available = remaining.get(item.id) || 0;
      if (item.quantity > available) return false;
      remaining.set(item.id, available - item.quantity);
    }
    return true;
  }

  return { search, restoreCart, validOrder };
})();

if (typeof module !== 'undefined') module.exports = Shop;
