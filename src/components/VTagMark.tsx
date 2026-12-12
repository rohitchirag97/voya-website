// The V tag as the app draws it: a circle in the type's colour with a white V (thick-thin strokes, like a display serif).
// Same shapes as the app's components/VTag.tsx.
export const V_GLYPH = "M6 6.6h3.9l2.5 7.1 3.2-7.1H18l-5 11h-1.9L6 6.6Z";

export function VTagMark({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx={12} cy={12} r={12} fill={color} />
      <path d={V_GLYPH} fill="#fff" />
    </svg>
  );
}
