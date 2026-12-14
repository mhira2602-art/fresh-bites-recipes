const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00A0",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201C",
  rdquo: "\u201D",
  ndash: "\u2013",
  mdash: "\u2014",
  hellip: "\u2026",
};

// Decodes the HTML entities WordPress puts in rendered text into plain text.
// Single pass, so "&amp;#8217;" becomes the literal text "&#8217;", not "’".
export function decodeEntities(input: string): string {
  return input.replace(
    /&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-zA-Z]+));/g,
    (match, dec?: string, hex?: string, name?: string) => {
      if (name) return NAMED_ENTITIES[name] ?? match;

      const codePoint = dec ? parseInt(dec, 10) : parseInt(hex as string, 16);
      if (codePoint > 0 && codePoint <= 0x10ffff) {
        try {
          return String.fromCodePoint(codePoint);
        } catch {
          return match;
        }
      }
      return match;
    }
  );
}

// WordPress excerpts and content are HTML (<p>…</p> plus entities). Strips the
// tags and decodes the entities so the result is safe to render as plain text.
export function toPlainText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}
