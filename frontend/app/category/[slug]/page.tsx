import type { Metadata } from "next";
import { notFound } from "next/navigation";
import RecipeListing from "@/components/RecipeListing";
import type { SearchParams } from "@/lib/recipe-listing";
import { decodeEntities } from "@/lib/text";
import { fetchRecipeCategoryBySlug } from "@/lib/wordpress-api";
import type { RecipeCategory } from "@/types/recipe";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await fetchRecipeCategoryBySlug(slug).catch(() => null);

  if (!category) return { title: "Category not found | Fresh Bites Recipes" };

  const name = decodeEntities(category.name);

  return {
    title: `${name} Recipes | Fresh Bites Recipes`,
    description: `Browse Fresh Bites ${name} recipes by cuisine and cooking time.`,
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;

  let category: RecipeCategory | null;
  try {
    category = await fetchRecipeCategoryBySlug(slug);
  } catch (error) {
    console.error("Could not load recipe category:", error);
    return (
      <main className="listing-page">
        <p className="listing-state">
          We couldn&apos;t load this category right now. Please try again later.
        </p>
      </main>
    );
  }

  // Unknown slug: shows the nearest not-found.tsx.
  if (!category) notFound();

  const name = decodeEntities(category.name);

  return (
    <RecipeListing
      basePath={`/category/${category.slug}`}
      searchParams={await searchParams}
      title={`${name} Recipes`}
      subtitle={`Browse our ${name} recipes.`}
      breadcrumbs={[
        { label: "Home", href: "/" },
        { label: "Recipes", href: "/recipes" },
        { label: name },
      ]}
      category={category}
    />
  );
}
