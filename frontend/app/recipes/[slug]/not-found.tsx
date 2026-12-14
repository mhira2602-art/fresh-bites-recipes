import Link from "next/link";

export default function RecipeNotFound() {
  return (
    <main className="recipe-page recipe-notfound">
      <h1 className="recipe__title">Recipe not found</h1>
      <p className="recipe__description">
        We couldn&apos;t find that recipe. It may have been moved or removed.
      </p>
      <Link href="/" className="recipe-action recipe-action--primary">
        Back to home
      </Link>
    </main>
  );
}
