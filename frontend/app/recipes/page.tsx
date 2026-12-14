import type { Metadata } from "next";
import RecipeListing from "@/components/RecipeListing";
import type { SearchParams } from "@/lib/recipe-listing";

type RecipesPageProps = {
  searchParams: Promise<SearchParams>;
};

export const metadata: Metadata = {
  title: "Recipes | Fresh Bites Recipes",
  description: "Browse all Fresh Bites recipes by category, cuisine and cooking time.",
};

export default async function RecipesPage({ searchParams }: RecipesPageProps) {
  return (
    <RecipeListing
      basePath="/recipes"
      searchParams={await searchParams}
      title="Recipes"
      subtitle="Browse everything from our kitchen."
      breadcrumbs={[{ label: "Home", href: "/" }, { label: "Recipes" }]}
    />
  );
}