export type FeaturedMedia = {
  source_url?: string;
  alt_text?: string;
};

// One embedded term (tag, category, ...) from _embedded["wp:term"].
export type RecipeTerm = {
  id: number;
  name: string;
  slug: string;
  taxonomy: string;
};
// A term from the /recipe-categories endpoint. `image_url` is added by the
// WordPress side and is null or missing when a category has no image.
export type RecipeCategory = {
  id: number;
  name: string;
  slug: string;
  image_url?: string | null;
};

export type RecipeCuisine = {
  id: number;
  name: string;
  slug: string;
};
export type RecipeIngredient = {
  quantity?: number | string;
  unit?: string;
  name?: string;
};
// Custom fields exposed by the recipe post type under `meta`.
export type RecipeMeta = {
  prep_time?: number | string;
  cook_time?: number | string;
  total_time?: number | string;
  calories?: number | string;
  protein?: number | string;
  carbohydrates?: number | string;
  fat?: number | string;
  fiber?: number | string;
  ingredients?: RecipeIngredient[];
};

export type Recipe = {
  id: number;
  date: string;
  slug: string;
  title: {
    rendered: string;
  };
  content: {
    rendered: string;
  };
  excerpt: {
    rendered: string;
  };
  featured_media: number;
  meta?: RecipeMeta;
  _embedded?: {
    "wp:featuredmedia"?: FeaturedMedia[];
    "wp:term"?: RecipeTerm[][];
  };
};
