(() => {
  const PAGE_SIZE = 12;

  const state = {
    products: [],
    filtered: [],
    cart: [],
    filters: { keyword: '', categoryId: 'all', sort: '' },
    categories: [],
    pagination: { currentPage: 1, pageSize: PAGE_SIZE, totalPages: 0 }
  };

  const els = {
    productList: document.querySelector('[data-product-list]'),
    loadingState: document.querySelector('[data-loading-state]'),
    sort: document.querySelector('[data-sort]'),
    resultCount: document.querySelector('[data-results]'),
    resetFilters: document.querySelector('[data-reset]'),
    search: document.querySelector('[data-product-search]'),
    categoryFilter: document.querySelector('[data-category-filter]'),
    pagination: document.querySelector('[data-pagination]'),
    cartButton: document.querySelector('.cart-button'),
    cartCount: document.querySelector('[data-cart-count]'),
    cartPanel: document.querySelector('[data-cart-panel]'),
    cartBody: document.querySelector('[data-cart-body]'),
    cartFooter: document.querySelector('[data-cart-footer]'),
    cartTotal: document.querySelector('[data-cart-total]'),
    openCart: document.querySelector('[data-open-cart]'),
    closeCart: document.querySelector('[data-close-cart]'),
    checkout: document.querySelector('[data-checkout]'),
    productTemplate: document.querySelector('#product-card-template')
  };

  const shouldLoadProducts = Boolean(els.productList && els.productTemplate);

  const currencyFormatter = new Intl.NumberFormat('zh-TW', {
    style: 'currency',
    currency: 'TWD',
    maximumFractionDigits: 0
  });

  function formatPrice(value) {
    return currencyFormatter.format(value);
  }

  function syncCartFromStore() {
    state.cart = CartStore.readCart();
    renderCart();
    updateCartCount();
  }

  function buildCategories(products) {
    const map = new Map();

    products.forEach(product => {
      const id = product.categoryId || 'uncategorized';
      const label = product.category || id;

      if (!map.has(id)) {
        map.set(id, {
          id,
          label,
          display: label,
          count: 0
        });
      }

      map.get(id).count += 1;
    });

    return Array.from(map.values());
  }

  function renderCategoryFilter() {
    if (!els.categoryFilter) return;

    const categories = [
      { id: 'all', label: '全部', display: '全部', count: state.products.length },
      ...state.categories
    ];

    els.categoryFilter.textContent = '';

    categories.forEach(category => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'filter-category__button';
      button.dataset.categoryId = category.id;
      button.textContent = `${category.display} (${category.count})`;

      if (state.filters.categoryId === category.id) {
        button.classList.add('is-active');
      }

      els.categoryFilter.appendChild(button);
    });
  }

  function setActiveCategoryButton() {
    if (!els.categoryFilter) return;
    els.categoryFilter
      .querySelectorAll('.filter-category__button')
      .forEach(button => {
        const categoryId = button.dataset.categoryId;
        button.classList.toggle('is-active', categoryId === state.filters.categoryId);
        button.setAttribute('aria-pressed', String(categoryId === state.filters.categoryId));
      });
  }

  function updatePaginationMeta(resetPage) {
    const total = state.filtered.length
      ? Math.ceil(state.filtered.length / state.pagination.pageSize)
      : 0;

    state.pagination.totalPages = total;

    if (total === 0) {
      state.pagination.currentPage = 1;
      return;
    }

    if (resetPage) {
      state.pagination.currentPage = 1;
    } else {
      if (state.pagination.currentPage > total) {
        state.pagination.currentPage = total;
      }
      if (state.pagination.currentPage < 1) {
        state.pagination.currentPage = 1;
      }
    }
  }

  function renderPagination() {
    if (!els.pagination) return;

    const { totalPages, currentPage } = state.pagination;

    if (totalPages <= 1) {
      els.pagination.hidden = true;
      els.pagination.textContent = '';
      return;
    }

    els.pagination.hidden = false;
    els.pagination.textContent = '';

    const createButton = (label, page, options = {}) => {
      const { disabled = false, ariaLabel, isActive = false } = options;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pagination__button';
      button.textContent = label;
      if (ariaLabel) {
        button.setAttribute('aria-label', ariaLabel);
      }
      if (page !== undefined && page !== null) {
        button.dataset.page = String(page);
      }
      if (disabled) {
        button.disabled = true;
      }
      if (isActive) {
        button.setAttribute('aria-current', 'page');
        button.classList.add('is-active');
      }
      return button;
    };

    const prevButton = createButton('<', currentPage - 1, {
      disabled: currentPage === 1,
      ariaLabel: '上一頁'
    });
    els.pagination.appendChild(prevButton);

    for (let page = 1; page <= totalPages; page += 1) {
      const pageButton = createButton(String(page), page, {
        isActive: page === currentPage,
        ariaLabel: `前往第 ${page} 頁`
      });
      els.pagination.appendChild(pageButton);
    }

    const nextButton = createButton('>', currentPage + 1, {
      disabled: currentPage === totalPages,
      ariaLabel: '下一頁'
    });
    els.pagination.appendChild(nextButton);
  }

  function applyFilters(options = {}) {
    const { resetPage = false } = options;
    state.filtered = Shop.search(state.products, state.filters);
    els.resultCount.textContent = `共 ${state.filtered.length} 件商品`;
    els.resetFilters.hidden = !(state.filters.keyword || state.filters.categoryId !== 'all' || state.filters.sort);
    updatePaginationMeta(resetPage);
  }

  function setLoading(isLoading) {
    if (!els.loadingState) return;
    els.loadingState.toggleAttribute('hidden', !isLoading);
  }

  async function fetchProducts() {
    setLoading(true);
    try {
      const { products, canOrder } = await CartStore.ready;
      state.products = products;
      syncCartFromStore();
      if (!canOrder) {
        els.checkout.textContent = '展示模式，暫不接單';
        els.checkout.disabled = true;
      }
      if (!shouldLoadProducts) return;
      state.filters.keyword = els.search.value;
      state.filters.sort = els.sort.value;
      state.categories = buildCategories(state.products);
      renderCategoryFilter();
      applyFilters({ resetPage: true });
      renderProducts();
      setActiveCategoryButton();
    } catch (error) {
      console.error(error);
      renderError('載入商品失敗，請稍後再試。');
    } finally {
      setLoading(false);
    }
  }

  function renderError(message) {
    if (!els.productList) return;
    els.productList.innerHTML = `<div class="error-state">${message}</div>`;
    if (els.pagination) {
      els.pagination.hidden = true;
      els.pagination.textContent = '';
    }
  }

  function renderProducts() {
    if (!els.productList) return;

    els.productList.textContent = '';

    if (!state.filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '目前沒有符合條件的商品。';
      els.productList.appendChild(empty);
      renderPagination();
      return;
    }

    const { currentPage, pageSize } = state.pagination;
    const startIndex = (currentPage - 1) * pageSize;
    const pageItems = state.filtered.slice(startIndex, startIndex + pageSize);

    pageItems.forEach(product => {
      const card = renderProductCard(product);
      els.productList.appendChild(card);
    });

    renderPagination();
  }

  function renderProductCard(product) {
    const template = els.productTemplate.content.cloneNode(true);
    const image = template.querySelector('.product-card__image');
    const titleLink = template.querySelector('.product-card__title a');
    const description = template.querySelector('.product-card__description');
    const highlights = template.querySelector('.product-card__highlights');
    const price = template.querySelector('.product-card__price');
    const addToCartBtn = template.querySelector('[data-add-to-cart]');
    const categoryBadge = template.querySelector('[data-product-category]');

    if (image) {
      image.src = product.image;
      image.alt = `${product.name} 商品圖片`;
    }

    if (titleLink) {
      titleLink.textContent = product.name;
    } else {
      const titleFallback = template.querySelector('.product-card__title');
      if (titleFallback) {
        titleFallback.textContent = product.name;
      }
    }

    if (description) {
      description.textContent = product.description;
    }

    if (price) {
      price.textContent = formatPrice(product.price);
    }

    if (categoryBadge) {
      categoryBadge.textContent = product.category || '未分類';
    }

    const detailHref = `product.html?id=${encodeURIComponent(product.id)}`;

    const detailLinks = Array.from(template.querySelectorAll('[data-view-detail]'));
    detailLinks.forEach(link => {
      link.href = detailHref;
    });

    if (addToCartBtn) {
      addToCartBtn.disabled = product.inStock < 1;
      if (addToCartBtn.disabled) addToCartBtn.textContent = '已售完';
      addToCartBtn.addEventListener('click', () => {
        CartStore.addItem(product.id, 1);
        toggleCart(true);
      });
    }

    highlights.textContent = '';
    if (Array.isArray(product.highlights)) {
      product.highlights.forEach(item => {
        const li = document.createElement('li');
        li.textContent = item;
        highlights.appendChild(li);
      });
    }

    return template;
  }

  function updateCartCount() {
    if (!els.cartCount) return;
    const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    els.cartCount.textContent = totalItems;
  }

  function renderCart() {
    if (!els.cartBody || !els.cartFooter) return;

    els.cartBody.textContent = '';

    if (!state.cart.length) {
      const empty = document.createElement('p');
      empty.className = 'cart-empty';
      empty.textContent = '購物車目前沒有商品。';
      els.cartBody.appendChild(empty);
      els.cartFooter.hidden = true;
      if (els.cartTotal) {
        els.cartTotal.textContent = formatPrice(0);
      }
      return;
    }

    state.cart.forEach(item => {
      const wrapper = document.createElement('div');
      wrapper.className = 'cart-item';

      wrapper.innerHTML = `
        <div class="cart-item__header">
          <h4 class="cart-item__title"></h4>
          <span class="cart-item__price">${formatPrice(item.price * item.quantity)}</span>
        </div>
        <div class="cart-item__controls">
          <button type="button" data-action="decrease" aria-label="減少數量">−</button>
          <span>${item.quantity}</span>
          <button type="button" data-action="increase" aria-label="增加數量">＋</button>
          <button type="button" data-action="remove">移除</button>
        </div>
      `;

      wrapper.querySelector('.cart-item__title').textContent = item.name;
      if (item.quantity >= item.inStock) {
        wrapper.querySelector('[data-action="increase"]').disabled = true;
        wrapper.querySelector('.cart-item__controls span').textContent = `${item.quantity}（上限）`;
      }
      wrapper.addEventListener('click', event => {
        const action = event.target.dataset.action;
        if (!action) return;
        event.stopPropagation();
        if (action === 'increase') {
          CartStore.addItem(item.id, 1);
        } else {
          item.quantity = action === 'remove' ? 0 : item.quantity - 1;
          CartStore.writeCart(state.cart);
        }
      });

      els.cartBody.appendChild(wrapper);
    });

    els.cartFooter.hidden = false;
    if (els.cartTotal) {
      els.cartTotal.textContent = formatPrice(
        state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
      );
    }
  }

  function toggleCart(shouldOpen) {
    if (!els.cartPanel || !els.cartButton) return;
    const isOpen = shouldOpen !== undefined ? shouldOpen : els.cartPanel.hidden;
    els.cartPanel.hidden = !isOpen;
    els.cartButton.setAttribute('aria-expanded', String(isOpen));
  }

  async function handleCheckout() {
    if (!state.cart.length || els.checkout.disabled) return;
    els.checkout.disabled = true;

    const payload = {
      cart: state.cart.map(item => ({ id: item.id, quantity: item.quantity })),
      customer: {
        name: 'POC 測試用戶',
        email: 'customer@example.com'
      }
    };

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error('下單失敗');
      }

      const data = await response.json();
      alert(`訂單建立成功：${data.order.id}`);
      CartStore.writeCart([]);
      toggleCart(false);
    } catch (error) {
      console.error(error);
      alert('下單失敗，請稍後再試。');
    } finally {
      els.checkout.disabled = false;
    }
  }

  function bindEvents() {
    els.cartButton?.addEventListener('click', () => toggleCart());
    els.openCart?.addEventListener('click', () => toggleCart(true));
    els.closeCart?.addEventListener('click', () => toggleCart(false));
    els.checkout?.addEventListener('click', handleCheckout);

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        toggleCart(false);
      }
    });

    function refresh() {
      state.filters.keyword = els.search.value.trim();
      state.filters.sort = els.sort.value;
      applyFilters({ resetPage: true });
      renderProducts();
      setActiveCategoryButton();
    }

    els.search?.addEventListener('input', refresh);
    els.sort?.addEventListener('change', refresh);
    els.resetFilters?.addEventListener('click', () => {
      els.search.value = '';
      els.sort.value = '';
      state.filters.categoryId = 'all';
      refresh();
      els.search.focus();
    });

    els.categoryFilter?.addEventListener('click', event => {
      const button = event.target.closest('[data-category-id]');
      if (!button) return;
      const categoryId = button.dataset.categoryId;
      if (!categoryId || state.filters.categoryId === categoryId) return;
      state.filters.categoryId = categoryId;
      refresh();
    });

    els.pagination?.addEventListener('click', event => {
      const button = event.target.closest('[data-page]');
      if (!button || button.disabled) return;
      const page = Number.parseInt(button.dataset.page, 10);
      if (Number.isNaN(page)) return;
      const { totalPages } = state.pagination;
      const nextPage = Math.min(Math.max(page, 1), totalPages || 1);
      if (nextPage === state.pagination.currentPage) return;
      state.pagination.currentPage = nextPage;
      renderProducts();
      const productSection = document.getElementById('products');
      productSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    window.addEventListener('cart:updated', syncCartFromStore);
    window.addEventListener('pageshow', syncCartFromStore);
    window.addEventListener('storage', syncCartFromStore);
  }

  function init() {
    bindEvents();
    fetchProducts();
  }

  init();
})();
