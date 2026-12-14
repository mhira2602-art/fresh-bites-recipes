import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RecipeListing from "@/components/RecipeListing";
import type { SearchParams } from "@/lib/recipe-listing";
import { decodeEntities } from "@/lib/text";
import { fetchRecipeCuisineBySlug } from "@/lib/wordpress-api";
import type { RecipeCuisine } from "@/types/recipe";

type CuisinePageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ params }: CuisinePageProps): Promise<Metadata> {
  const { slug } = await params;
  const cuisine = await fetchRecipeCuisineBySlug(slug).catch(() => null);

  if (!cuisine) return { title: "Cuisine not found | Fresh Bites Recipes" };

  const name = decodeEntities(cuisine.name);

  return {
    title: `${name} Recipes | Fresh Bites Recipes`,
    description: `Browse Fresh Bites ${name} recipes by category and cooking time.`,
  };
}

export default async function CuisinePage({ params, searchParams }: CuisinePageProps) {
  const { slug } = await params;

  let cuisine: RecipeCuisine | null;
  try {
    cuisine = await fetchRecipeCuisineBySlug(slug);
  } catch (error) {
    console.error("Could not load recipe cuisine:", error);
    return (
      <main className="listing-page">
        <p className="listing-state">
          We couldn&apos;t load this cuisine right now. Please try again later.
        </p>
      </main>
    );
  }

  // Unknown slug: shows the nearest not-found.tsx.
  if (!cuisine) notFound();

  const name = decodeEntities(cuisine.name);

  return (
    <RecipeListing
      basePath={`/cuisine/${cuisine.slug}`}
      searchParams={await searchParams}
      title={`${name} Recipes`}
      subtitle={`Browse our ${name} recipes.`}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Recipes", href: "/recipes" },
        { label: name },
      ]}
      cuisine={cuisine}
    />
  );
}
