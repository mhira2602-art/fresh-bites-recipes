"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { MAX_SEARCH_LENGTH } from "@/lib/recipe-listing";

// The header's search button. Clicking it opens a compact search panel on the
// right side of the screen; typing a keyword and pressing Enter goes to
// /search?q=keyword.
export default function HeaderSearch({ children }: { children?: ReactNode }) {
  const router = useRouter();
  const id = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  function close() {
    setIsOpen(false);
    buttonRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const keyword = (inputRef.current?.value ?? "").replace(/\s+/g, " ").trim();
    if (keyword === "") return;

    setIsOpen(false);
    router.push(`/search?q=${encodeURIComponent(keyword)}`);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      close();
      return;
    }

    // Keep Tab inside the panel while it is open.
    if (event.key === "Tab") {
      const focusable = panelRef.current?.querySelectorAll<HTMLElement>("input, button");
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Search recipes"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => (isOpen ? close() : setIsOpen(true))}
      >
        {children ?? (
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        )}
      </button>

      {/* Rendered into <body> so the header's styles and stacking don't affect it. */}
      {isOpen &&
        createPortal(
          <div className="search-drawer" onKeyDown={handleKeyDown}>
            <div className="search-drawer__backdrop" onClick={close} aria-hidden="true" />

            <div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${id}-title`}
              className="search-drawer__panel"
            >
              <div className="search-drawer__top">
                <h2 id={`${id}-title`} className="search-drawer__title">
                  Search recipes
                </h2>
                <button
                  type="button"
                  className="search-drawer__close"
                  aria-label="Close search"
                  onClick={close}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>

              <form role="search" onSubmit={handleSubmit}>
                <label htmlFor={`${id}-input`} className="search-drawer__label">
                  Keyword
                </label>
                <input
                  ref={inputRef}
                  id={`${id}-input`}
                  type="search"
                  name="q"
                  className="search-drawer__input"
                  placeholder="e.g. pasta, chicken"
                  maxLength={MAX_SEARCH_LENGTH}
                  autoComplete="off"
                  enterKeyHint="search"
                />
                <p className="search-drawer__hint">Press Enter to search</p>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
