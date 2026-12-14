import type { Metadata } from "next";
import Link from "next/link";
import RecipeListing from "@/components/RecipeListing";
import { getSearchTerm, type SearchParams } from "@/lib/recipe-listing";

type SearchPageProps = {
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ searchParams }: SearchPageProps): Promise<Metadata> {
  const term = getSearchTerm(await searchParams);

  return {
    title: term ? `Search: ${term} | Fresh Bites Recipes` : "Search | Fresh Bites Recipes",
    description: term
      ? `Recipes matching “${term}” on Fresh Bites Recipes.`
      : "Search Fresh Bites Recipes.",
    // Search result pages shouldn't be indexed.
    robots: { index: false },
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;
  const term = getSearchTerm(params);

  // No keyword yet: nothing to fetch, just point the visitor to the search box.
  if (term === "") {
    return (
      <main className="listing-page">
        <nav aria-label="Breadcrumb" className="recipe-breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">Search</span>
        </nav>

        <div className="listing-header">
          <h1 className="listing-title">Search recipes</h1>
          <p className="listing-subtitle">
            Use the search icon in the header to look for a recipe by keyword.
          </p>
        </div>

        <div className="listing-state">
          <p>Type a keyword and press Enter to see matching recipes.</p>
          <Link href="/recipes" className="listing-reset">
            Browse all recipes
          </Link>
        </div>
      </main>
    );
  }

  return (
    <RecipeListing
      basePath="/search"
      searchParams={params}
      searchTerm={term}
      title={`Results for “${term}”`}
      subtitle="Recipes matching your search."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Search" }]}
    />
  );
}
