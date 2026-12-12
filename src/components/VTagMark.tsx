// The V tag as the app draws it: a shield in the type's colour with a white V (thick-thin strokes, like a display serif).
// Same shapes as the app's components/VTag.tsx.
export const SHIELD = "M12 1.5 21 5v6.2c0 5.4-3.8 9.9-9 11.3-5.2-1.4-9-5.9-9-11.3V5l9-3.5Z";
export const V_GLYPH = "M6 6.6h3.9l2.5 7.1 3.2-7.1H18l-5 11h-1.9L6 6.6Z";

export function VTagMark({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d={SHIELD} fill={color} />
      <path d={V_GLYPH} fill="#fff" />
    </svg>
  );
}
