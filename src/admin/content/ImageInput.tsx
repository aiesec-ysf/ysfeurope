import { ImagePlus, LoaderCircle, Trash2, Upload } from 'lucide-react';
import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { cn } from '@/lib/cn';
import { HERO_IMAGE, IMAGE_PRESETS, imageUrl } from '@/lib/images';
import type { ImageAsset } from '@/lib/types';
import { describeError } from '../lib/errors';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { inputClass } from '../ui/Field';
import { toast } from '../ui/toast';
import type { FieldDef } from './types';
import { ACCEPTED_IMAGES, readImage, uploadImage, type Crop } from './upload';
import { useUploadNotice } from './uploads';

type Corner = 'nw' | 'ne' | 'sw' | 'se';
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** The largest crop with this shape (width ÷ height of the fractions), centred. */
function initialCrop(ratio?: number): Crop {
  if (!ratio) return { x: 0, y: 0, w: 1, h: 1 };
  let w = 1;
  let h = w / ratio;
  if (h > 1) {
    h = 1;
    w = ratio;
  }
  return { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
}

function resize(start: Crop, corner: Corner, dx: number, dy: number, ratio?: number): Crop {
  const left = corner === 'nw' || corner === 'sw';
  const top = corner === 'nw' || corner === 'ne';
  const anchorX = left ? start.x + start.w : start.x;
  const anchorY = top ? start.y + start.h : start.y;
  const maxW = left ? anchorX : 1 - anchorX;
  const maxH = top ? anchorY : 1 - anchorY;
  let w = clamp(start.w + (left ? -dx : dx), 0.05, maxW);
  let h = clamp(start.h + (top ? -dy : dy), 0.05, maxH);
  if (ratio) {
    if (w / h > ratio) h = w / ratio;
    else w = h * ratio;
    if (w > maxW) [w, h] = [maxW, maxW / ratio];
    if (h > maxH) [w, h] = [maxH * ratio, maxH];
  }
  return { x: left ? anchorX - w : anchorX, y: top ? anchorY - h : anchorY, w, h };
}

const SHAPES = [
  { label: 'Free', value: 0 },
  { label: 'Original', value: -1 },
  { label: 'Square', value: 1 },
  { label: '4:5', value: 4 / 5 },
  { label: '3:2', value: 3 / 2 },
  { label: '16:9', value: 16 / 9 },
];

interface CropDialogProps {
  image: HTMLImageElement | null;
  title: string;
  /** Fixed shape (width ÷ height in pixels); none lets the person choose. */
  aspect?: number;
  largest: number;
  onCancel: () => void;
  onDone: (crop: Crop) => void;
}

/** Choose the part of the picture to keep: drag the frame or its corners, or use the keys. */
function CropDialog({ image, title, aspect, largest, onCancel, onDone }: CropDialogProps) {
  const [shape, setShape] = useState(aspect ?? 0);
  const natural = image ? image.naturalWidth / image.naturalHeight : 1;
  const pixelRatio = aspect ?? (shape === -1 ? natural : shape);
  // In fractions of the image, a pixel shape p is p ÷ (width ÷ height of the image).
  const ratio = pixelRatio ? pixelRatio / natural : undefined;
  const cropKey = `${image?.src ?? ''}|${ratio ?? 'free'}`;
  const [stored, setStored] = useState<{ key: string; crop: Crop }>({
    key: '',
    crop: initialCrop(),
  });
  const crop = stored.key === cropKey ? stored.crop : initialCrop(ratio);
  const setCrop = (next: Crop | ((current: Crop) => Crop)) =>
    setStored({ key: cropKey, crop: typeof next === 'function' ? next(crop) : next });
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: 'move' | Corner; x: number; y: number; start: Crop } | null>(null);

  const begin = (mode: 'move' | Corner, event: ReactPointerEvent) => {
    event.preventDefault();
    event.stopPropagation();
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    drag.current = { mode, x: event.clientX, y: event.clientY, start: crop };
  };
  const move = (event: ReactPointerEvent) => {
    const current = drag.current;
    const rect = box.current?.getBoundingClientRect();
    if (!current || !rect) return;
    const dx = (event.clientX - current.x) / rect.width;
    const dy = (event.clientY - current.y) / rect.height;
    const { start } = current;
    setCrop(
      current.mode === 'move'
        ? {
            ...start,
            x: clamp(start.x + dx, 0, 1 - start.w),
            y: clamp(start.y + dy, 0, 1 - start.h),
          }
        : resize(start, current.mode, dx, dy, ratio),
    );
  };
  const onKey = (event: React.KeyboardEvent) => {
    const step = event.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = moves[event.key];
    if (delta) {
      event.preventDefault();
      setCrop((c) => ({
        ...c,
        x: clamp(c.x + delta[0], 0, 1 - c.w),
        y: clamp(c.y + delta[1], 0, 1 - c.h),
      }));
    } else if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault();
      const grow = event.key === '-' ? -step : step;
      setCrop((c) => resize(c, 'se', grow, ratio ? grow / ratio : grow, ratio));
    }
  };

  const outWidth = image ? Math.round(crop.w * image.naturalWidth) : 0;
  const outHeight = image ? Math.round(crop.h * image.naturalHeight) : 0;

  return (
    <Dialog
      open={Boolean(image)}
      onClose={onCancel}
      title={title}
      description="Drag the frame or its corners. With the keyboard: arrow keys move it, + and − resize it."
      size="lg"
      footer={
        <>
          <Button onClick={onCancel}>Cancel</Button>
          <Button variant="primary" onClick={() => onDone(crop)}>
            Use this crop
          </Button>
        </>
      }
    >
      {aspect === undefined ? (
        <div role="group" aria-label="Shape" className="mb-3 flex flex-wrap gap-1.5">
          {SHAPES.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={shape === option.value}
              onClick={() => setShape(option.value)}
              className={cn(
                'rounded-md border px-2.5 py-1 text-[0.8125rem]',
                shape === option.value
                  ? 'border-a-accent bg-a-accent-soft text-a-accent-text'
                  : 'border-a-border hover:bg-a-hover',
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      ) : null}
      {image ? (
        <div className="bg-a-bg flex justify-center rounded-lg p-2">
          <div
            ref={box}
            className="relative touch-none overflow-hidden select-none"
            onPointerMove={move}
            onPointerUp={() => (drag.current = null)}
          >
            <img
              src={image.src}
              alt=""
              className="block max-h-[55vh] max-w-full"
              draggable={false}
            />
            <button
              type="button"
              aria-label={`Crop frame, ${outWidth} by ${outHeight} pixels`}
              onPointerDown={(event) => begin('move', event)}
              onKeyDown={onKey}
              className="focus-visible:outline-a-accent absolute cursor-move border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.55)] outline-offset-2"
              style={{
                left: `${crop.x * 100}%`,
                top: `${crop.y * 100}%`,
                width: `${crop.w * 100}%`,
                height: `${crop.h * 100}%`,
              }}
            >
              {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => (
                <span
                  key={corner}
                  aria-hidden="true"
                  onPointerDown={(event) => begin(corner, event)}
                  className={cn(
                    'absolute size-4 rounded-sm border-2 border-white bg-black/40',
                    corner === 'nw' && '-top-2 -left-2 cursor-nwse-resize',
                    corner === 'ne' && '-top-2 -right-2 cursor-nesw-resize',
                    corner === 'sw' && '-bottom-2 -left-2 cursor-nesw-resize',
                    corner === 'se' && '-right-2 -bottom-2 cursor-nwse-resize',
                  )}
                />
              ))}
            </button>
          </div>
        </div>
      ) : null}
      <p className="text-a-muted mt-2 text-[0.8125rem]">
        {outWidth} × {outHeight} px
        {outWidth && outWidth < largest
          ? ` · smaller than the ${largest} px the site can show: it may look soft on large screens.`
          : ''}
      </p>
    </Dialog>
  );
}

interface ImageInputProps {
  id: string;
  field: FieldDef;
  value: ImageAsset | null;
  onChange: (value: ImageAsset | null) => void;
  error?: string;
  disabled?: boolean;
  describedBy?: string;
}

/** Upload (with crop), alt text, replace and remove. New sizes are made in the browser. */
export function ImageInput({
  id,
  field,
  value,
  onChange,
  error,
  disabled,
  describedBy,
}: ImageInputProps) {
  const config = field.image;
  const hero = config?.folder === 'hero';
  const file = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<{
    image: HTMLImageElement;
    name: string;
    landscape?: Crop;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [version, setVersion] = useState(0);
  const notice = useUploadNotice();
  if (!config) return null;
  const widths = IMAGE_PRESETS[config.preset];

  const open = async (chosen: File | undefined) => {
    if (!chosen) return;
    try {
      setStep({ image: await readImage(chosen), name: chosen.name.replace(/\.[^.]+$/, '') });
    } catch (problem) {
      toast.error('That image cannot be used', { description: describeError(problem) });
    }
  };

  const finish = async (crop: Crop) => {
    if (!step) return;
    if (hero && !step.landscape) {
      setStep({ ...step, landscape: crop });
      return;
    }
    const { image, name } = step;
    setStep(null);
    setBusy(true);
    try {
      const alt = value?.alt ?? '';
      if (hero && step.landscape) {
        const landscape = await uploadImage({
          image,
          crop: step.landscape,
          bucket: 'site',
          widths: HERO_IMAGE.landscape.widths,
          alt,
          fixedPath: HERO_IMAGE.landscape.path,
        });
        const portrait = await uploadImage({
          image,
          crop,
          bucket: 'site',
          widths: HERO_IMAGE.portrait.widths,
          alt,
          fixedPath: HERO_IMAGE.portrait.path,
        });
        onChange({
          ...landscape,
          focal: { x: 0.5, y: 0.5 },
          portrait: {
            path: portrait.path,
            widths: portrait.widths,
            width: portrait.width,
            height: portrait.height,
          },
        });
      } else {
        const uploaded = await uploadImage({
          image,
          crop,
          bucket: config.bucket,
          widths,
          alt,
          folder: config.folder,
          name,
        });
        // The editor deletes it again if it is never saved.
        notice?.(uploaded);
        onChange(uploaded);
      }
      setVersion((v) => v + 1);
      toast.success('Image uploaded', {
        description: alt ? undefined : 'Add a description for people who cannot see it.',
      });
    } catch (problem) {
      toast.error('The image was not uploaded', { description: describeError(problem) });
    } finally {
      URL.revokeObjectURL(image.src);
      setBusy(false);
    }
  };

  const thumb = value ? imageUrl(value.bucket, value.path, Math.min(...value.widths)) : null;

  return (
    <div className="space-y-2">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          if (!disabled) void open(event.dataTransfer.files[0]);
        }}
        className={cn(
          'border-a-border flex items-center gap-3 rounded-lg border border-dashed p-2.5',
          over && 'border-a-accent bg-a-accent-soft',
          error && 'border-a-danger',
        )}
      >
        <div className="bg-a-bg flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md">
          {busy ? (
            <LoaderCircle aria-hidden="true" className="text-a-muted size-5 animate-spin" />
          ) : thumb ? (
            // A cache-busting query for the hero, whose files are replaced in place.
            <img
              src={hero ? `${thumb}?v=${version}` : thumb}
              alt=""
              className="size-full object-contain"
            />
          ) : (
            <ImagePlus aria-hidden="true" className="text-a-faint size-5" />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <input
            ref={file}
            id={id}
            type="file"
            accept={ACCEPTED_IMAGES}
            className="sr-only"
            disabled={disabled || busy}
            aria-describedby={describedBy}
            onChange={(event) => {
              void open(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <Button
            size="sm"
            icon={<Upload aria-hidden="true" />}
            disabled={disabled || busy}
            onClick={() => file.current?.click()}
          >
            {busy ? 'Uploading…' : value ? 'Replace' : 'Upload'}
          </Button>
          {value && !hero ? (
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 aria-hidden="true" />}
              disabled={disabled || busy}
              onClick={() => onChange(null)}
            >
              Remove
            </Button>
          ) : null}
          <span className="text-a-faint text-[0.8125rem]">
            {value ? `${value.width} × ${value.height} px` : 'or drop an image here'}
          </span>
        </div>
      </div>
      {value ? (
        <input
          aria-label={`${field.label}: description (alt text)`}
          placeholder="Describe the image for people who cannot see it"
          value={value.alt}
          maxLength={300}
          disabled={disabled}
          onChange={(event) => onChange({ ...value, alt: event.target.value })}
          className={cn(inputClass, 'h-9 text-sm')}
        />
      ) : null}
      <CropDialog
        image={step?.image ?? null}
        title={
          hero
            ? step?.landscape
              ? 'Crop for phones (portrait)'
              : 'Crop for wide screens (landscape)'
            : `Crop: ${field.label}`
        }
        aspect={
          hero
            ? step?.landscape
              ? HERO_IMAGE.portrait.width / HERO_IMAGE.portrait.height
              : HERO_IMAGE.landscape.width / HERO_IMAGE.landscape.height
            : config.aspect
        }
        largest={
          hero
            ? step?.landscape
              ? HERO_IMAGE.portrait.width
              : HERO_IMAGE.landscape.width
            : Math.max(...widths)
        }
        onCancel={() => {
          if (step) URL.revokeObjectURL(step.image.src);
          setStep(null);
        }}
        onDone={(crop) => void finish(crop)}
      />
    </div>
  );
}
