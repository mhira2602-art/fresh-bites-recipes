import type { Metadata } from "next";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import CategoryCard from "@/components/CategoryCard";
import RecipeActions from "@/components/RecipeActions";
import { getFeaturedImage } from "@/components/RecipeCard";
import { getCategoryCards } from "@/lib/categories";
import { decodeEntities, toPlainText } from "@/lib/text";
import { fetchRecipes } from "@/lib/wordpress-api";
import type { Recipe } from "@/types/recipe";

type RecipePageProps = {
  params: Promise<{ slug: string }>;
};

type IconName = "clock" | "pot" | "flame" | "leaf" | "grain" | "drop";

// Slugs are letters, digits, "-", "_" and percent-encoded characters. Anything
// else is rejected so it can't add extra parameters to the WordPress query.
const SLUG_PATTERN = /^[\w%-]+$/;

// How many other recipes the sidebar shows.
const MORE_RECIPES_COUNT = 3;

const FRACTIONS: [number, string][] = [
  [0.125, "⅛"],
  [0.25, "¼"],
  [1 / 3, "⅓"],
  [0.5, "½"],
  [2 / 3, "⅔"],
  [0.75, "¾"],
];

const ICONS: Record<IconName, ReactNode> = {
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  pot: (
    <>
      <path d="M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-7Z" />
      <path d="M3 10h2m14 0h2M9 6c0-1 1-2 3-2s3 1 3 2" />
    </>
  ),
  flame: (
    <path d="M12 3c.5 3 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2-4.5.2 1.6 1 2.5 2 2.5C10.5 8 10.8 5 12 3Z" />
  ),
  leaf: (
    <>
      <path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14Z" />
      <path d="M5 19 13 11" />
    </>
  ),
  grain: (
    <>
      <path d="M12 21V8" />
      <path d="M12 8c-2-1-3-3-3-5 2 0 3 2 3 5Zm0 0c2-1 3-3 3-5-2 0-3 2-3 5Zm0 5c-2-1-3-3-3-5 2 0 3 2 3 5Zm0 0c2-1 3-3 3-5-2 0-3 2-3 5Z" />
    </>
  ),
  drop: <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />,
};

function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name]}
    </svg>
  );
}

async function loadRecipe(slug: string): Promise<Recipe | null> {
  if (!SLUG_PATTERN.test(slug)) return null;

  const recipes = await fetchRecipes(`slug=${slug}`);
  return recipes[0] ?? null;
}

// The post content starts with an intro paragraph followed by the directions.
// Use the intro as the description and render the rest as the instructions.
function splitContent(recipe: Recipe): { description: string; instructionsHtml: string } {
  const content = recipe.content.rendered.trim();
  const intro = content.match(/^<p[^>]*>([\s\S]*?)<\/p>/);

  if (intro) {
    return {
      description: toPlainText(intro[1]),
      instructionsHtml: content.slice(intro[0].length).trim(),
    };
  }

  return { description: toPlainText(recipe.excerpt.rendered), instructionsHtml: content };
}

// Returns a positive number, or null for missing, empty or zero values.
function positive(value: unknown): number | null {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = Math.round(total % 60);

  if (hours === 0) return `${minutes} min`;
  return minutes > 0 ? `${hours} hr ${minutes} min` : `${hours} hr`;
}

function formatNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

// "20 min", or null when the value is missing.
function minutesText(raw: unknown): string | null {
  const minutes = positive(raw);
  return minutes === null ? null : formatMinutes(minutes);
}

// "210 kcal" / "6 g", or null when the value is missing.
function amountText(raw: unknown, unit: string): string | null {
  const value = positive(raw);
  return value === null ? null : `${formatNumber(value)} ${unit}`;
}

function formatQuantity(value: unknown): string {
  const number = positive(value);
  if (number === null) return "";

  const whole = Math.floor(number);
  const rest = number - whole;
  if (rest < 0.01) return String(whole);

  const fraction = FRACTIONS.find(([amount]) => Math.abs(amount - rest) < 0.02);
  if (fraction) return `${whole > 0 ? whole : ""}${fraction[1]}`;

  return String(Math.round(number * 100) / 100);
}

export async function generateMetadata({ params }: RecipePageProps): Promise<Metadata> {
  const { slug } = await params;
  const recipe = await loadRecipe(slug).catch(() => null);

  if (!recipe) return { title: "Recipe not found | Fresh Bites Recipes" };

  const { description } = splitContent(recipe);

  return {
    title: `${decodeEntities(recipe.title.rendered)} | Fresh Bites Recipes`,
    description: description.slice(0, 160) || undefined,
  };
}

export default async function RecipePage({ params }: RecipePageProps) {
  const { slug } = await params;
  const recipe = await loadRecipe(slug);

  if (!recipe) notFound();

  const meta = recipe.meta ?? {};
  const title = decodeEntities(recipe.title.rendered);
  const image = getFeaturedImage(recipe);
  const { description, instructionsHtml } = splitContent(recipe);

  // Sidebar data. WordPress excludes the current recipe from "more recipes".
  // If either request fails the rest of the page still renders.
  const [moreRecipes, categories] = await Promise.all([
    fetchRecipes(`per_page=${MORE_RECIPES_COUNT}&exclude=${recipe.id}`).catch(
      () => [] as Recipe[]
    ),
    getCategoryCards(),
  ]);

  const statSource: [string, string | null, IconName][] = [
    ["Prep time", minutesText(meta.prep_time), "clock"],
    ["Cook time", minutesText(meta.cook_time), "pot"],
    ["Total time", minutesText(meta.total_time), "clock"],
    ["Calories", amountText(meta.calories, "kcal"), "flame"],
  ];
  const stats = statSource.flatMap(([label, text, icon]) =>
    text === null ? [] : [{ label, text, icon }]
  );

  const nutritionSource: [string, string | null, IconName][] = [
    ["Calories", amountText(meta.calories, "kcal"), "flame"],
    ["Protein", amountText(meta.protein, "g"), "leaf"],
    ["Carbohydrates", amountText(meta.carbohydrates, "g"), "grain"],
    ["Fat", amountText(meta.fat, "g"), "drop"],
    ["Fiber", amountText(meta.fiber, "g"), "leaf"],
  ];
  const nutrition = nutritionSource.flatMap(([label, text, icon]) =>
    text === null ? [] : [{ label, text, icon }]
  );

  const ingredients = (Array.isArray(meta.ingredients) ? meta.ingredients : [])
    .map((item) => ({
      quantity: formatQuantity(item?.quantity),
      unit: typeof item?.unit === "string" ? item.unit.trim() : "",
      name: typeof item?.name === "string" ? decodeEntities(item.name.trim()) : "",
    }))
    .filter((item) => item.name !== "");

  const hasBothCards = ingredients.length > 0 && instructionsHtml !== "";

  return (
    <main className="recipe-page">
      <nav aria-label="Breadcrumb" className="recipe-breadcrumb">
        <Link href="/">Home</Link>
        <span aria-hidden="true"> / </span>
        <Link href="/recipes">Recipes</Link>
        <span aria-hidden="true"> / </span>
        <span aria-current="page">{title}</span>
      </nav>

      <article className="recipe">
        <div className="recipe-summary">
          <h1 className="recipe__title">{title}</h1>
          {description && <p className="recipe__description">{description}</p>}

          <div className="recipe-summary__row">
            {stats.length > 0 && (
              <ul className="recipe-stats">
                {stats.map((stat) => (
                  <li key={stat.label} className="recipe-stat">
                    <span className="recipe-stat__icon">
                      <Icon name={stat.icon} />
                    </span>
                    <span>
                      <span className="recipe-stat__label">{stat.label}</span>
                      <span className="recipe-stat__value">{stat.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <RecipeActions recipeId={recipe.id} title={title} />
          </div>
        </div>

        <div className="recipe-layout">
          <div className="recipe-main">
            <div className="recipe__media">
              {image && (
                <Image
                  src={image.src}
                  alt={image.alt || title}
                  fill
                  sizes="(min-width: 1024px) 800px, 100vw"
                  className="recipe__image"
                />
              )}
            </div>

            {(ingredients.length > 0 || instructionsHtml) && (
              <div
                className={`recipe-main__cards${hasBothCards ? " recipe-main__cards--split" : ""}`}
              >
                {ingredients.length > 0 && (
                  <section className="recipe-card-panel" aria-labelledby="ingredients-heading">
                    <h2 id="ingredients-heading" className="recipe-panel__title">
                      Ingredients
                    </h2>
                    <ul className="recipe-ingredients">
                      {ingredients.map((item, index) => (
                        <li key={`${item.name}-${index}`}>
                          <label className="recipe-ingredient">
                            <input type="checkbox" className="recipe-ingredient__box" />
                            <span className="recipe-ingredient__amount">
                              {[item.quantity, item.unit].filter(Boolean).join(" ")}
                            </span>
                            <span className="recipe-ingredient__name">{item.name}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {instructionsHtml && (
                  <section className="recipe-card-panel" aria-labelledby="method-heading">
                    <h2 id="method-heading" className="recipe-panel__title">
                      Instructions
                    </h2>
                    {/* Content comes from our own WordPress site, so it is trusted HTML. */}
                    <div
                      className="recipe-content"
                      dangerouslySetInnerHTML={{ __html: instructionsHtml }}
                    />
                  </section>
                )}
              </div>
            )}

            {nutrition.length > 0 && (
              <section className="recipe-card-panel" aria-labelledby="nutrition-heading">
                <h2 id="nutrition-heading" className="recipe-panel__title">
                  Nutrition
                </h2>
                <ul className="recipe-nutrition">
                  {nutrition.map((item) => (
                    <li key={item.label} className="recipe-nutrition__item">
                      <span className="recipe-nutrition__icon">
                        <Icon name={item.icon} />
                      </span>
                      <span>
                        <span className="recipe-nutrition__value">{item.text}</span>
                        <span className="recipe-nutrition__label">{item.label}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="recipe-side" aria-label="More to explore">
            {moreRecipes.length > 0 && (
              <section className="recipe-card-panel" aria-labelledby="more-heading">
                <div className="recipe-side__head">
                  <h2 id="more-heading" className="recipe-panel__title">
                    More recipes
                  </h2>
                  <Link href="/recipes" className="recipe-side__link">
                    View all <span aria-hidden="true">&rarr;</span>
                  </Link>
                </div>

                <ul className="recipe-more">
                  {moreRecipes.map((other) => {
                    const otherImage = getFeaturedImage(other);
                    const time = minutesText(other.meta?.total_time);
                    const calories = amountText(other.meta?.calories, "kcal");

                    return (
                      <li key={other.id}>
                        <Link href={`/recipes/${other.slug}`} className="recipe-more__item">
                          <span className="recipe-more__thumb">
                            {otherImage && (
                              <Image
                                src={otherImage.src}
                                alt=""
                                fill
                                sizes="72px"
                                className="recipe-more__image"
                              />
                            )}
                          </span>
                          <span className="recipe-more__text">
                            <span className="recipe-more__title">
                              {decodeEntities(other.title.rendered)}
                            </span>
                            {(time || calories) && (
                              <span className="recipe-more__meta">
                                {time && (
                                  <span className="recipe-more__fact">
                                    <Icon name="clock" size={14} />
                                    {time}
                                  </span>
                                )}
                                {calories && (
                                  <span className="recipe-more__fact">
                                    <Icon name="flame" size={14} />
                                    {calories}
                                  </span>
                                )}
                              </span>
                            )}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {categories.length > 0 && (
              <section className="recipe-card-panel" aria-labelledby="browse-heading">
                <h2 id="browse-heading" className="recipe-panel__title">
                  Browse categories
                </h2>
                <ul className="recipe-side-categories">
                  {categories.map((category) => (
                    <li key={category.slug}>
                      <CategoryCard
                        category={category}
                        sizes="(min-width: 1024px) 150px, (min-width: 640px) 25vw, 50vw"
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </article>
    </main>
  );
}
