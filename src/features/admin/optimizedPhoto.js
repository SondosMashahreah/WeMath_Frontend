// Opt-in only. Preserve the original for unsupported codecs, small files and failed conversions.
export async function optimizedPhoto(file) {
  if (file.type !== 'image/jpeg' || file.size < 200_000 || !globalThis.createImageBitmap) return file;
  let image, canvas;
  try {
    image = await createImageBitmap(file);
    const scale = Math.min(1, 2560 / Math.max(image.width, image.height));
    canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.9));
    if (blob?.type !== 'image/webp' || !blob.size || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.jpe?g$/i, '') + '.webp', {type: blob.type});
  } catch {
    return file;
  } finally {
    image?.close();
    if (canvas) canvas.width = canvas.height = 0;
  }
}
