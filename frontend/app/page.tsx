import Image from "next/image";
import Link from "next/link";
import CategoryCard from "@/components/CategoryCard";
import RecipeCarousel from "@/components/RecipeCarousel";
import { getFeaturedImage } from "@/components/RecipeCard";
import RecipeSlider from "@/components/RecipeSlider";
import WhyFreshBites from "@/components/WhyFreshBites";
import { getCategoryCards } from "@/lib/categories";
import { decodeEntities, toPlainText } from "@/lib/text";
import { fetchRecipeCuisines, fetchRecipes } from "@/lib/wordpress-api";
import type { Recipe, RecipeCuisine } from "@/types/recipe";

// How the homepage asks WordPress for recipes, and how many it shows per section.
const RECIPES_QUERY = "per_page=12";
const QUICK_RECIPES_LIMIT = 10;
const QUICK_RECIPES_QUERY = `per_page=${QUICK_RECIPES_LIMIT}&total_time_max=19`;
const HERO_SLIDE_COUNT = 5;
const TRENDING_COUNT = 10;
// Temporary picks until popularity tracking exists: the featured recipe is the
// sixth one (so it differs from the hero slides), falling back to the first.
const FEATURED_RECIPE_INDEX = 5;

// Returns null when the request fails, so the page can tell "error" from "empty".
async function loadRecipes(query: string, label: string): Promise<Recipe[] | null> {
  try {
    return await fetchRecipes(query);
  } catch (error) {
    console.error(`Could not load ${label}:`, error);
    return null;
  }
}

// Cuisines are optional: on failure the page renders no cuisine chips.
async function loadCuisines(): Promise<RecipeCuisine[]> {
  try {
    return await fetchRecipeCuisines();
  } catch (error) {
    console.error("Could not load recipe cuisines:", error);
    return [];
  }
}

export default async function Home() {
  const [recipes, quickRecipes, categories, cuisines] = await Promise.all([
    loadRecipes(RECIPES_QUERY, "recipes"),
    loadRecipes(QUICK_RECIPES_QUERY, "quick recipes"),
    getCategoryCards(),
    loadCuisines(),
  ]);

  const heroRecipes = recipes?.slice(0, HERO_SLIDE_COUNT) ?? [];
  // Temporary selection: the last recipes fetched. This is NOT popularity data.
  const trendingRecipes = recipes?.slice(-TRENDING_COUNT) ?? [];
  const featuredRecipe = recipes?.[FEATURED_RECIPE_INDEX] ?? recipes?.[0] ?? null;
  const featuredImage = featuredRecipe ? getFeaturedImage(featuredRecipe) : null;
  const featuredTitle = featuredRecipe ? decodeEntities(featuredRecipe.title.rendered) : "";
  const featuredExcerpt = featuredRecipe ? toPlainText(featuredRecipe.excerpt.rendered) : "";

  return (
    <>
      <main className="home">
        <h1 className="sr-only">Fresh Bites Recipes</h1>

        <section
          id="latest-recipes"
          className="home-section home-section--hero"
          aria-label="Featured recipes"
        >
          {recipes === null ? (
            <p className="home-section__empty">
              We couldn&apos;t load recipes right now. Please try again later.
            </p>
          ) : heroRecipes.length > 0 ? (
            <RecipeSlider label="Featured recipes">
              {heroRecipes.map((recipe) => {
                const image = getFeaturedImage(recipe);

                return (
                  <li key={recipe.id} className="hero-slide">
                    <Link href={`/recipes/${recipe.slug}`} className="hero-slide__link">
                      {image && (
                        <Image
                          src={image.src}
                          alt=""
                          fill
                          sizes="100vw"
                          className="hero-slide__image"
                        />
                      )}
                      <span className="hero-slide__title">
                        {decodeEntities(recipe.title.rendered)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </RecipeSlider>
          ) : (
            <p className="home-section__empty">No recipes yet. Check back soon.</p>
          )}
        </section>

        <WhyFreshBites />

        <section
          id="categories"
          className="home-section"
          aria-labelledby="categories-heading"
        >
          <div className="home-section__header">
            <h2 id="categories-heading" className="home-section__title">
              What Are You Craving?
            </h2>
            <p className="home-section__subtitle">Pick a meal and start cooking.</p>
          </div>

          
          {categories.length >= FEATURED_RECIPE_INDEX ? (
              <ul className="category-bento">
                {categories.slice(0, FEATURED_RECIPE_INDEX).map((category, index) => (
                  <li key={category.slug}>
                    <CategoryCard
                      category={category}
                      sizes={index === 0 ? "(min-width: 768px) 45vw, 100vw" : "(min-width: 768px) 25vw, 50vw"}
                    />
                  </li>
                ))}
              </ul>
          ) : (
              <ul className="category-grid">
                {categories.map((category) => (
                  <li key={category.slug}>
                    <CategoryCard category={category} sizes="(min-width: 768px) 25vw, 50vw" />
                  </li>
                ))}
              </ul>
)}
        </section>
        {trendingRecipes.length > 0 && (
          <section
            id="trending"
            className="home-section"
            aria-labelledby="trending-heading"
          >
            <div className="home-section__header">
              <h2 id="trending-heading" className="home-section__title">
                Trending Now
              </h2>
              <p className="home-section__subtitle">Hand-picked favourites.</p>
            </div>

            <RecipeCarousel label="Trending Now" recipes={trendingRecipes} />
          </section>
        )}
        {featuredRecipe && (
          <section className="featured" aria-labelledby="featured-heading">
            <div className="featured__inner">
              <div className="featured__media">
                {featuredImage && (
                  <Image
                    src={featuredImage.src}
                    alt={featuredImage.alt}
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="featured__image"
                  />
                )}
              </div>

              <div className="featured__content">
                <p className="featured__eyebrow">Featured recipe</p>
                <h2 id="featured-heading" className="featured__title">
                  {featuredTitle}
                </h2>
                {featuredExcerpt && <p className="featured__excerpt">{featuredExcerpt}</p>}
                <Link href={`/recipes/${featuredRecipe.slug}`} className="featured__link">
                  View recipe
                  <span className="sr-only">: {featuredTitle}</span>
                  <span aria-hidden="true"> &rarr;</span>
                </Link>
              </div>
            </div>
          </section>
        )}

        {quickRecipes && quickRecipes.length > 0 && (
          <section
            id="quick-recipes"
            className="home-section"
            aria-labelledby="quick-heading"
          >
            <div className="home-section__header">
              <h2 id="quick-heading" className="home-section__title">
                Quick Recipes
              </h2>
              <p className="home-section__subtitle">Ready in under 20 minutes.</p>
            </div>

            <RecipeCarousel
              label="Quick Recipes"
              recipes={quickRecipes.slice(0, QUICK_RECIPES_LIMIT)}
            />
          </section>
        )}

        <section
          id="cuisines"
          className="home-section"
          aria-labelledby="cuisines-heading"
        >
          <div className="home-section__header">
            <h2 id="cuisines-heading" className="home-section__title">
              Explore by Cuisine
            </h2>
            <p className="home-section__subtitle">
              Take a trip around the world from your kitchen.
            </p>
          </div>

          <ul className="cuisine-list">
            {cuisines.map((cuisine) => (
              <li key={cuisine.id}>
                <Link href={`/cuisine/${cuisine.slug}`} className="cuisine-chip">
                  {decodeEntities(cuisine.name)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
