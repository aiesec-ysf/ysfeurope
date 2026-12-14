import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { SITE_CONTENT_KEY } from '@/features/content/siteContent';
import type { SiteContent } from '@/lib/types';
import { applyDrafts } from './patch';
import {
  normaliseText,
  type Draft,
  type FromPreview,
  type PreviewTarget,
  type ToPreview,
} from './protocol';

const post = (message: FromPreview) => window.parent.postMessage(message, window.location.origin);

/** The smallest element around `start` that shows one of the targets' texts. */
function findTarget(start: Element, targets: PreviewTarget[]) {
  for (
    let node: Element | null = start;
    node && node !== document.body;
    node = node.parentElement
  ) {
    if (node.id === 'main') return null;
    const text = normaliseText(node.textContent ?? '');
    let best: { id: string; length: number } | null = null;
    for (const target of targets) {
      for (const needle of target.texts) {
        if (needle.length > (best?.length ?? 2) && text.includes(needle)) {
          best = { id: target.id, length: needle.length };
        }
      }
    }
    if (best) return { id: best.id, element: node };
  }
  return null;
}

/** The first element of the page that shows the target's text. */
function locate(target: PreviewTarget): Element | null {
  const candidates = document.querySelectorAll(
    '#main h1, #main h2, #main h3, #main h4, #main p, #main li, #main blockquote, #main figcaption, #main span, #main a, #main button, #main dd, header a, footer a, footer p',
  );
  for (const needle of [...target.texts].sort((a, b) => b.length - a.length)) {
    if (needle.length < 3) continue;
    for (const element of candidates) {
      if (normaliseText(element.textContent ?? '').includes(needle)) {
        return element.closest('section, article, li, header, footer') ?? element;
      }
    }
  }
  return null;
}

/**
 * Runs inside the admin's preview frame (loaded only there): shows the editor's drafts on the
 * real pages, outlines what can be edited under the pointer, and tells the editor what was
 * clicked. Links do not navigate; the editor chooses the page.
 */
export default function PreviewBridge() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => post({ type: 'ysf:ready', path: pathname }), [pathname]);

  useEffect(() => {
    let drafts: Draft[] = [];
    let targets: PreviewTarget[] = [];
    let base = queryClient.getQueryData<SiteContent>(SITE_CONTENT_KEY);

    const apply = () => {
      if (base) queryClient.setQueryData(SITE_CONTENT_KEY, applyDrafts(base, drafts));
    };
    // A fresh copy from the server (a live update) becomes the base; the drafts go on top.
    const unsubscribe = queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.query.queryKey[0] !== SITE_CONTENT_KEY[0]) return;
      if (event.action.type !== 'success' || event.action.manual) return;
      base = event.query.state.data as SiteContent;
      if (drafts.length) apply();
    });

    const outline = document.createElement('div');
    Object.assign(outline.style, {
      position: 'fixed',
      zIndex: '2147483647',
      pointerEvents: 'none',
      border: '2px dashed #8b5cf6',
      borderRadius: '10px',
      background: 'rgba(139, 92, 246, 0.06)',
      transition: 'all 120ms ease-out',
      display: 'none',
    } satisfies Partial<CSSStyleDeclaration>);
    document.body.append(outline);
    const frame = (element: Element | null) => {
      if (!element) {
        outline.style.display = 'none';
        return;
      }
      const box = element.getBoundingClientRect();
      Object.assign(outline.style, {
        display: 'block',
        top: `${box.top - 4}px`,
        left: `${box.left - 4}px`,
        width: `${box.width + 8}px`,
        height: `${box.height + 8}px`,
      });
    };

    const onMessage = (event: MessageEvent<ToPreview>) => {
      if (event.origin !== window.location.origin || event.source !== window.parent) return;
      const message = event.data;
      if (message.type === 'ysf:drafts') {
        drafts = message.drafts;
        base ??= queryClient.getQueryData<SiteContent>(SITE_CONTENT_KEY);
        apply();
      } else if (message.type === 'ysf:navigate') {
        void navigate(message.path);
        window.scrollTo(0, 0);
      } else if (message.type === 'ysf:targets') {
        targets = message.targets.map((target) => ({
          id: target.id,
          texts: target.texts.map((text) => normaliseText(text).slice(0, 80)).filter(Boolean),
        }));
      } else if (message.type === 'ysf:show') {
        const target = targets.find((item) => item.id === message.id);
        const element = target ? locate(target) : null;
        if (element) {
          element.scrollIntoView({ block: 'center', behavior: 'smooth' });
          window.setTimeout(() => frame(element), 450);
          window.setTimeout(() => frame(null), 2200);
        }
      }
    };

    let pending = 0;
    const onMove = (event: MouseEvent) => {
      cancelAnimationFrame(pending);
      pending = requestAnimationFrame(() => {
        frame(
          event.target instanceof Element
            ? (findTarget(event.target, targets)?.element ?? null)
            : null,
        );
      });
    };
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      // Links and form buttons would leave the page or send a form: the editor decides.
      if (event.target.closest('a[href], button[type="submit"]')) event.preventDefault();
      const hit = findTarget(event.target, targets);
      if (hit) post({ type: 'ysf:pick', id: hit.id });
    };
    const onSubmit = (event: Event) => event.preventDefault();
    const hide = () => frame(null);

    window.addEventListener('message', onMessage);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmit, true);
    document.addEventListener('mouseleave', hide);
    window.addEventListener('scroll', hide, { passive: true });
    return () => {
      unsubscribe();
      outline.remove();
      cancelAnimationFrame(pending);
      window.removeEventListener('message', onMessage);
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('submit', onSubmit, true);
      document.removeEventListener('mouseleave', hide);
      window.removeEventListener('scroll', hide);
    };
  }, [queryClient, navigate]);

  return null;
}
