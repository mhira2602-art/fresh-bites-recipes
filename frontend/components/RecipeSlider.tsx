"use client";

import {
  Children,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

function subscribeToMotionPreference(onChange: () => void) {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}

function getMotionPreference() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

type RecipeSliderProps = {
  // Accessible name for the slider, e.g. "Featured recipes".
  label: string;
  // Expects <li className="hero-slide"> elements.
  children: ReactNode;
};

export default function RecipeSlider({ label, children }: RecipeSliderProps) {
  const trackId = useId();
  const trackRef = useRef<HTMLUListElement>(null);
  const pointerInteractionRef = useRef(false);
  const hasMultipleSlides = Children.count(children) > 1;
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const prefersReducedMotion = useSyncExternalStore(
    subscribeToMotionPreference,
    getMotionPreference,
    () => false
  );

  const goToSlide = useCallback((direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;

    const behavior: ScrollBehavior = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
      ? "auto"
      : "smooth";
    const maxScroll = track.scrollWidth - track.clientWidth;

    // Wrap around at either end; otherwise move by exactly one slide.
    if (direction === 1 && track.scrollLeft >= maxScroll - 1) {
      track.scrollTo({ left: 0, behavior });
    } else if (direction === -1 && track.scrollLeft <= 1) {
      track.scrollTo({ left: maxScroll, behavior });
    } else {
      track.scrollBy({ left: direction * track.clientWidth, behavior });
    }
  }, []);

  useEffect(() => {
    if (
      !hasMultipleSlides ||
      isHovered ||
      isFocused ||
      prefersReducedMotion
    ) {
      return;
    }

    const intervalId = window.setInterval(() => goToSlide(1), 5000);
    return () => window.clearInterval(intervalId);
  }, [
    goToSlide,
    hasMultipleSlides,
    isFocused,
    isHovered,
    prefersReducedMotion,
  ]);

  return (
    <div
      className="hero-slider"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onPointerDown={() => {
        pointerInteractionRef.current = true;
      }}
      onPointerUp={() => {
        pointerInteractionRef.current = false;
      }}
      onPointerCancel={() => {
        pointerInteractionRef.current = false;
      }}
      onFocus={() => {
        if (!pointerInteractionRef.current) setIsFocused(true);
      }}
      onBlur={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setIsFocused(false);
        }
      }}
    >
      <ul id={trackId} ref={trackRef} className="hero-slider__track">
        {children}
      </ul>

      {hasMultipleSlides && (
        <>
          <button
            type="button"
            className="hero-slider__button hero-slider__button--prev"
            aria-label="Previous recipe"
            aria-controls={trackId}
            onClick={() => goToSlide(-1)}
          >
            <span aria-hidden="true">&#8249;</span>
          </button>
          <button
            type="button"
            className="hero-slider__button hero-slider__button--next"
            aria-label="Next recipe"
            aria-controls={trackId}
            onClick={() => goToSlide(1)}
          >
            <span aria-hidden="true">&#8250;</span>
          </button>
        </>
      )}
    </div>
  );
}
