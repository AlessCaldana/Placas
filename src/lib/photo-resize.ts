// Shrinks product photos in the browser before they are uploaded, so phone
// photos (often 3–12 MB) arrive as light files and never hit the hosting's
// upload limit. Only big photos are touched; small ones are sent as they are.

/** Longest side, in pixels, of a photo after shrinking (the site shows them at most ~1600px). */
export const PHOTO_MAX_SIDE = 2000;
/** Photos lighter than this and not larger than PHOTO_MAX_SIDE are sent unchanged. */
export const PHOTO_KEEP_BYTES = 900 * 1024;
/** Largest file accepted from the device, before shrinking. */
export const PHOTO_MAX_INPUT_BYTES = 30 * 1024 * 1024;
const JPEG_QUALITY = 0.85;

/** Size that fits `max` on the longest side, keeping the proportions (never enlarges). */
export function fitWithin(width: number, height: number, max = PHOTO_MAX_SIDE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= max || longest === 0) return { width, height };
  const ratio = max / longest;
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

/** Whether a photo needs shrinking. */
export function needsShrinking(bytes: number, width: number, height: number): boolean {
  return bytes > PHOTO_KEEP_BYTES || Math.max(width, height) > PHOTO_MAX_SIDE;
}

/** File name with the extension of the new type ("IMG_1234.png" → "IMG_1234.jpg"). */
export function renameFor(name: string, type: string): string {
  const extension = type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const base = name.replace(/\.[^./\\]+$/, "") || "foto";
  return `${base}.${extension}`;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("photo_unreadable"));
    };
    image.src = url;
  });
}

/** True when the PNG has at least one pixel that is not fully opaque. */
function hasTransparency(context: CanvasRenderingContext2D, width: number, height: number): boolean {
  const { data } = context.getImageData(0, 0, width, height);
  for (let index = 3; index < data.length; index += 4) if (data[index] < 255) return true;
  return false;
}

/**
 * Returns the photo ready to upload: the same file when it is already light,
 * otherwise a smaller copy (JPEG; PNG only when it has transparency). The
 * browser applies the camera's rotation when it draws the photo, so the copy
 * keeps the right orientation. If anything fails, the original file is returned.
 */
export async function shrinkPhoto(file: File): Promise<File> {
  try {
    const image = await loadImage(file);
    if (!needsShrinking(file.size, image.naturalWidth, image.naturalHeight)) return file;
    const size = fitWithin(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, size.width, size.height);
    const keepPng = file.type === "image/png" && hasTransparency(context, size.width, size.height);
    if (!keepPng) {
      // JPEG has no transparency: put the photo on white instead of black.
      context.globalCompositeOperation = "destination-over";
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, size.width, size.height);
    }
    const type = keepPng ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, JPEG_QUALITY));
    // Keep the original when the copy is not lighter (already well compressed).
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], renameFor(file.name, type), { type, lastModified: file.lastModified });
  } catch {
    return file;
  }
}
