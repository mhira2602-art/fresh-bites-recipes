import Link from "next/link";
import RecipeCard from "@/components/RecipeCard";
import RecipeCarouselTrack from "@/components/RecipeCarouselTrack";
import type { Recipe } from "@/types/recipe";

type RecipeCarouselProps = {
  label: string;
  recipes: Recipe[];
};

export default function RecipeCarousel({ label, recipes }: RecipeCarouselProps) {
  return (
    <RecipeCarouselTrack label={label}>
      {recipes.map((recipe) => (
        <li key={recipe.id} className="recipe-carousel__item">
          <RecipeCard recipe={recipe} variant="carousel" />
        </li>
      ))}
      <li className="recipe-carousel__item recipe-carousel__item--view-all">
        <Link className="recipe-carousel__view-all" href="/recipes">
          <span>View all recipes</span>
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </li>
    </RecipeCarouselTrack>
  );
}
