import Image from 'next/image';
import Link from 'next/link';
import { products, photo, detail } from './catalog';
import { ProductList } from './products';

export default function Home() {
  const featured = products.find(item => item.id === '5fcfd414-0003-43f0-abbe-96f8ffb876f3_0') ?? products[0];
  return (
    <>
      <section className="hero wrap">
        <div>
          <span className="kicker">臺中沙鹿　／　祭祀選物</span>
          <h1>以一份心意，<br />寄一份祝福。</h1>
          <p>從一盞延壽燈到一盒祝壽金，<br />依照心願，為重要的人挑一份供禮。</p>
          <a className="button" href="#catalog">瀏覽供品　↓</a>
        </div>
        <Link className="heroPhoto" href={detail(featured)}>
          <Image src={photo(featured)} width={540} height={500} priority alt={featured.name} />
          <span>本期選物　／　{featured.name}　↗</span>
        </Link>
      </section>
      <ProductList />
    </>
  );
}
