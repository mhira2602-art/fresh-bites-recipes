"use client";

import { useEffect, useRef, useState } from "react";
import SaveRecipeButton from "@/components/SaveRecipeButton";

type RecipeActionsProps = {
  recipeId: number;
  title: string;
};

const MESSAGE_DURATION_MS = 3000;

// Copies text with the Clipboard API, or with a temporary textarea where that API
// isn't available (for example on a page served over plain http). Returns
// whether the copy worked.
async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the textarea method below.
  }

  const previouslyFocused = document.activeElement as HTMLElement | null;
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);

  try {
    textarea.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    document.body.removeChild(textarea);
    previouslyFocused?.focus();
  }
}

export default function RecipeActions({ recipeId, title }: RecipeActionsProps) {
  const [shareMessage, setShareMessage] = useState("");
  const timerRef = useRef<number | undefined>(undefined);

  // Stop a pending "hide message" timer if the page is left.
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  function showMessage(message: string) {
    window.clearTimeout(timerRef.current);
    setShareMessage(message);
    timerRef.current = window.setTimeout(() => setShareMessage(""), MESSAGE_DURATION_MS);
  }

  async function copyLink(url: string) {
    const copied = await copyToClipboard(url);
    showMessage(
      copied ? "Link copied to clipboard." : "Couldn't copy the link. Copy it from the address bar."
    );
  }

  async function handleShare() {
    // The page's own address, without any query string or #fragment.
    const url = `${window.location.origin}${window.location.pathname}`;

    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: `Check out this recipe: ${title}`, url });
        showMessage("Recipe shared.");
        return;
      } catch (error) {
        // Closing the share sheet is not an error.
        if (error instanceof DOMException && error.name === "AbortError") return;
        // Any other failure: fall back to copying the link.
      }
    }

    await copyLink(url);
  }

  return (
    <div className="recipe-actions">
      <SaveRecipeButton
        recipeId={recipeId}
        className="recipe-action recipe-action--primary"
        recipeTitle={title}
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z" />
        </svg>
        Save recipe
      </SaveRecipeButton>

      <button type="button" className="recipe-action" onClick={handleShare}>
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
        </svg>
        Share
      </button>

      <p className="recipe-actions__status" role="status">
        {shareMessage}
      </p>
    </div>
  );
}
