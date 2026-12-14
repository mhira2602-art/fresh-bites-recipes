"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { ReactNode } from "react";

const MESSAGE_DURATION_MS = 3000;

type SaveRecipeButtonProps = {
  recipeId: number;
  className: string;
  recipeTitle: string;
  children?: ReactNode;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function SaveRecipeButton({
  recipeId,
  className,
  recipeTitle,
  children = "Save recipe",
}: SaveRecipeButtonProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [message, setMessage] = useState("");
  const [needsLogin, setNeedsLogin] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  function showFeedback(nextMessage: string, requiresLogin = false) {
    window.clearTimeout(timerRef.current);
    setMessage(nextMessage);
    setNeedsLogin(requiresLogin);
    timerRef.current = window.setTimeout(() => {
      setMessage("");
      setNeedsLogin(false);
    }, MESSAGE_DURATION_MS);
  }

  async function saveRecipe() {
    if (isSaved) {
      showFeedback("Your recipe has already been saved.");
      return;
    }

    window.clearTimeout(timerRef.current);
    setMessage("");
    setNeedsLogin(false);
    setIsSaving(true);

    let response: Response;
    try {
      response = await fetch("/api/auth/saved-recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipe_id: recipeId }),
      });
    } catch {
      showFeedback("Couldn't save this recipe. Please try again.");
      setIsSaving(false);
      return;
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      showFeedback("The saved recipes service returned an invalid response.");
      setIsSaving(false);
      return;
    }

    if (response.status === 401) {
      showFeedback("", true);
      setIsSaving(false);
      return;
    }

    if (!response.ok || !isRecord(result) || result.saved !== true) {
      showFeedback(
        isRecord(result) && typeof result.message === "string"
          ? result.message
          : "Couldn't save this recipe. Please try again.",
      );
      setIsSaving(false);
      return;
    }

    setIsSaved(true);
    showFeedback("Your recipe has been saved.");
    setIsSaving(false);
  }

  return (
    <div className="save-recipe">
      <button
        type="button"
        className={className}
        onClick={saveRecipe}
        disabled={isSaving}
        aria-label={`Save ${recipeTitle}`}
        aria-busy={isSaving}
      >
        {children}
      </button>
      {(message || needsLogin) && (
        <span className="save-recipe__feedback" role="status">
          {needsLogin ? (
            <>
              Please <Link href="/login">log in</Link> to save this recipe.
            </>
          ) : (
            message
          )}
        </span>
      )}
    </div>
  );
}
