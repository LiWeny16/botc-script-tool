import { SimpleImageAttachmentAdapter } from '@assistant-ui/react';

const mb = 1024 * 1024;
const maxBytes = 3 * mb;
export const maxImages = 4;
const types = ['image/png', 'image/jpeg', 'image/webp'];

// Bound each inline payload before base64 encoding. Leave small screenshots intact
// to preserve fine text. Larger images are resized locally, never via a proxy.
async function prepareImage(file: File) {
  if (!types.includes(file.type) || !file.size || file.size > 12 * mb) throw new Error('Invalid image');
  const bitmap = await createImageBitmap(file);
  try {
    const edge = Math.max(bitmap.width, bitmap.height);
    if (file.size <= maxBytes && edge <= 4096) return file;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 2560 / edge);
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Cannot resize image');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.91, 0.78, 0.62]) {
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (blob && blob.size <= maxBytes) {
        return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: blob.type });
      }
    }
    throw new Error('Image too large');
  } finally {
    bitmap.close();
  }
}

export function imageAdapter(notify: (failed: boolean) => void) {
  const adapter = new SimpleImageAttachmentAdapter();
  const add = adapter.add.bind(adapter);
  adapter.accept = types.join(',');
  adapter.add = async ({ file }) => {
    try {
      const image = await prepareImage(file);
      notify(false);
      return add({ file: image });
    } catch (error) {
      notify(true);
      throw error;
    }
  };
  return adapter;
}
