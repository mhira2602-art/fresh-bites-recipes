import Link from "next/link";
import Pagination from "@/components/Pagination";
import RecipeCard from "@/components/RecipeCard";
import {
  QUICK_FILTER_LABEL,
  RECIPES_PER_PAGE,
  SORT_OPTIONS,
  buildListingHref,
  buildRecipeQuery,
  findTermId,
  parseListingParams,
  type SearchParams,
} from "@/lib/recipe-listing";
import { decodeEntities } from "@/lib/text";
import {
  fetchRecipeCategories,
  fetchRecipeCuisines,
  fetchRecipePage,
  type RecipePage,
} from "@/lib/wordpress-api";
import type { RecipeCategory, RecipeCuisine } from "@/types/recipe";

type Breadcrumb = { label: string; href?: string };

type RecipeListingProps = {
  // Where this listing lives: "/recipes", a cuisine page like "/cuisine/indian"
  // or a category page like "/category/breakfast".
  basePath: string;
  searchParams: SearchParams;
  title: string;
  subtitle: string;
  breadcrumbs: Breadcrumb[];
  // Set on a cuisine page. The cuisine is then fixed by the URL, so the
  // cuisine dropdown is replaced by links to the other cuisines.
  cuisine?: RecipeCuisine;
  // Set on a category page. The category is then fixed by the URL, so the
  // category dropdown is replaced by links to the other categories.
  category?: RecipeCategory;
  // Set on the search page: the keyword sent to WordPress's `search` parameter.
  searchTerm?: string;
};

// Filter lists are optional: on failure the dropdown just shows "All".
async function loadTerms<T>(load: () => Promise<T[]>, label: string): Promise<T[]> {
  try {
    return await load();
  } catch (error) {
    console.error(`Could not load ${label}:`, error);
    return [];
  }
}

export default async function RecipeListing({
  basePath,
  searchParams,
  title,
  subtitle,
  breadcrumbs,
  cuisine,
  category,
  searchTerm = "",
}: RecipeListingProps) {
  const { filters: requested, unavailableSort } = parseListingParams(searchParams);

  const [categories, cuisines] = await Promise.all([
    loadTerms(fetchRecipeCategories, "recipe categories"),
    loadTerms(fetchRecipeCuisines, "recipe cuisines"),
  ]);

  // Slugs that don't match a real category or cuisine are dropped. On a cuisine
  // or category page that term comes from the URL path, so it isn't part of the
  // filters.
  const categoryId = category ? category.id : findTermId(categories, requested.category);
  const cuisineId = cuisine ? cuisine.id : findTermId(cuisines, requested.cuisine);
  const filters = {
    ...requested,
    category: !category && categoryId ? requested.category : "",
    cuisine: !cuisine && cuisineId ? requested.cuisine : "",
    search: searchTerm,
  };

  // The listing's own address with the filters cleared. On the search page the
  // keyword stays, so "Clear all" removes filters but not the search.
  const baseHref = searchTerm ? `${basePath}?${new URLSearchParams({ q: searchTerm })}` : basePath;

  let result: RecipePage | null = null;
  try {
    result = await fetchRecipePage(
      buildRecipeQuery(filters, { category: categoryId, cuisine: cuisineId })
    );
  } catch (error) {
    console.error("Could not load recipes:", error);
  }

  const hasActiveFilters =
    filters.category !== "" || filters.cuisine !== "" || filters.quick || filters.sort !== "latest";

  const recipes = result?.recipes ?? [];
  const total = result ? result.total || recipes.length : 0;
  const firstShown = (filters.page - 1) * RECIPES_PER_PAGE + 1;
  const lastShown = firstShown + recipes.length - 1;

  // The cuisine or category this page is fixed to, if any.
  const fixedTerm = cuisine ?? category;
  const subject = fixedTerm ? `${decodeEntities(fixedTerm.name)} recipes` : "recipes";
  const emptyText = searchTerm
    ? hasActiveFilters
      ? `No recipes found for \u201c${searchTerm}\u201d with these filters.`
      : `No recipes found for \u201c${searchTerm}\u201d. Try a different keyword.`
    : hasActiveFilters || !fixedTerm
      ? `No ${subject} match your filters.`
      : `There are no ${subject} yet.`;

  // Links to the sibling cuisines or categories, shown above the filters.
  const chips = cuisine
    ? cuisines.map((item) => ({
        id: item.id,
        name: item.name,
        href: `/cuisine/${item.slug}`,
        isCurrent: item.slug === cuisine.slug,
      }))
    : category
      ? categories.map((item) => ({
          id: item.id,
          name: item.name,
          href: `/category/${item.slug}`,
          isCurrent: item.slug === category.slug,
        }))
      : [];
  const chipsLabel = cuisine ? "Cuisines" : "Categories";

  return (
    <main className="listing-page">
      <nav aria-label="Breadcrumb" className="recipe-breadcrumb">
        {breadcrumbs.map((crumb, index) => (
          <span key={crumb.label}>
            {index > 0 && <span aria-hidden="true"> / </span>}
            {crumb.href ? (
              <Link href={crumb.href}>{crumb.label}</Link>
            ) : (
              <span aria-current="page">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>

      <div className="listing-header">
        <h1 className="listing-title">{title}</h1>
        <p className="listing-subtitle">{subtitle}</p>
      </div>

      {chips.length > 0 && (
        <nav aria-label={chipsLabel} className="listing-cuisines">
          <ul className="cuisine-list">
            <li>
              <Link href="/recipes" className="cuisine-chip">
                All recipes
              </Link>
            </li>
            {chips.map((chip) => (
              <li key={chip.id}>
                <Link
                  href={chip.href}
                  className="cuisine-chip"
                  aria-current={chip.isCurrent ? "page" : undefined}
                >
                  {decodeEntities(chip.name)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <form
        action={basePath}
        method="get"
        className="listing-filters"
        aria-label="Filter and sort recipes"
      >
        {searchTerm && <input type="hidden" name="q" value={searchTerm} />}
        <div
          className={`listing-filters__grid${fixedTerm ? " listing-filters__grid--compact" : ""}`}
        >
          {!category && (
            <div className="listing-field">
              <label htmlFor="filter-category" className="listing-label">
                Category
              </label>
              <select
                id="filter-category"
                name="category"
                className="listing-select"
                defaultValue={filters.category}
              >
                <option value="">All categories</option>
                {categories.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {decodeEntities(item.name)}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!cuisine && (
            <div className="listing-field">
              <label htmlFor="filter-cuisine" className="listing-label">
                Cuisine
              </label>
              <select
                id="filter-cuisine"
                name="cuisine"
                className="listing-select"
                defaultValue={filters.cuisine}
              >
                <option value="">All cuisines</option>
                {cuisines.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {decodeEntities(item.name)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="listing-field">
            <label htmlFor="filter-sort" className="listing-label">
              Sort by
            </label>
            <select
              id="filter-sort"
              name="sort"
              className="listing-select"
              defaultValue={filters.sort}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value} disabled={option.apiQuery === null}>
                  {option.label}
                  {option.apiQuery === null ? " (coming soon)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="listing-filters__footer">
          <label className="listing-check">
            <input type="checkbox" name="quick" value="1" defaultChecked={filters.quick} />
            {QUICK_FILTER_LABEL}
          </label>

          <div className="listing-actions">
            {hasActiveFilters && (
              <Link href={baseHref} className="listing-reset">
                Clear all
              </Link>
            )}
            <button type="submit" className="listing-apply">
              Apply filters
            </button>
          </div>
        </div>
      </form>

      {unavailableSort && (
        <p className="listing-notice" role="status">
          Sorting by {unavailableSort.label.toLowerCase()} isn&apos;t available yet, because
          we don&apos;t track popularity. Showing the latest recipes instead.
        </p>
      )}

      {result === null ? (
        <p className="listing-state">
          We couldn&apos;t load recipes right now. Please try again later.
        </p>
      ) : recipes.length === 0 ? (
        <div className="listing-state">
          {filters.page > 1 ? (
            <>
              <p>There are no recipes on this page.</p>
              <Link href={buildListingHref(filters, 1, basePath)} className="listing-reset">
                Go to the first page
              </Link>
            </>
          ) : (
            <>
              <p>{emptyText}</p>
              {hasActiveFilters && (
                <Link href={baseHref} className="listing-reset">
                  Clear all filters
                </Link>
              )}
            </>
          )}
        </div>
      ) : (
        <>
          <p className="listing-count" role="status">
            Showing {firstShown}&ndash;{lastShown} of {total} {total === 1 ? "recipe" : "recipes"}
          </p>

          <ul className="recipe-grid">
            {recipes.map((recipe) => (
              <li key={recipe.id}>
                <RecipeCard recipe={recipe} />
              </li>
            ))}
          </ul>

          <Pagination
            currentPage={filters.page}
            totalPages={result.totalPages}
            getHref={(page) => buildListingHref(filters, page, basePath)}
          />
        </>
      )}
    </main>
  );
}
