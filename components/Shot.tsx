/** A close-up of the console, in the page's theme. The hidden one is never downloaded. Made by tools/product-shots. */
export default function Shot({ name, w, h, alt }: { name: string; w: number; h: number; alt: string }) {
  return (
    <>
      <img className="shot on-light" src={`/shots/${name}-light.webp`} width={w} height={h} alt={alt} loading="lazy" decoding="async" />
      <img className="shot on-dark" src={`/shots/${name}-dark.webp`} width={w} height={h} alt={alt} loading="lazy" decoding="async" />
    </>
  );
}
