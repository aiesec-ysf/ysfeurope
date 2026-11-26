import { Plus } from 'lucide-react';
import { RichText } from '@/components/RichText';
import type { Faq } from '@/lib/types';

/** Accordion built on native <details>: keyboard accessible and works without JavaScript. */
export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {faqs.map((faq) => (
        <details key={faq.id} className="group">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg leading-snug font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
            <span>{faq.question}</span>
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-tint text-primary-dark transition-transform duration-200 group-open:rotate-45">
              <Plus aria-hidden="true" className="size-5" />
            </span>
          </summary>
          <RichText text={faq.answer} className="max-w-3xl pr-12 pb-6 text-muted" />
        </details>
      ))}
    </div>
  );
}
