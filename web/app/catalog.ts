import products from '../../public/data/products.json';
import Shop from '../../public/shop';

export { products, Shop };
export type Product = (typeof products)[number];
export type Cart = ReturnType<typeof Shop.restoreCart>;
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const photo = (product: Product) => `${basePath}/${product.image}`;
export const price = (amount: number) => `NT$ ${amount.toLocaleString('en-US')}`;
export const detail = (product: Product) => `/item/${product.id}/`;
