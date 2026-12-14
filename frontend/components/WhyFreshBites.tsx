const POINTS = [
  {
    title: "Ready in minutes",
    text: "Plenty of recipes that take under 20 minutes.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  },
  {
    title: "Fresh, simple ingredients",
    text: "Everyday food that doesn't need a special shop.",
    icon: (
      <>
        <path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14Z" />
        <path d="M5 19 13 11" />
      </>
    ),
  },
  {
    title: "Easy to follow",
    text: "Clear steps so cooking stays relaxed and fun.",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8.5 12.5 2.5 2.5 4.5-5" />
      </>
    ),
  },
];

export default function WhyFreshBites() {
  return (
    <section className="why" aria-label="Why Fresh Bites">
      <ul className="why__list">
        {POINTS.map((point) => (
          <li key={point.title} className="why__item">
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
                {point.icon}
              </svg>
            </span>
            <div>
              <h2 className="why__title">{point.title}</h2>
              <p className="why__text">{point.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
