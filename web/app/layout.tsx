import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CartProvider } from './cart';
import './shop.css';

export const metadata: Metadata = {
  title: { default: '我是一間金紙香店 · 臺中沙鹿', template: '%s | 我是一間金紙香店' },
  description: '臺中沙鹿的祭祀選物。依照心願、供品名稱或神尊，挑選祈福燈具、金紙禮盒與虎爺擺飾。',
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant">
      <body>
        <a className="skip" href="#main">跳到主要內容</a>
        <CartProvider>
          <main id="main">{children}</main>
        </CartProvider>
        <footer><div className="wrap row"><strong>我是一間金紙香店</strong><span>臺中・沙鹿　／　展示商店</span></div></footer>
      </body>
    </html>
  );
}
