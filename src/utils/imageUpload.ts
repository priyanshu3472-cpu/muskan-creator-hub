import {
  MAX_PAYMENT_SCREENSHOT_DATA_URL_LENGTH,
  MAX_PAYMENT_SCREENSHOT_FILE_BYTES,
  type PaymentScreenshotMeta,
} from './orderLogic';

const ACCEPTED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function inferMimeType(file: File): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (ACCEPTED_MIME_TYPES.has(file.type)) {
    return file.type as 'image/jpeg' | 'image/png' | 'image/webp';
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
    img.src = src;
  });
}

/**
 * Validates and compresses a payment screenshot image (JPG, PNG, or WEBP)
 * into a compact data URL so it fits reliably inside the Firestore order record.
 */
export async function processPaymentScreenshotFile(file: File): Promise<{
  dataUrl: string;
  meta: PaymentScreenshotMeta;
}> {
  const mimeType = inferMimeType(file);
  if (!mimeType) {
    throw new Error('Please upload a JPG, PNG, or WEBP screenshot image.');
  }

  if (file.size <= 0 || file.size > MAX_PAYMENT_SCREENSHOT_FILE_BYTES) {
    throw new Error('Payment screenshot must be under 10 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const safeName = file.name.trim().slice(0, 160) || 'payment-screenshot.jpg';

  // If the image is already small (<= 160 KB data URL), preserve original sharpness directly.
  if (
    rawDataUrl.length <= 160_000 &&
    /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(rawDataUrl)
  ) {
    return {
      dataUrl: rawDataUrl,
      meta: {
        fileName: safeName,
        mimeType,
        sizeBytes: Math.round(file.size),
      },
    };
  }

  const img = await loadImage(rawDataUrl);
  const maxDimension = 960;
  const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Unable to process screenshot image in this browser.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const candidateQualities = [0.82, 0.68, 0.54, 0.4];
  let bestUrl = '';
  let outputMime: 'image/webp' | 'image/jpeg' = 'image/webp';

  for (const quality of candidateQualities) {
    const attempt = canvas.toDataURL('image/webp', quality);
    if (attempt.startsWith('data:image/webp;base64,')) {
      bestUrl = attempt;
      outputMime = 'image/webp';
    } else {
      bestUrl = canvas.toDataURL('image/jpeg', quality);
      outputMime = 'image/jpeg';
    }

    if (bestUrl.length <= MAX_PAYMENT_SCREENSHOT_DATA_URL_LENGTH - 20_000) {
      break;
    }
  }

  if (bestUrl.length > MAX_PAYMENT_SCREENSHOT_DATA_URL_LENGTH) {
    throw new Error(
      'Screenshot is still too large after compression. Please upload a cropped or smaller screenshot.'
    );
  }

  return {
    dataUrl: bestUrl,
    meta: {
      fileName: safeName,
      mimeType: outputMime,
      sizeBytes: Math.round(file.size),
    },
  };
}
