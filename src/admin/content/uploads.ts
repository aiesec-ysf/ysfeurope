import { createContext, useCallback, useContext, useEffect, useRef } from 'react';
import { imageKey, removeUnusedImages, type StoredImage } from './storage';

/** Lets the editor around an image field know about each upload. */
export const UploadsContext = createContext<((image: StoredImage) => void) | null>(null);

export const useUploadNotice = () => useContext(UploadsContext);

/**
 * Keeps an editor from leaving files behind. Images are uploaded as soon as they are chosen,
 * before saving: when the editor closes without saving, its uploads are deleted; after a save,
 * the images it replaced or removed are, unless another item still shows them.
 */
export function useUploadCleanup() {
  const uploads = useRef<StoredImage[]>([]);

  const remember = useCallback((image: StoredImage) => {
    uploads.current.push(image);
  }, []);

  // Closing without saving. Uploads that were saved are in use, so they stay.
  useEffect(
    () => () => {
      const left = uploads.current;
      uploads.current = [];
      if (left.length) void removeUnusedImages(left);
    },
    [],
  );

  /** After a save: `before` were the images saved until now, `kept` are those in use now. */
  const settle = useCallback((before: StoredImage[], kept: StoredImage[]) => {
    const keep = new Set(kept.map((image) => imageKey(image.bucket, image.path)));
    const isKept = (image: StoredImage) => keep.has(imageKey(image.bucket, image.path));
    const drop = [...before, ...uploads.current].filter((image) => !isKept(image));
    uploads.current = uploads.current.filter(isKept);
    if (drop.length) void removeUnusedImages(drop);
  }, []);

  return { remember, settle };
}
