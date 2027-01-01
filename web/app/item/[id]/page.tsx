import Link from 'next/link';
import { notFound } from 'next/navigation';
import { products, price } from '../../catalog';
import { Buy, Viewer, Card } from '../../products';

type Params = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return products.map(({ id }) => ({ id }));
}

async function productFor({ params }: Params) {
  const { id } = await params;
  return products.find(p => p.id === id) ?? notFound();
}

export async function generateMetadata(props: Params) {
  const product = await productFor(props);
  return { title: product.name, description: product.description };
}

export default async function Item(props: Params) {
  const product = await productFor(props);
  const similar = products.filter(p => p.categoryId === product.categoryId && p.id !== product.id)
    .sort((a, b) => Math.abs(a.price - product.price) - Math.abs(b.price - product.price))
    .slice(0, 3);
  return (
    <div className="wrap item">
      <Link className="back" href="/#catalog">← 回商品列表</Link>
      <section className="itemGrid">
        <Viewer product={product} />
        <div>
          <span className="kicker">{product.category}</span>
          <h1>{product.name}</h1>
          <strong className="largePrice">{price(product.price)}</strong>
          <p>{product.description}</p>
          <p className="tags">{product.highlights.join('　／　')}</p>
          <Buy product={product} />
        </div>
      </section>
      {similar.length > 0 && (
        <section>
          <h2>同類選物</h2>
          <p>依與本商品的價差，由近到遠排列。</p>
          <div className="grid">{similar.map(p => <Card key={p.id} product={p} />)}</div>
        </section>
      )}
    </div>
  );
}
