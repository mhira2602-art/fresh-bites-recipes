"use client";

import { useEffect, useState } from "react";

// How far down the page (in pixels) before the button appears.
const SHOW_AFTER_PX = 400;

// A round "back to top" button, fixed to the bottom-right corner. It only
// appears once the visitor has scrolled down.
export default function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    function update() {
      setIsVisible(window.scrollY > SHOW_AFTER_PX);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  function scrollToTop() {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }

  if (!isVisible) return null;

  return (
    <button type="button" className="back-to-top" aria-label="Back to top" onClick={scrollToTop}>
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
