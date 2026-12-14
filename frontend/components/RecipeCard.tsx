import Image from "next/image";
import Link from "next/link";
import SaveRecipeButton from "@/components/SaveRecipeButton";
import { decodeEntities } from "@/lib/text";
import type { Recipe } from "@/types/recipe";

type RecipeCardProps = {
  recipe: Recipe;
  variant?: "default" | "compact" | "carousel";
};

// Shown whenever a recipe has no usable featured image. The file lives in
// frontend/public/images/, so it is served from the site itself.
export const RECIPE_PLACEHOLDER_IMAGE = "/images/recipe-placeholder.svg";

// Returns the recipe's featured image, or the placeholder image when it has no
// usable one, so every place that shows a recipe image looks the same.
export function getFeaturedImage(recipe: Recipe): { src: string; alt: string } {
  const media = recipe._embedded?.["wp:featuredmedia"]?.[0];
  const src = media?.source_url;

  if (typeof src !== "string" || src === "") {
    return { src: RECIPE_PLACEHOLDER_IMAGE, alt: "" };
  }

  const alt =
    typeof media?.alt_text === "string" ? decodeEntities(media.alt_text.trim()) : "";

  return { src, alt };
}

// Carousel cards show the two newest embedded tags, or [] when there are none.
function getTags(recipe: Recipe, limit: number, newestFirst = false): string[] {
  const groups = recipe._embedded?.["wp:term"];
  if (!Array.isArray(groups)) return [];

  const tags = groups
    .flat()
    .filter(
      (term) =>
        term &&
        typeof term.name === "string" &&
        typeof term.taxonomy === "string" &&
        term.taxonomy.includes("tag")
    );

  if (newestFirst) tags.sort((first, second) => second.id - first.id);

  return tags.slice(0, limit).map((term) => decodeEntities(term.name));
}

export default function RecipeCard({ recipe, variant = "default" }: RecipeCardProps) {
  const isCompact = variant === "compact";
  const isCarousel = variant === "carousel";
  const title = decodeEntities(recipe.title.rendered);
  const image = getFeaturedImage(recipe);
  const tags = isCarousel
    ? getTags(recipe, 2, true)
    : isCompact
      ? getTags(recipe, 3)
      : [];
  const titleId = `recipe-${recipe.id}-${variant}-title`;

  return (
    <article className={`recipe-card recipe-card--${variant}`}>
      <div className="recipe-card__media">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes={
            isCompact
              ? "96px"
              : isCarousel
                ? "(min-width: 1280px) 230px, (min-width: 768px) 20vw, 78vw"
                : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          }
          className="recipe-card__image"
        />
        {isCarousel && tags.length > 0 && (
          <ul className="recipe-card__tags" aria-label="Tags">
            {tags.map((tag) => (
              <li key={tag} className="recipe-card__tag">
                {tag}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="recipe-card__body">
        <div className="recipe-card__text">
          <h3 className="recipe-card__title">
            <Link
              href={`/recipes/${recipe.slug}`}
              className="recipe-card__link"
              id={titleId}
            >
              {title}
            </Link>
          </h3>

          {isCompact && tags.length > 0 && (
            <ul className="recipe-card__tags" aria-label="Tags">
              {tags.map((tag) => (
                <li key={tag} className="recipe-card__tag">
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>

        {!isCompact && !isCarousel && (
          <SaveRecipeButton
            recipeId={recipe.id}
            className="recipe-card__save"
            recipeTitle={title}
          >
            Save
          </SaveRecipeButton>
        )}
      </div>
    </article>
  );
}
