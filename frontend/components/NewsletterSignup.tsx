"use client";

import { useEffect, useState, type FormEvent } from "react";

type SubmissionStatus =
  | "idle"
  | "submitting"
  | "success"
  | "already_subscribed"
  | "error";

function isResponseWithMessage(
  value: unknown,
): value is { message: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "message" in value &&
    typeof value.message === "string"
  );
}

function isDuplicateResponse(
  value: unknown,
): value is { error: "already_subscribed"; message: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    value.error === "already_subscribed" &&
    isResponseWithMessage(value)
  );
}

export default function NewsletterSignup() {
  const [status, setStatus] = useState<SubmissionStatus>("idle");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (status !== "success" && status !== "already_subscribed") {
      return;
    }

    const timeout = window.setTimeout(() => {
      setMessage("");
      setStatus("idle");
    }, 5000);

    return () => window.clearTimeout(timeout);
  }, [status]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = formData.get("email");
    if (typeof email !== "string") {
      setStatus("error");
      setMessage("Enter a valid email address and try again.");
      return;
    }

    setStatus("submitting");
    setMessage("");

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result: unknown = await response.json().catch(() => null);

      if (isDuplicateResponse(result)) {
        form.reset();
        setStatus("already_subscribed");
        setMessage(result.message);
        return;
      }

      if (!response.ok) {
        throw new Error(
          isResponseWithMessage(result)
            ? result.message
            : "Unable to subscribe right now. Please try again.",
        );
      }

      setStatus("success");
      setMessage(
        isResponseWithMessage(result)
          ? result.message
          : "Thanks for subscribing!",
      );
      form.reset();
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to subscribe right now. Please try again.",
      );
    }
  }

  return (
    <section className="newsletter" aria-labelledby="newsletter-heading">
      <div className="newsletter__inner">
        <div className="newsletter__copy">
          <h2 id="newsletter-heading" className="newsletter__title">
            Fresh recipes, straight to your inbox
          </h2>
          <p className="newsletter__text">
            One easy, seasonal recipe a week. No spam, unsubscribe anytime.
          </p>
        </div>

        <form className="newsletter__form" onSubmit={handleSubmit}>
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            className="newsletter__input"
          />
          <button
            type="submit"
            className="newsletter__button"
            disabled={status === "submitting"}
          >
            {status === "submitting" ? "Subscribing..." : "Subscribe"}
          </button>

          <p
            className="newsletter__status"
            role={status === "error" ? "alert" : "status"}
            aria-live={status === "error" ? "assertive" : "polite"}
          >
            {message}
          </p>
        </form>
      </div>
    </section>
  );
}
