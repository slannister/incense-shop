# 我是一間金紙香店 · Incense Shop

A Traditional Chinese storefront for Taiwanese ritual goods. Search by an object, a deity or a motif, then inspect product photos and build a cart. The browser and the Node.js order API share the same catalog search and stock checks.

## Try the store

Use Node.js 20 or later. The app and its tests use built-in modules, with no build or install step.

```sh
npm test
npm start
```

Open [the local storefront](http://127.0.0.1:3000/). To try it in Chinese, follow this short path.

1. 搜尋「虎爺 元寶」，會看到「虎爺抱元寶」。點進商品頁，放大照片，加入購物車。
2. 回到商品列表，搜尋「五行」。依價格由低到高排序，確認兩款燈具的展示價依序是 NT$740、NT$800。
3. 在購物車增加數量。達到該款庫存時，加號會停用。使用本機伺服器可送出測試訂單。

## How it works

- [products.json](public/data/products.json) keeps the original product IDs, prices, photos and stock counts. Descriptive labels come from the packaging in the photographs. Numbered listings distinguish catalog records that share a photo. They do not imply different physical specifications.
- [shop.js](public/shop.js) normalizes full-width characters and matches every space-separated term across the name, category, description and tags. The storefront applies category and price controls before pagination. The Node endpoint accepts the same search terms at `GET /api/products?q=虎爺+元寶`.
- [cart-store.js](public/cart-store.js) saves only IDs and quantities in local storage. It restores current prices and stock from the catalog. If the browser blocks storage, the cart lasts for the current page.
- [server.js](server.js) validates positive integer quantities and cumulative stock per product at `POST /api/orders`. Orders stay in process memory. The demo does not charge customers, reserve inventory or arrange delivery.

## Deployment and checks

GitHub Pages publishes `public/` on pushes to `main`. Relative links work under a project subdirectory. Only the local Node server adds the `X-Demo-Orders: enabled` header to the catalog response, so static builds display a disabled checkout action.

`npm test` runs offline catalog, cart and request-handler tests. To check the static version separately, serve the directory with `python3 -m http.server 8080 --directory public` and visit [the static preview](http://localhost:8080/).
