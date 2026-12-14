import Link from "next/link";
import Image from "next/image";
export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <Image
                  src="/images/FreshBitesRecipesLogo.png"
                  alt="Fresh Bites Recipes"
              width={180}
              height={60}
              priority
            />
          
        </div>

        <nav aria-label="Footer" className="site-footer__nav">
          <ul className="site-footer__links">
            <li>
              <Link href="/">Home</Link>
            </li>
            <li>
              <Link href="/#latest-recipes">Latest</Link>
            </li>
            <li>
              <Link href="/#categories">Categories</Link>
            </li>
            <li>
              <Link href="/#quick-recipes">Quick Recipes</Link>
            </li>
          </ul>
        </nav>
      </div>

      <p className="site-footer__copy">&copy; {year} Fresh Bites Recipes</p>
    </footer>
  );
}
