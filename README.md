# 我是一間金紙香店 · Incense Shop

**[體驗選物與模擬結帳 · Open the PR preview](https://deploy-preview-2--incense-shop.netlify.app)** · No sign-in or payment required.

A Traditional Chinese Next.js storefront for Taiwanese ritual goods. Search by an object, a deity or a motif, then inspect product photos and build a cart. The browser and the Node.js order API share the same catalog search and stock checks.

## Quick tour

搜尋「虎爺 元寶」，點進商品頁，選取兩件並加入購物車。確認合計 NT$1,660 後按「模擬結帳」查看收據。全程不用註冊，也不會扣款、保留庫存或安排出貨。

```mermaid
flowchart TD
    A[Product catalog] --> B[Next.js static pages]
    B --> C[React cart]
    C --> D[Browser simulation]
    C --> E[Local Node order API]
    D --> F[Demo receipt]
    E --> F
```

The hosted demo creates the receipt in the browser without sending an order. The optional local Node server validates a test order before showing its receipt. Both versions clear the cart on success.

## Try the store

Use Node.js 24 and pnpm 11. Build the Next.js App Router site, then run the demo order server from the repository root.

```sh
cd web
pnpm install --frozen-lockfile
pnpm typecheck
pnpm build
cd ..
npm test
npm start
```

Open [the local storefront](http://127.0.0.1:3000/). To try it in Chinese, follow this short path.

1. 搜尋「虎爺 元寶」，會看到「虎爺抱元寶」。點進商品頁，放大照片，加入購物車。
2. 回到商品列表，搜尋「五行」。依價格由低到高排序，確認兩款燈具的展示價依序是 NT$740、NT$800。
3. 在購物車增加數量。達到該款庫存時，加號會停用。選擇「模擬結帳」即可看見商品、數量和總額。

## How it works

- [products.json](public/data/products.json) keeps the original product IDs, prices, photos and stock counts. Descriptive labels come from the packaging in the photographs. Numbered listings distinguish catalog records that share a photo. They do not imply different physical specifications.
- [shop.js](public/shop.js) normalizes full-width characters and matches every space-separated term across the name, category, description and tags. The storefront applies category and price controls before pagination. The Node endpoint accepts the same search terms at `GET /api/products?q=虎爺+元寶`.
- The [React cart provider](web/app/cart.tsx) saves only IDs and quantities in local storage. It restores current prices and stock from the catalog. If the browser blocks storage, the cart stays in memory while the provider is mounted.
- [server.js](server.js) validates positive integer quantities and cumulative stock per product at `POST /api/orders`. Orders stay in process memory. The demo does not charge customers, reserve inventory or arrange delivery.

## Deployment and checks

The Next.js app in [web/](web/) statically generates the catalog and each product page. The asset script copies photos, data and a redirect for old `product.html?id=…` links. Rebuild after editing the product data and restart the Node server. For frontend development, run `pnpm dev` inside `web/`. Only the local Node server adds the `X-Demo-Orders: enabled` header that enables test orders.

Netlify and Vercel previews run the root build script and publish the static export in `web/out/` at the domain root. The `public/` directory holds catalog sources and the old product redirect. It cannot serve as the site root.

The Pages workflow builds `web/out/` on pushes to `main` and can also run manually. The repository subpath must be set at build time. To reproduce the Pages checks locally, run these commands from the repository root after installing dependencies.

```sh
(cd web && NEXT_PUBLIC_BASE_PATH=/incense-shop pnpm build)
NEXT_PUBLIC_BASE_PATH=/incense-shop npm test
```

Rebuild without the prefix before using `npm start`. Tests cover inventory, search, stock limits, order requests, static page links and the demo checkout header. Export checks require the site to have been built.
