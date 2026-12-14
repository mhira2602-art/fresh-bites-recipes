"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { decodeEntities } from "@/lib/text";
import styles from "./dashboard.module.css";

type Profile = {
  id: number;
  username: string;
  email: string;
  display_name: string;
};

type SavedRecipe = {
  id: number;
  slug: string;
  title: string;
};

type DashboardSection = "welcome" | "profile" | "delete" | "saved";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isProfile(value: unknown): value is Profile {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.username === "string" &&
    typeof value.email === "string" &&
    typeof value.display_name === "string"
  );
}

function isSavedRecipe(value: unknown): value is SavedRecipe {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isSafeInteger(value.id) &&
    typeof value.slug === "string" &&
    typeof value.title === "string"
  );
}

function byteLength(value: string) {
  return new TextEncoder().encode(value).length;
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [activeSection, setActiveSection] = useState<DashboardSection>("welcome");
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingSaved, setIsLoadingSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (response.status === 401) {
          window.location.replace("/login");
          return;
        }

        const result: unknown = await response.json();
        if (!response.ok || !isRecord(result) || !isProfile(result.user)) {
          throw new Error("Unable to load your profile.");
        }

        if (active) {
          setProfile(result.user);
        }
      } catch {
        if (active) {
          setError("We couldn't load your profile. Please try again.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  async function loadSavedRecipes() {
    setError("");
    setMessage("");
    setIsLoadingSaved(true);

    let response: Response;
    try {
      response = await fetch("/api/auth/saved-recipes", { cache: "no-store" });
    } catch {
      setError("Couldn't load your saved recipes. Please try again.");
      setIsLoadingSaved(false);
      return;
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      setError("The saved recipes service returned an invalid response.");
      setIsLoadingSaved(false);
      return;
    }

    if (response.status === 401) {
      window.location.replace("/login");
      setIsLoadingSaved(false);
      return;
    }

    if (
      !response.ok ||
      !isRecord(result) ||
      !Array.isArray(result.recipes) ||
      !result.recipes.every(isSavedRecipe)
    ) {
      setError(
        isRecord(result) && typeof result.message === "string"
          ? result.message
          : "Couldn't load your saved recipes. Please try again.",
      );
      setIsLoadingSaved(false);
      return;
    }

    setSavedRecipes(result.recipes);
    setIsLoadingSaved(false);
  }

  async function openSection(section: DashboardSection) {
    setActiveSection(section);
    setError("");
    setMessage("");
    if (section === "saved") {
      await loadSavedRecipes();
    }
  }

  async function handleProfileUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;

    setError("");
    setMessage("");

    if (profile.display_name.trim() === "" || byteLength(profile.display_name) > 250) {
      setError("Display name must be between 1 and 250 bytes.");
      return;
    }

    if (profile.email.trim() === "" || byteLength(profile.email) > 254) {
      setError("Enter an email address that is 254 bytes or fewer.");
      return;
    }

    setIsSaving(true);
    let response: Response;
    try {
      response = await fetch("/api/auth/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: profile.display_name,
          email: profile.email,
        }),
      });
    } catch {
      setError("Could not reach the profile service. Please try again.");
      setIsSaving(false);
      return;
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      setError("The profile service returned an invalid response.");
      setIsSaving(false);
      return;
    }

    if (response.status === 401) {
      window.location.replace("/login");
      setIsSaving(false);
      return;
    }

    if (!response.ok || !isRecord(result) || !isProfile(result.user)) {
      setError(
        isRecord(result) && typeof result.message === "string"
          ? result.message
          : "Unable to update your profile.",
      );
      setIsSaving(false);
      return;
    }

    setProfile(result.user);
    setMessage("Your profile has been updated.");
    setIsSaving(false);
  }

  async function handleDeleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!window.confirm("This permanently deletes your account and cannot be undone. Continue?")) {
      return;
    }

    setIsDeleting(true);
    let response: Response;
    try {
      response = await fetch("/api/auth/me", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password: deletePassword }),
      });
    } catch {
      setError("Could not reach the account service. Please try again.");
      setIsDeleting(false);
      return;
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      setError("The account service returned an invalid response.");
      setIsDeleting(false);
      return;
    }

    if (!response.ok || !isRecord(result) || result.deleted !== true) {
      setError(
        isRecord(result) && typeof result.message === "string"
          ? result.message
          : "Unable to delete your account.",
      );
      setIsDeleting(false);
      return;
    }

    window.location.replace("/login");
  }

  async function handleRemoveSavedRecipe(recipeId: number) {
    setError("");
    setMessage("");

    let response: Response;
    try {
      response = await fetch("/api/auth/saved-recipes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipe_id: recipeId }),
      });
    } catch {
      setError("Couldn't remove this recipe. Please try again.");
      return;
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      setError("The saved recipes service returned an invalid response.");
      return;
    }

    if (response.status === 401) {
      window.location.replace("/login");
      return;
    }

    if (!response.ok || !isRecord(result) || result.saved !== true) {
      setError(
        isRecord(result) && typeof result.message === "string"
          ? result.message
          : "Couldn't remove this recipe. Please try again.",
      );
      return;
    }

    setSavedRecipes((current) => current.filter((recipe) => recipe.id !== recipeId));
    setMessage("Recipe removed from your saved recipes.");
  }

  async function handleLogout() {
    setError("");
    setIsLoggingOut(true);

    let response: Response;
    try {
      response = await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      setError("Could not reach the logout service. Please try again.");
      setIsLoggingOut(false);
      return;
    }

    if (!response.ok) {
      let result: unknown;
      try {
        result = await response.json();
      } catch {
        result = null;
      }
      setError(
        isRecord(result) && typeof result.message === "string"
          ? result.message
          : "Unable to log out. Please try again.",
      );
      setIsLoggingOut(false);
      return;
    }

    window.location.replace("/login");
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <p className={styles.eyebrow}>Fresh Bites Recipes</p>
        <h1 className={styles.title}>Your dashboard</h1>

        {isLoading ? (
          <p className={styles.notice} role="status">Loading your profile...</p>
        ) : error && !profile ? (
          <p className={styles.error} role="alert">{error}</p>
        ) : profile ? (
          <div className={styles.layout}>
            <nav className={styles.sidebar} aria-label="Dashboard">
              <button
                type="button"
                className={styles.navButton}
                aria-current={activeSection === "profile" ? "page" : undefined}
                onClick={() => void openSection("profile")}
              >
                Profile
              </button>
              <button
                type="button"
                className={styles.navButton}
                aria-current={activeSection === "delete" ? "page" : undefined}
                onClick={() => void openSection("delete")}
              >
                Delete account
              </button>
              <button
                type="button"
                className={styles.navButton}
                aria-current={activeSection === "saved" ? "page" : undefined}
                onClick={() => void openSection("saved")}
              >
                Saved recipes
              </button>
              <button
                className={styles.logout}
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? "Logging out..." : "Log out"}
              </button>
            </nav>

            <section className={styles.panel} aria-live="polite">
              {activeSection === "welcome" && (
                <>
                  <h2 className={styles.sectionTitle}>
                    Welcome {profile.display_name || profile.username},
                  </h2>
                  <p className={styles.welcomeText}>
                    Your kitchen inspiration starts here. Save recipes you love and
                    they will be waiting for you whenever you are ready to cook.
                  </p>
                  <Link className={styles.browseLink} href="/recipes">
                    Explore recipes
                  </Link>
                </>
              )}

              {activeSection === "profile" && (
                <>
                  <h2 className={styles.sectionTitle}>Your profile</h2>
                  <p className={styles.username}>
                    Username <strong>{profile.username}</strong>
                  </p>
                  <form className={styles.form} onSubmit={handleProfileUpdate}>
                    <label className={styles.label} htmlFor="profile-display-name">
                      Display name
                    </label>
                    <input
                      className={styles.input}
                      id="profile-display-name"
                      name="display_name"
                      value={profile.display_name}
                      onChange={(event) =>
                        setProfile({ ...profile, display_name: event.target.value })
                      }
                      required
                    />

                    <label className={styles.label} htmlFor="profile-email">
                      Email address
                    </label>
                    <input
                      className={styles.input}
                      id="profile-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={profile.email}
                      onChange={(event) =>
                        setProfile({ ...profile, email: event.target.value })
                      }
                      required
                    />

                    {error && <p className={styles.error} role="alert">{error}</p>}
                    {message && <p className={styles.success} role="status">{message}</p>}
                    <button className={styles.primaryButton} type="submit" disabled={isSaving}>
                      {isSaving ? "Saving..." : "Update profile"}
                    </button>
                  </form>
                </>
              )}

              {activeSection === "delete" && (
                <>
                  <h2 className={styles.sectionTitle}>Delete account</h2>
                  <p className={styles.warning}>
                    Deleting your account is permanent. Your account and saved recipes
                    will be removed and cannot be recovered.
                  </p>
                  <form className={styles.form} onSubmit={handleDeleteAccount}>
                    <label className={styles.label} htmlFor="delete-password">
                      Confirm your current password
                    </label>
                    <input
                      className={styles.input}
                      id="delete-password"
                      type="password"
                      autoComplete="current-password"
                      value={deletePassword}
                      onChange={(event) => setDeletePassword(event.target.value)}
                      required
                    />
                    {error && <p className={styles.error} role="alert">{error}</p>}
                    <button className={styles.dangerButton} type="submit" disabled={isDeleting}>
                      {isDeleting ? "Deleting account..." : "Permanently delete account"}
                    </button>
                  </form>
                </>
              )}

              {activeSection === "saved" && (
                <>
                  <h2 className={styles.sectionTitle}>Saved recipes</h2>
                  {isLoadingSaved ? (
                    <p className={styles.notice} role="status">Loading your saved recipes...</p>
                  ) : error ? (
                    <p className={styles.error} role="alert">{error}</p>
                  ) : savedRecipes.length === 0 ? (
                    <p className={styles.placeholder}>
                      You haven&apos;t saved any recipes yet. Browse recipes and tap Save to
                      keep your favorites here.
                    </p>
                  ) : (
                    <ul className={styles.recipeList}>
                      {savedRecipes.map((recipe) => (
                        <li className={styles.recipeItem} key={recipe.id}>
                          <Link href={`/recipes/${recipe.slug}`}>
                            {decodeEntities(recipe.title)}
                          </Link>
                          <button
                            type="button"
                            className={styles.removeButton}
                            onClick={() => void handleRemoveSavedRecipe(recipe.id)}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {message && <p className={styles.success} role="status">{message}</p>}
                </>
              )}
            </section>
          </div>
        ) : (
          <p className={styles.error} role="alert">
            Your profile is unavailable. Please sign in again.
          </p>
        )}
      </div>
    </main>
  );
}
