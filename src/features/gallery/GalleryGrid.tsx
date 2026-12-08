import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Img } from '@/components/Img';
import { Modal } from '@/components/Modal';
import { useT } from '@/features/content/useT';
import type { GalleryPhoto } from '@/lib/types';

/** Photo grid; clicking a photo opens it larger in a keyboard-accessible lightbox. */
export function GalleryGrid({ photos }: { photos: GalleryPhoto[] }) {
  const t = useT();
  const [index, setIndex] = useState<number | null>(null);
  const current = index === null ? undefined : photos[index];
  const total = photos.length;

  useEffect(() => {
    if (index === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') setIndex((i) => (i === null ? i : (i + 1) % total));
      if (event.key === 'ArrowLeft') setIndex((i) => (i === null ? i : (i - 1 + total) % total));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, total]);

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {photos.map((photo, i) => (
          <li key={photo.id}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group block w-full overflow-hidden rounded-card bg-primary-tint"
            >
              <Img
                image={photo.image}
                sizes="(min-width: 1280px) 384px, (min-width: 1024px) 31vw, 48vw"
                className="aspect-[3/2] w-full object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.04]"
              />
            </button>
          </li>
        ))}
      </ul>

      <Modal
        open={current !== undefined}
        onClose={() => setIndex(null)}
        title={current?.caption || t('gallery.photo_of', { current: (index ?? 0) + 1, total })}
        size="xl"
      >
        {current && index !== null ? (
          <figure className="mt-4">
            <div className="flex items-center justify-center overflow-hidden rounded-card bg-ink">
              <Img
                key={current.id}
                image={current.image}
                sizes="(min-width: 1024px) 960px, 100vw"
                priority
                className="max-h-[68dvh] w-auto object-contain"
              />
            </div>
            <figcaption className="mt-4 flex items-center justify-between gap-4">
              <span className="text-sm text-muted">
                {t('gallery.photo_of', { current: index + 1, total })}
              </span>
              <span className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIndex((index - 1 + total) % total)}
                  aria-label={t('gallery.previous')}
                  className="inline-flex size-11 items-center justify-center rounded-full border border-line hover:border-primary hover:text-primary-dark"
                >
                  <ChevronLeft aria-hidden="true" className="size-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setIndex((index + 1) % total)}
                  aria-label={t('gallery.next')}
                  className="inline-flex size-11 items-center justify-center rounded-full border border-line hover:border-primary hover:text-primary-dark"
                >
                  <ChevronRight aria-hidden="true" className="size-5" />
                </button>
              </span>
            </figcaption>
          </figure>
        ) : null}
      </Modal>
    </>
  );
}
