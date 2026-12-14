"use client";

import { useState, type MouseEvent, type ReactNode } from "react";

type NavDropdownProps = {
  // The text on the menu button, e.g. "Cuisine".
  label: string;
  // The server-rendered <ul> of links that opens under the button.
  children: ReactNode;
};

export default function NavDropdown({ label, children }: NavDropdownProps) {
  // Set when a link inside the menu is clicked, so the menu closes even though
  // the pointer is still over it. Cleared when the pointer leaves or focus
  // comes back into the menu.
  const [dismissed, setDismissed] = useState(false);

  function handleClick(event: MouseEvent<HTMLLIElement>) {
    if (!(event.target instanceof Element) || !event.target.closest("a")) return;

    setDismissed(true);

    // The menu also stays open while it contains the focused link, so move
    // focus out of it.
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }

  return (
    <li
      className="nav-dropdown"
      data-dismissed={dismissed ? "true" : undefined}
      onClick={handleClick}
      onMouseLeave={() => setDismissed(false)}
      onFocus={() => setDismissed(false)}
    >
      {/* A button, not a link: there is no /cuisine page, only /cuisine/[slug]. */}
      <button type="button" className="nav-dropdown__trigger" aria-haspopup="true">
        {label}
      </button>
      {children}
    </li>
  );
}
