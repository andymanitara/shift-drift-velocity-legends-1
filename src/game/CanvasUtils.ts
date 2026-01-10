const imageCache = new Map<string, HTMLImageElement>();
/**
 * Loads an image from a source URL (or Data URI).
 * Returns a promise that resolves with the HTMLImageElement.
 * Caches the result for subsequent calls.
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  if (imageCache.has(src)) {
    return Promise.resolve(imageCache.get(src)!);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => {
      console.error("Failed to load image", src, err);
      reject(err);
    };
    img.src = src;
  });
}
/**
 * Creates a CanvasPattern from an image source.
 */
export async function createPattern(
  ctx: CanvasRenderingContext2D,
  src: string,
  repetition: 'repeat' | 'repeat-x' | 'repeat-y' | 'no-repeat' = 'repeat'
): Promise<CanvasPattern | null> {
  try {
    const img = await loadImage(src);
    return ctx.createPattern(img, repetition);
  } catch (e) {
    console.warn("Failed to create pattern", e);
    return null;
  }
}
/**
 * Generates a noise texture data URI for asphalt.
 * Updated for 2D Top-Down: Finer grain, less contrast to ensure markings are visible.
 */
export function getAsphaltTextureURI(): string {
  // Using a finer baseFrequency (0.9) and lower opacity (0.15) for a subtle texture
  return "data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' fill='%23222'/%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.15'/%3E%3C/svg%3E";
}