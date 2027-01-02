'use client';

import Link from 'next/link';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { basePath, products, price, Shop, type Product, type Cart } from './catalog';

const storageKey = 'poc-cart';
type Basket = {
  cart: Cart;
  ready: boolean;
  add: (product: Product, quantity: number) => void;
};

const BasketContext = createContext<Basket | null>(null);

export function useCart() {
  const context = useContext(BasketContext);
  if (!context) throw new Error('Missing CartProvider');
  return context;
}

function lines(cart: Cart) {
  return cart.map(({ id, quantity }) => ({ id, quantity }));
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart>([]);
  const [ready, setReady] = useState(false);
  const [persistent, setPersistent] = useState(true);
  const [canOrder, setCanOrder] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [receipt, setReceipt] = useState<{ id: string; items: Cart; total: number } | null>(null);
  const panel = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    function restore() {
      try {
        const raw = localStorage.getItem(storageKey);
        setCart(Shop.restoreCart(products, raw && JSON.parse(raw)));
        setReceipt(null);
      } catch {
        setPersistent(false);
      }
      setReady(true);
    }

    function changed(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) restore();
    }

    restore();
    window.addEventListener('storage', changed);
    const controller = new AbortController();
    if (!basePath) {
      fetch('/data/products.json', { method: 'HEAD', signal: controller.signal })
        .then(res => setCanOrder(res.ok && res.headers.get('X-Demo-Orders') === 'enabled'))
        .catch(() => setCanOrder(false));
    }
    return () => {
      controller.abort();
      window.removeEventListener('storage', changed);
    };
  }, []);

  function save(next: Cart) {
    setReceipt(null);
    setCart(next);
    setNotice('');
    try {
      localStorage.setItem(storageKey, JSON.stringify(lines(next)));
      setPersistent(true);
    } catch {
      setPersistent(false);
    }
  }

  function add(product: Product, quantity: number) {
    const next = [...lines(cart), { id: product.id, quantity }];
    if (!ready || sending || !Shop.validOrder(products, next)) return;
    save(Shop.restoreCart(products, next));
    panel.current?.showModal();
  }

  function update(id: string, quantity: number) {
    const next = cart.map(item => item.id === id ? { ...item, quantity } : item);
    save(Shop.restoreCart(products, next));
  }

  async function checkout() {
    if (sending || !Shop.validOrder(products, cart)) return;
    setSending(true);
    const submitted = lines(cart);
    try {
      let id = 'DEMO-' + Date.now().toString(36).toUpperCase();
      if (canOrder) {
        const response = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cart: submitted }),
        });
        if (!response.ok) throw new Error('Order rejected');
        const { order } = await response.json();
        if (!order?.id) throw new Error('Missing test order number');
        id = order.id;
      }
      save([]);
      setReceipt({ id, items: cart, total });
    } catch {
      setNotice('無法送出測試訂單。已保留購物車，請稍後再試。');
    } finally {
      setSending(false);
    }
  }

  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <BasketContext.Provider value={{ cart, ready: ready && !sending, add }}>
      <header className="mast">
        <div className="wrap row">
          <Link href="/" className="brand"><b aria-hidden="true">香</b>我是一間金紙香店</Link>
          <button className="bag" aria-haspopup="dialog" onClick={() => panel.current?.showModal()}>
            購物車 <span aria-live="polite">{count}</span>
          </button>
        </div>
      </header>
      {children}
      <dialog ref={panel} className="basket" onClose={() => setReceipt(null)} aria-labelledby="basket-title">
        <div className="row">
          <h2 id="basket-title">{receipt ? '模擬結帳完成' : '購物車'}</h2>
          <button className="close" aria-label="關閉購物車" onClick={() => panel.current?.close()}>×</button>
        </div>
        {!persistent && <p>無法保存購物車，重新整理後可能會清空。</p>}
        <p role="status">{notice}</p>
        {receipt && <section className="receipt" role="status">
          <div className="seal" aria-hidden="true">✓</div>
          <strong>已完成這次選購體驗</strong>
          <p>這是模擬訂單，不會扣款、出貨或保留庫存。</p>
          <small>展示編號　{receipt.id}</small>
          {receipt.items.map(item => (
            <div className="row line" key={item.id}>
              <span>{item.name} × {item.quantity}</span>
              <strong>{price(item.quantity * item.price)}</strong>
            </div>
          ))}
          <p className="row"><span>模擬總額</span><strong>{price(receipt.total)}</strong></p>
        </section>}
        {!cart.length && !notice && !receipt && <p>購物車還是空的。</p>}
        {cart.map(item => (
          <div className="line" key={item.id}>
            <div className="row"><strong>{item.name}</strong><span>{price(item.price * item.quantity)}</span></div>
            <div className="row controls">
              <button disabled={sending || item.quantity === 1} aria-label={`減少${item.name}`} onClick={() => update(item.id, item.quantity - 1)}>−</button>
              <span>{item.quantity}</span>
              <button disabled={sending || item.quantity >= item.inStock} aria-label={`增加${item.name}`} onClick={() => update(item.id, item.quantity + 1)}>＋</button>
              {item.quantity === item.inStock && <small>已達上限</small>}
              <button disabled={sending} aria-label={`移除${item.name}`} onClick={() => update(item.id, 0)}>移除</button>
            </div>
          </div>
        ))}
        {cart.length > 0 && (
          <>
            <p className="row"><span>合計</span><strong>{price(total)}</strong></p>
            <p className="disclaimer">僅供體驗，不會扣款或出貨。完成後將清空購物車。</p>
            <button className="button full" disabled={sending} onClick={checkout}>
              {sending ? '處理中…' : '模擬結帳'}
            </button>
          </>
        )}
        <button className="back full" onClick={() => panel.current?.close()}>繼續挑選</button>
      </dialog>
    </BasketContext.Provider>
  );
}
