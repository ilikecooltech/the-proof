// ✓ and ▲ as inline SVG (v4 C8 / §8). Google Fonts' latin subset has neither
// U+2713 nor U+25B2, so as text they came from whatever fallback font the
// phone had, at a different weight and baseline on Android and iOS. These are
// the most important glyphs in the product, so they are drawn, not typed.
//
// Always aria-hidden: the words next to them (and the chip's sr-only sentence)
// carry the meaning. currentColor, so the chip decides the colour and
// forced-colors mode still works.

const PATHS = {
  // check: 1.5px stroke on an 8-unit box
  check: <path d="M1.2 4.3 3.2 6.3 6.8 1.9" fill="none" stroke="currentColor"
    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />,
  // triangle: solid, point up
  triangle: <path d="M4 .9 7.4 7H.6Z" fill="currentColor" />,
};

export function Glyph({ kind, className = "" }) {
  return (
    <svg className={`glyph${className ? " " + className : ""}`} viewBox="0 0 8 8"
      width="8" height="8" aria-hidden="true" focusable="false">
      {PATHS[kind]}
    </svg>
  );
}

// Renders a label whose first character is ✓ or ▲ with that character drawn
// as a Glyph. The string itself is unchanged, so copy and tests are too.
export function GlyphText({ text }) {
  if (typeof text !== "string") return text;
  const kind = text.startsWith("✓") ? "check" : text.startsWith("▲") ? "triangle" : null;
  if (!kind) return text;
  return <><Glyph kind={kind} />{text.slice(1).replace(/^ /, "")}</>;
}
