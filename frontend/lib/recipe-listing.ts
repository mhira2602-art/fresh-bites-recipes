export const RECIPES_PER_PAGE = 10;

// Quick recipes take under 20 minutes. This is the value sent to the existing
// total_time_max filter, so change it here if that filter's meaning changes.
export const QUICK_RECIPES_MAX_MINUTES = 19;
export const QUICK_FILTER_LABEL = "Quick recipes (under 20 minutes)";

const DEFAULT_SORT = "latest";
const DEFAULT_API_SORT = "orderby=date&order=desc";

export type SortValue = "latest" | "popular" | "trending" | "title-asc" | "title-desc";

// `apiQuery` is null when the sort can't be done yet. Popular and Trending need
// real popularity data (views or saves), which doesn't exist, so they are shown
// as unavailable instead of pretending to rank recipes.
export type SortOption = {
  value: SortValue;
  label: string;
  apiQuery: string | null;
};

export const SORT_OPTIONS: SortOption[] = [
  { value: "latest", label: "Latest", apiQuery: DEFAULT_API_SORT },
  { value: "popular", label: "Popular", apiQuery: null },
  { value: "trending", label: "Trending", apiQuery: null },
  { value: "title-asc", label: "Title A–Z", apiQuery: "orderby=title&order=asc" },
  { value: "title-desc", label: "Title Z–A", apiQuery: "orderby=title&order=desc" },
];

// Longest search keyword accepted, by both the header search box and the page.
export const MAX_SEARCH_LENGTH = 100;

export type ListingFilters = {
  category: string; // category slug, "" for all
  cuisine: string; // cuisine slug, "" for all
  quick: boolean;
  sort: SortValue;
  page: number;
  search: string; // keyword for WordPress's `search` parameter, "" for none
};

export type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

// The keyword from the `q` URL parameter on the search page: whitespace tidied
// and length limited. Returns "" when there is no usable keyword.
export function getSearchTerm(params: SearchParams): string {
  return firstValue(params.q).replace(/\s+/g, " ").trim().slice(0, MAX_SEARCH_LENGTH);
}

// Reads the page URL's query string. Unknown or unavailable sorts fall back to
// "latest"; an unavailable one is returned too so the page can explain it.
export function parseListingParams(params: SearchParams): {
  filters: ListingFilters;
  unavailableSort: SortOption | null;
} {
  const requestedSort = SORT_OPTIONS.find((option) => option.value === firstValue(params.sort));
  const unavailableSort = requestedSort && requestedSort.apiQuery === null ? requestedSort : null;
  const sort = requestedSort && requestedSort.apiQuery !== null ? requestedSort.value : DEFAULT_SORT;

  const pageNumber = Number.parseInt(firstValue(params.page), 10);

  return {
    filters: {
      category: firstValue(params.category),
      cuisine: firstValue(params.cuisine),
      quick: firstValue(params.quick) === "1",
      sort,
      page: Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1,
      // Only the search page sets a keyword (see getSearchTerm); other listings
      // ignore `q` in the URL.
      search: "",
    },
    unavailableSort,
  };
}

// The WordPress REST API filters custom taxonomies by term ID, not slug.
export function findTermId(terms: { id: number; slug: string }[], slug: string): number | undefined {
  if (slug === "") return undefined;
  return terms.find((term) => term.slug === slug)?.id;
}

// The query string for fetchRecipePage(). Sorting, filtering and paging are all
// done by WordPress, so only one page of recipes is ever fetched.
export function buildRecipeQuery(
  filters: ListingFilters,
  termIds: { category?: number; cuisine?: number }
): string {
  const sortOption = SORT_OPTIONS.find((option) => option.value === filters.sort);
  const params = new URLSearchParams(sortOption?.apiQuery ?? DEFAULT_API_SORT);

  params.set("per_page", String(RECIPES_PER_PAGE));
  params.set("page", String(filters.page));
  if (termIds.category) params.set("recipe-categories", String(termIds.category));
  if (termIds.cuisine) params.set("recipe-cuisines", String(termIds.cuisine));
  if (filters.quick) params.set("total_time_max", String(QUICK_RECIPES_MAX_MINUTES));
  if (filters.search) params.set("search", filters.search);

  return params.toString();
}

// A listing URL that keeps the current filters and sort and changes the page.
// `basePath` is "/recipes", a cuisine or category page such as "/cuisine/indian",
// or "/search".
export function buildListingHref(
  filters: ListingFilters,
  page: number,
  basePath = "/recipes"
): string {
  const params = new URLSearchParams();

  if (filters.search) params.set("q", filters.search);
  if (filters.category) params.set("category", filters.category);
  if (filters.cuisine) params.set("cuisine", filters.cuisine);
  if (filters.quick) params.set("quick", "1");
  if (filters.sort !== DEFAULT_SORT) params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));

  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
