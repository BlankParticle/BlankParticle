/** Solid stepped arrows keep the same weight as the pixel artwork, at any text size. */
export function PixelArrow({ external = false }: { external?: boolean }) {
  return <span aria-hidden="true" className={external ? "pixel-arrow external" : "pixel-arrow"} />;
}
