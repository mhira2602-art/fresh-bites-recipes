"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import styles from "./auth-form.module.css";

type AuthMode = "login" | "register";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function byteLength(value: string) {
  return new TextEncoder().encode(value).length;
}

export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const formData = new FormData(event.currentTarget);
    const username = String(formData.get("username") ?? "");
    const password = String(formData.get("password") ?? "");
    const email = String(formData.get("email") ?? "");

    if (username.trim() === "") {
      setError(mode === "login" ? "Enter your username or email." : "Enter a username.");
      return;
    }

    const usernameLimit = mode === "login" ? 254 : 60;
    if (byteLength(username) > usernameLimit) {
      setError(
        mode === "login"
          ? "Username or email must be 254 bytes or fewer."
          : "Username must be 60 bytes or fewer.",
      );
      return;
    }

    if (password === "") {
      setError("Enter your password.");
      return;
    }

    if (byteLength(password) > 4096) {
      setError("Password must be 4096 bytes or fewer.");
      return;
    }

    if (mode === "register") {
      if (email.trim() === "" || byteLength(email) > 254) {
        setError("Enter an email address that is 254 bytes or fewer.");
        return;
      }

      if (Array.from(password).length < 12) {
        setError("Password must be at least 12 characters.");
        return;
      }
    }

    const payload =
      mode === "login"
        ? { username, password }
        : { username, email, password };

    setIsSubmitting(true);

    let response: Response;
    try {
      response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      setError("Could not reach the authentication service. Please try again.");
      setIsSubmitting(false);
      return;
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      setError("The authentication service returned an invalid response.");
      setIsSubmitting(false);
      return;
    }

    if (!response.ok) {
      setError(
        isRecord(result) && typeof result.message === "string"
          ? result.message
          : "Authentication failed. Please try again.",
      );
      setIsSubmitting(false);
      return;
    }

    if (mode === "register") {
      setMode("login");
      setSuccess("Your account was created successfully. You can now log in.");
    } else {
      window.location.assign("/dashboard");
    }
    setIsSubmitting(false);
  }

  const isRegistering = mode === "register";

  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="auth-title">
        <p className={styles.eyebrow}>Fresh Bites Recipes</p>
        <h1 id="auth-title" className={styles.title}>
          {isRegistering ? "Create your account" : "Welcome back"}
        </h1>
        <p className={styles.intro}>
          {isRegistering
            ? "Join us for fresh inspiration and recipes."
            : "Sign in to continue to your Fresh Bites account."}
        </p>

        <form className={styles.form} onSubmit={handleSubmit} key={mode}>
          <label className={styles.label} htmlFor="auth-username">
            {isRegistering ? "Username" : "Username or email"}
          </label>
          <input
            className={styles.input}
            id="auth-username"
            name="username"
            type="text"
            autoComplete="username"
            required
          />

          {isRegistering && (
            <>
              <label className={styles.label} htmlFor="auth-email">
                Email address
              </label>
              <input
                className={styles.input}
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            </>
          )}

          <label className={styles.label} htmlFor="auth-password">
            Password
          </label>
          <input
            className={styles.input}
            id="auth-password"
            name="password"
            type="password"
            autoComplete={isRegistering ? "new-password" : "current-password"}
            required
          />
          {isRegistering && (
            <p className={styles.hint}>Use at least 12 characters.</p>
          )}

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className={styles.success} role="status">
              {success}
            </p>
          )}

          <button className={styles.submit} type="submit" disabled={isSubmitting}>
            {isSubmitting
              ? "Please wait..."
              : isRegistering
                ? "Create account"
                : "Log in"}
          </button>
        </form>

        <div className={styles.switch}>
          {isRegistering ? "Already have an account?" : "New to Fresh Bites?"}{" "}
          <button
            className={styles.switchButton}
            type="button"
            onClick={() => switchMode(isRegistering ? "login" : "register")}
            disabled={isSubmitting}
          >
            {isRegistering ? "Log in" : "Register"}
          </button>
        </div>

        <Link className={styles.homeLink} href="/">
          Back to recipes
        </Link>
      </section>
    </main>
  );
}
