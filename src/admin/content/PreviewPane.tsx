import { ExternalLink, Monitor, RotateCw, Smartphone, Tablet } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import type { Draft, FromPreview, PreviewTarget, ToPreview } from '@/features/preview/protocol';
import { IconButton } from '../ui/Button';

const DEVICES = [
  { id: 'desktop', label: 'Desktop', width: 1280, Icon: Monitor },
  { id: 'tablet', label: 'Tablet', width: 768, Icon: Tablet },
  { id: 'phone', label: 'Phone', width: 390, Icon: Smartphone },
] as const;

const BASE = import.meta.env.BASE_URL;

interface PreviewPaneProps {
  /** The page of the site to show, e.g. "/speakers". */
  path: string;
  drafts: Draft[];
  targets: PreviewTarget[];
  onPick?: (id: string) => void;
  /** Scrolls the preview to a target; a new object repeats it. */
  focus?: { id: string } | null;
  className?: string;
}

/**
 * The real site in a frame, in preview mode: unsaved changes show as they are typed, and a
 * click on a part of the page tells the editor which fields to open.
 */
export function PreviewPane({ path, drafts, targets, onPick, focus, className }: PreviewPaneProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [device, setDevice] = useState<(typeof DEVICES)[number]>(DEVICES[0]);
  const [framePath, setFramePath] = useState<string | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [source, setSource] = useState(() => ({ path, key: 0 }));
  const pick = useRef(onPick);
  useEffect(() => {
    pick.current = onPick;
  });

  const send = useCallback((message: ToPreview) => {
    frame.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);

  useEffect(() => {
    const onMessage = (event: MessageEvent<FromPreview>) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow)
        return;
      if (event.data.type === 'ysf:ready') setFramePath(event.data.path);
      else if (event.data.type === 'ysf:pick') pick.current?.(event.data.id);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const ready = framePath !== null;
  const draftsKey = JSON.stringify(drafts);
  const targetsKey = JSON.stringify(targets);

  useEffect(() => {
    if (ready && framePath !== path) send({ type: 'ysf:navigate', path });
  }, [ready, framePath, path, send]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(
      () => send({ type: 'ysf:drafts', drafts: JSON.parse(draftsKey) as Draft[] }),
      120,
    );
    return () => window.clearTimeout(timer);
  }, [ready, framePath, draftsKey, send]);

  useEffect(() => {
    if (ready) send({ type: 'ysf:targets', targets: JSON.parse(targetsKey) as PreviewTarget[] });
  }, [ready, framePath, targetsKey, send]);

  useEffect(() => {
    if (ready && focus) send({ type: 'ysf:show', id: focus.id });
  }, [ready, focus, send]);

  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const scale = size.width ? Math.min(1, size.width / device.width) : 1;
  const left = Math.max(0, (size.width - device.width * scale) / 2);

  return (
    <section
      aria-label="Preview"
      className={cn(
        'border-a-border bg-a-surface flex flex-col overflow-hidden rounded-xl border',
        className,
      )}
    >
      <div className="border-a-border flex items-center gap-2 border-b px-3 py-1.5">
        <p className="text-a-muted min-w-0 flex-1 truncate text-[0.8125rem]">
          <span className="text-a-text font-medium">Preview</span> · {path}
          {drafts.length ? (
            <span className="text-a-warning"> · with your unsaved changes</span>
          ) : null}
        </p>
        <div role="group" aria-label="Screen size" className="flex">
          {DEVICES.map((option) => (
            <IconButton
              key={option.id}
              label={`${option.label} (${option.width} px)`}
              size="sm"
              aria-pressed={device.id === option.id}
              className={cn(device.id === option.id && 'bg-a-hover text-a-text')}
              onClick={() => setDevice(option)}
            >
              <option.Icon aria-hidden="true" />
            </IconButton>
          ))}
        </div>
        <IconButton
          label="Reload the preview"
          size="sm"
          onClick={() => {
            setFramePath(null);
            setSource((current) => ({ path, key: current.key + 1 }));
          }}
        >
          <RotateCw aria-hidden="true" />
        </IconButton>
        <a
          href={`${BASE}${path.replace(/^\//, '')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-a-muted hover:bg-a-hover hover:text-a-text inline-flex size-8 items-center justify-center rounded-md [&_svg]:size-4"
        >
          <ExternalLink aria-hidden="true" />
          <span className="sr-only">Open the live page in a new tab</span>
        </a>
      </div>
      <div ref={holder} className="bg-a-bg relative min-h-0 flex-1 overflow-hidden">
        {size.width ? (
          <iframe
            key={source.key}
            ref={frame}
            title="Preview of the site"
            src={`${BASE}${source.path.replace(/^\//, '')}?preview=1`}
            className="absolute top-0 origin-top-left border-0 bg-white"
            style={{
              left,
              width: device.width,
              height: size.height / scale,
              transform: `scale(${scale})`,
            }}
          />
        ) : null}
        {!ready ? (
          <p className="text-a-muted absolute inset-x-0 top-6 text-center text-[0.8125rem]">
            Loading the site…
          </p>
        ) : null}
      </div>
      <p className="border-a-border text-a-faint border-t px-3 py-1.5 text-[0.75rem]">
        Click a part of the page to edit it. Links don't open here.
      </p>
    </section>
  );
}
