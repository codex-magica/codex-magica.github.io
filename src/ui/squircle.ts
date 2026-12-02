// Apple-style continuous ("squircle") corners on the app's main surfaces, where the browser can draw
// them natively (CSS `corner-shape`, Chromium 139+). There the corner becomes a squircle and its radius
// grows, so it keeps about the same visual size as the round one. Everywhere else (Safari, Firefox) the
// rule inside `@supports` is skipped and the element keeps exactly the radius it had before.
//
// Use as a layer style instead of `borderRadius`: `layerStyle="squircle9"` = `borderRadius="9px"` plus the
// squircle where supported. Only for ordinary rounded rectangles: a circle or a pill would turn into a
// rounded square.

const SCALE = 1.7;
const SIZES = [8, 9, 10, 11, 12] as const;

export const squircleLayerStyles = Object.fromEntries(
  SIZES.map((px) => [
    `squircle${px}`,
    {
      borderRadius: `${px}px`,
      "@supports (corner-shape: squircle)": { borderRadius: `${Math.round(px * SCALE)}px`, cornerShape: "squircle" },
    },
  ])
);
