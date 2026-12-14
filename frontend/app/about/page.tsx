import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Us | Fresh Bites Recipes",
  description:
    "Fresh Bites Recipes is a home for easy, delicious and practical recipes for everyday cooking.",
};

type Feature = {
  title: string;
  text: string;
  // SVG shapes drawn inside a 24x24 icon.
  icon: ReactNode;
};

const FEATURES: Feature[] = [
  {
    title: "Recipes for every meal",
    text: "Browse breakfast, lunch, dinner and snack ideas, organised by category so the right dish is easy to find.",
    icon: <path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 1.5-3 4-3 7h3v11" />,
  },
  {
    title: "Cuisines from around the world",
    text: "Explore dishes by cuisine, from familiar favourites to flavours you've been curious to try.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
      </>
    ),
  },
  {
    title: "Quick recipes",
    text: "Short on time? Filter for recipes that take under 20 minutes from start to finish.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  {
    title: "Clear recipe details",
    text: "Every recipe lays out its ingredients, step-by-step instructions and cooking times, with nutrition information where it's available.",
    icon: (
      <>
        <path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z" />
        <path d="M9 9h6M9 13h6" />
      </>
    ),
  },
];

const PILLARS = [
  {
    title: "Easy",
    text: "Simple ingredient lists and numbered steps keep things relaxed, even if you're new to the kitchen.",
  },
  {
    title: "Delicious",
    text: "We love food with real flavour: fresh ingredients, balanced dishes and meals worth sitting down to.",
  },
  {
    title: "Practical",
    text: "Everyday ingredients, clear cooking times and quick options mean recipes fit into busy, real-life schedules.",
  },
];

export default function AboutPage() {
  return (
    <main className="about">
      <section className="about-section about-section--intro" aria-labelledby="about-heading">
        <nav aria-label="Breadcrumb" className="recipe-breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">About Us</span>
        </nav>

        <div className="about-intro">
          <p className="about-eyebrow">About us</p>
          <h1 id="about-heading" className="about-title">
            Welcome to Fresh Bites Recipes
          </h1>
          <p className="about-lead">
            Fresh Bites Recipes is a home for simple, fresh food made for everyday life. Whether
            you&apos;re planning a slow weekend breakfast or need dinner on the table fast,
            we&apos;re here to make cooking feel easier and more enjoyable.
          </p>
          <p className="about-text">
            We built this site to bring good recipes together in one friendly place: clear to
            read, quick to browse and easy to cook from.
          </p>
        </div>
      </section>

      <section
        className="about-section about-section--band about-section--cream"
        aria-labelledby="find-heading"
      >
        <div className="home-section__header">
          <h2 id="find-heading" className="home-section__title">
            What you&apos;ll find here
          </h2>
          <p className="home-section__subtitle">
            Everything you need to pick a recipe and get cooking.
          </p>
        </div>

        <ul className="about-features">
          {FEATURES.map((feature) => (
            <li key={feature.title} className="about-feature">
              <span className="why__icon" aria-hidden="true">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {feature.icon}
                </svg>
              </span>
              <div>
                <h3 className="why__title">{feature.title}</h3>
                <p className="why__text">{feature.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="about-section about-section--band about-section--sage"
        aria-labelledby="focus-heading"
      >
        <div className="home-section__header">
          <h2 id="focus-heading" className="home-section__title">
            Easy, delicious and practical
          </h2>
          <p className="home-section__subtitle">
            Three ideas shape every recipe on Fresh Bites.
          </p>
        </div>

        <ul className="about-pillars">
          {PILLARS.map((pillar) => (
            <li key={pillar.title} className="recipe-card-panel">
              <h3 className="recipe-panel__title">{pillar.title}</h3>
              <p className="about-card-text">{pillar.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="about-section about-closing" aria-labelledby="closing-heading">
        <h2 id="closing-heading" className="home-section__title">
          Ready to start cooking?
        </h2>
        <p className="about-closing__text">
          Pick a category, try a new cuisine or find something quick for tonight. Your next
          favourite recipe is waiting.
        </p>

        <div className="about-actions">
          <Link href="/recipes" className="recipe-action recipe-action--primary">
            Browse all recipes
          </Link>
          <Link href="/recipes?quick=1" className="recipe-action">
            See quick recipes
          </Link>
        </div>
      </section>
    </main>
  );
}
