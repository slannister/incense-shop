import { cpSync, mkdirSync } from 'node:fs';

mkdirSync('public', { recursive: true });
for (const folder of ['images/products', 'data']) {
  cpSync(`../public/${folder}`, `public/${folder}`, { recursive: true });
}
cpSync('../public/product.html', 'public/product.html');
