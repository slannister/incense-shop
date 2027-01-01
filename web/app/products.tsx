'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { detail, photo, price, products, Shop, type Product } from './catalog';
import { useCart } from './cart';

const categories = new Map(products.map(p => [p.categoryId, p.category]));
const pageSize = 12;

export function ProductList() {
  const [keyword, setKeyword] = useState('');
  const [categoryId, setCategory] = useState('all');
  const [sort, setSort] = useState('');
  const [page, setPage] = useState(1);
  const results = Shop.search(products, { keyword, categoryId, sort });
  const pages = Math.ceil(results.length / pageSize);
  const heading = useRef<HTMLHeadingElement>(null);

  function reset() {
    setKeyword('');
    setCategory('all');
    setSort('');
    setPage(1);
  }

  return (
    <section id="catalog" className="wrap catalog">
      <div className="row tools">
        <h2 ref={heading} tabIndex={-1}>依心願選物</h2>
        <input type="search" aria-label="搜尋商品" placeholder="搜尋商品，例如 虎爺 元寶" value={keyword}
          onChange={e => { setKeyword(e.target.value); setPage(1); }} />
        <select aria-label="商品排序" value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}>
          <option value="">精選排序</option>
          <option value="low">價格由低到高</option>
          <option value="high">價格由高到低</option>
        </select>
      </div>
      <div className="row filters" role="group" aria-label="商品分類">
        {[['all', '全部'], ...categories].map(([id, name]) => (
          <button key={id} aria-pressed={categoryId === id} onClick={() => { setCategory(id); setPage(1); }}>
            {name}
          </button>
        ))}
        <span role="status">{results.length} 件商品</span>
        {(keyword || sort || categoryId !== 'all') && <button className="clear" onClick={reset}>清除篩選</button>}
      </div>
      {results.length === 0 && <p>找不到符合條件的商品。請縮短關鍵字，或清除篩選後再試。</p>}
      <div className="grid">
        {results.slice((page - 1) * pageSize, page * pageSize).map(product => (
          <Card product={product} key={product.id} />
        ))}
      </div>
      {pages > 1 && (
        <nav className="pages" aria-label="商品分頁">
          {Array.from({ length: pages }, (_, index) => index + 1).map(n => (
            <button key={n} aria-label={`第 ${n} 頁`} aria-current={page === n ? 'page' : undefined}
              onClick={() => { setPage(n); heading.current?.focus(); heading.current?.scrollIntoView(); }}>
              {n}
            </button>
          ))}
        </nav>
      )}
    </section>
  );
}

function useRemaining(product: Product) {
  const { cart, ready, add } = useCart();
  const current = cart.find(item => item.id === product.id)?.quantity ?? 0;
  return { remaining: product.inStock - current, ready, add };
}

export function Card({ product }: { product: Product }) {
  const { remaining, ready, add } = useRemaining(product);
  return (
    <article>
      <Link href={detail(product)} prefetch={false}>
        <div className="cardPhoto"><Image src={photo(product)} alt="" width={400} height={400} /></div>
        <small>{product.category}</small>
        <h3>{product.name}</h3>
      </Link>
      <div className="row cardFoot">
        <span>{price(product.price)}</span>
        <button aria-label={`將${product.name}加入購物車`} disabled={!ready || !remaining} onClick={() => add(product, 1)}>
          {remaining ? '＋ 加入' : product.inStock ? '已達上限' : '已售完'}
        </button>
      </div>
    </article>
  );
}

export function Buy({ product }: { product: Product }) {
  const [quantity, setQuantity] = useState('1');
  const { remaining, ready, add } = useRemaining(product);
  return (
    <form onSubmit={event => {
      event.preventDefault();
      add(product, Number(quantity));
      setQuantity('1');
    }}>
      <label>數量
        <input aria-label="選擇數量" required type="number" min="1" max={remaining} disabled={!remaining}
          value={quantity} onChange={e => setQuantity(e.target.value)} />
      </label>
      <small>還可選購 {remaining} 件</small>
      <button type="submit" className="button full" disabled={!ready || !remaining}>
        {remaining ? '加入購物車' : product.inStock ? '已達購買上限' : '已售完'}
      </button>
    </form>
  );
}

export function Viewer({ product }: { product: Product }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button className="detailPhoto" aria-label={`放大${product.name}圖片`} onClick={() => dialog.current?.showModal()}>
        <Image src={photo(product)} alt={product.name} width={650} height={650} priority />
        <span>＋ 放大</span>
      </button>
      <dialog className="viewer" ref={dialog} aria-label={product.name}>
        <button className="close" aria-label="關閉放大圖片" onClick={() => dialog.current?.close()}>×</button>
        <Image src={photo(product)} alt={product.name} width={900} height={900} />
      </dialog>
    </>
  );
}
