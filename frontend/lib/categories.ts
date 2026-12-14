import { decodeEntities } from "@/lib/text";
import { fetchRecipeCategories } from "@/lib/wordpress-api";

// What a category card needs to render. Built from WordPress data.
export type CategoryCardData = {
  slug: string;
  name: string;
  imageUrl: string | null;
};

// Display order only. These categories are shown first, in this order; every
// other category WordPress returns follows them in WordPress's own order.
const CATEGORY_DISPLAY_ORDER = ["breakfast", "lunch", "dinner", "snacks"];

function displayRank(slug: string): number {
  const index = CATEGORY_DISPLAY_ORDER.indexOf(slug);
  return index === -1 ? CATEGORY_DISPLAY_ORDER.length : index;
}

// Accepts only a non-empty, well-formed http(s) URL; anything else returns null
// so the card shows its placeholder instead of failing to render.
export function getValidImageUrl(value: string | null | undefined): string | null {
  if (typeof value !== "string" || value.trim() === "") return null;

  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? value.trim() : null;
  } catch {
    return null;
  }
}

// Fetches the categories from WordPress and prepares them for display.
// Categories are optional on a page: on failure this logs the error and
// returns an empty list, so the rest of the page still renders.
export async function getCategoryCards(): Promise<CategoryCardData[]> {
  try {
    const categories = await fetchRecipeCategories();

    return [...categories]
      .sort((a, b) => displayRank(a.slug) - displayRank(b.slug))
      .map((category) => ({
        slug: category.slug,
        name: decodeEntities(category.name),
        imageUrl: getValidImageUrl(category.image_url),
      }));
  } catch (error) {
    console.error("Could not load recipe categories:", error);
    return [];
  }
}
