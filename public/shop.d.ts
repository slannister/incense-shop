import type products from './data/products.json';

type Product = (typeof products)[number];
type Line = Pick<Product, 'id' | 'name' | 'price' | 'inStock'> & { quantity: number };
type Filter = { keyword?: string; categoryId?: string; sort?: string };

declare const Shop: {
  search(products: Product[], filters?: Filter): Product[];
  restoreCart(products: Product[], saved: unknown): Line[];
  validOrder(products: Product[], cart: unknown): boolean;
};

export = Shop;
