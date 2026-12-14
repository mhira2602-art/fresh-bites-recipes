import type { Recipe, RecipeCategory, RecipeCuisine } from "@/types/recipe";
const WORDPRESS_API_URL = process.env.NEXT_PUBLIC_WORDPRESS_API_URL;

if (!WORDPRESS_API_URL) {
  throw new Error("NEXT_PUBLIC_WORDPRESS_API_URL is not configured.");
}

// `query` is an optional extra query string without a leading "?" or "&",
// e.g. fetchRecipes("per_page=6&total_time_max=19").
/* export async function fetchRecipes(query = ""): Promise<Recipe[]> {
  const extraParams = query ? `&${query}` : "";

  const response = await fetch(
    `${WORDPRESS_API_URL}/recipes?_embed=wp:featuredmedia,wp:term${extraParams}`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch recipes from WordPress.");
  }

  return response.json();
} */
export type RecipePage = {
  recipes: Recipe[];
  total: number;
  totalPages: number;
};

// Fetches one page of recipes plus the totals WordPress reports in its headers.
export async function fetchRecipePage(query = ""): Promise<RecipePage> {
  const extraParams = query ? `&${query}` : "";

  const response = await fetch(
    `${WORDPRESS_API_URL}/recipes?_embed=wp:featuredmedia,wp:term${extraParams}`
  );

  if (!response.ok) {
    // WordPress answers 400 when the page number is past the last page.
    if (response.status === 400) {
      const body = await response.json().catch(() => null);
      if (body?.code === "rest_post_invalid_page_number") {
        return { recipes: [], total: 0, totalPages: 0 };
      }
    }
    throw new Error("Failed to fetch recipes from WordPress.");
  }

  return {
    recipes: await response.json(),
    total: Number(response.headers.get("X-WP-Total")) || 0,
    totalPages: Number(response.headers.get("X-WP-TotalPages")) || 0,
  };
}

export async function fetchRecipes(query = ""): Promise<Recipe[]> {
  return (await fetchRecipePage(query)).recipes;
}
export async function fetchRecipeCategories(): Promise<RecipeCategory[]> {
  const response = await fetch(`${WORDPRESS_API_URL}/recipe-categories?per_page=10`);

  if (!response.ok) {
    throw new Error("Failed to fetch recipe categories from WordPress.");
  }

  return response.json();
}

export async function fetchRecipeCuisines(): Promise<RecipeCuisine[]> {
  const response = await fetch(`${WORDPRESS_API_URL}/recipe-cuisines?per_page=10`);

  if (!response.ok) {
    throw new Error("Failed to fetch recipe cuisines from WordPress.");
  }

  return response.json();
}
// Looks up one cuisine by slug. Returns null when no cuisine has that slug.
// hide_empty=false so a cuisine with no recipes yet still resolves.
export async function fetchRecipeCuisineBySlug(slug: string): Promise<RecipeCuisine | null> {
  // Only plain slugs are accepted, so nothing extra can reach the query string.
  if (!/^[\w%-]+$/.test(slug)) return null;

  const response = await fetch(
    `${WORDPRESS_API_URL}/recipe-cuisines?slug=${slug}&hide_empty=false`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch the recipe cuisine from WordPress.");
  }

  const cuisines: RecipeCuisine[] = await response.json();
  return cuisines[0] ?? null;
}
// Add this to frontend/lib/wordpress-api.ts, next to fetchRecipeCuisineBySlug.
// RecipeCategory is already imported there for fetchRecipeCategories; if it
// isn't, add it to the existing `import type { ... } from "@/types/recipe"`.

// Looks up one category by slug. Returns null when no category has that slug.
// hide_empty=false so a category with no recipes yet still resolves.
export async function fetchRecipeCategoryBySlug(slug: string): Promise<RecipeCategory | null> {
  // Only plain slugs are accepted, so nothing extra can reach the query string.
  if (!/^[\w%-]+$/.test(slug)) return null;

  const response = await fetch(
    `${WORDPRESS_API_URL}/recipe-categories?slug=${slug}&hide_empty=false`
  );

  if (!response.ok) {
    throw new Error("Failed to fetch the recipe category from WordPress.");
  }

  const categories: RecipeCategory[] = await response.json();
  return categories[0] ?? null;
}