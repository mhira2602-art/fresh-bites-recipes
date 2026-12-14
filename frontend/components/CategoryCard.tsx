import Image from "next/image";
import Link from "next/link";
import type { CategoryCardData } from "@/lib/categories";

type CategoryCardProps = {
  category: CategoryCardData;
  // The Next.js Image `sizes` hint, which depends on where the card is used.
  sizes: string;
};

export default function CategoryCard({ category, sizes }: CategoryCardProps) {
  return (
    <Link href={`/category/${category.slug}`} className="category-card">
      <div className="category-card__media">
        {category.imageUrl ? (
          <Image
            src={category.imageUrl}
            alt=""
            fill
            sizes={sizes}
            className="category-card__image"
          />
        ) : (
          <span className="category-card__placeholder" aria-hidden="true">
            {category.name.charAt(0)}
          </span>
        )}
      </div>
      <span className="category-card__name">{category.name}</span>
    </Link>
  );
}
