"use client";

import { useId, useRef, useState, type ReactNode } from "react";

type RecipeCarouselTrackProps = {
  label: string;
  children: ReactNode;
};

export default function RecipeCarouselTrack({
  label,
  children,
}: RecipeCarouselTrackProps) {
  const trackId = useId();
  const trackRef = useRef<HTMLUListElement>(null);
  const [isAtStart, setIsAtStart] = useState(true);

  function scrollByCard(direction: -1 | 1) {
    const track = trackRef.current;
    if (!track) return;

    const cardWidth =
      track.firstElementChild?.getBoundingClientRect().width ?? track.clientWidth;
    const gap = Number.parseFloat(window.getComputedStyle(track).columnGap) || 0;
    const behavior: ScrollBehavior = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
      ? "auto"
      : "smooth";

    track.scrollBy({ left: direction * (cardWidth + gap), behavior });
  }

  return (
    <div className="recipe-carousel" role="region" aria-label={`${label} recipes`}>
      {!isAtStart && (
        <button
          type="button"
          className="recipe-carousel__button recipe-carousel__button--prev"
          aria-label="Previous recipes"
          aria-controls={trackId}
          onClick={() => scrollByCard(-1)}
        >
          <span aria-hidden="true">&#8249;</span>
        </button>
      )}
      <button
        type="button"
        className="recipe-carousel__button recipe-carousel__button--next"
        aria-label="Next recipes"
        aria-controls={trackId}
        onClick={() => scrollByCard(1)}
      >
        <span aria-hidden="true">&#8250;</span>
      </button>
      <ul
        id={trackId}
        ref={trackRef}
        className="recipe-carousel__track"
        tabIndex={0}
        onScroll={(event) => {
          setIsAtStart(event.currentTarget.scrollLeft <= 1);
        }}
      >
        {children}
      </ul>
    </div>
  );
}
