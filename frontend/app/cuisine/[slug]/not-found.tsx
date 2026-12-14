import Link from "next/link";

export default function CuisineNotFound() {
  return (
    <main className="recipe-page recipe-notfound">
      <h1 className="recipe__title">Cuisine not found</h1>
      <p className="recipe__description">
        We couldn&apos;t find that cuisine. Try browsing all of our recipes instead.
      </p>
      <Link href="/recipes" className="recipe-action recipe-action--primary">
        Browse all recipes
      </Link>
    </main>
  );
}
