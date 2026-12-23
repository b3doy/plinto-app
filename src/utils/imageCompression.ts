export interface CompressedImageResult {
  dataUrl: string;
  originalSizeKB: number;
  compressedSizeKB: number;
  width: number;
  height: number;
  qualityUsed: number;
}

/**
 * Compresses an image File on the client side using HTML5 Canvas.
 * Targets roughly 150–300 KB JPEG output so IndexedDB storage and mobile uploads
 * stay fast and remain within zero/low-cost hosting tiers.
 */
export async function compressImageClientSide(
  file: File,
  options?: {
    maxDimension?: number;
    targetMaxKB?: number;
    initialQuality?: number;
  }
): Promise<CompressedImageResult> {
  const maxDimension = options?.maxDimension ?? 1280;
  const targetMaxKB = options?.targetMaxKB ?? 280;
  const initialQuality = options?.initialQuality ?? 0.8;

  const originalSizeKB = Math.max(1, Math.round(file.size / 1024));

  const img = await loadImageFromFile(file);
  let targetW = img.naturalWidth;
  let targetH = img.naturalHeight;

  if (targetW > maxDimension || targetH > maxDimension) {
    const ratio = Math.min(maxDimension / targetW, maxDimension / targetH);
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context tidak tersedia.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let quality = initialQuality;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  let sizeKB = estimateDataUrlSizeKB(dataUrl);

  // Step down JPEG quality iteratively until under targetMaxKB or minimum quality reached
  while (sizeKB > targetMaxKB && quality > 0.35) {
    quality = Number((quality - 0.1).toFixed(2));
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    sizeKB = estimateDataUrlSizeKB(dataUrl);
  }

  // If still above target, scale dimensions down slightly once more
  if (sizeKB > targetMaxKB && (targetW > 880 || targetH > 880)) {
    const scaleDown = 0.72;
    canvas.width = Math.round(targetW * scaleDown);
    canvas.height = Math.round(targetH * scaleDown);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL('image/jpeg', Math.max(0.55, quality));
    sizeKB = estimateDataUrlSizeKB(dataUrl);
    targetW = canvas.width;
    targetH = canvas.height;
  }

  return {
    dataUrl,
    originalSizeKB,
    compressedSizeKB: sizeKB,
    width: targetW,
    height: targetH,
    qualityUsed: quality,
  };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal membaca berkas gambar.'));
    };
    img.src = url;
  });
}

function estimateDataUrlSizeKB(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] ?? '';
  const byteLength = Math.ceil((base64.length * 3) / 4);
  return Math.max(1, Math.round(byteLength / 1024));
}
