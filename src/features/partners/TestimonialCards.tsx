import { Img } from '@/components/Img';
import { Reveal } from '@/components/Reveal';
import type { Testimonial } from '@/lib/types';

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

/** What partners say: the quote, then who said it (photo or initials, name, role, company). */
export function TestimonialCards({ testimonials }: { testimonials: Testimonial[] }) {
  return (
    <ul className="mt-12 grid gap-6 md:grid-cols-3">
      {testimonials.map((item, index) => (
        <li key={item.id}>
          <Reveal delay={index * 80} className="h-full">
            <figure className="glass flex h-full hover-lift moving-border-hover flex-col rounded-card p-6 glass-light sm:p-8">
              <blockquote className="text-lg leading-relaxed text-ink">
                <p>“{item.quote}”</p>
              </blockquote>
              <figcaption className="mt-auto flex items-center gap-4 pt-8">
                <span className="size-12 shrink-0 overflow-hidden rounded-full bg-primary-tint">
                  {item.photo ? (
                    <Img
                      image={item.photo}
                      alt=""
                      sizes="48px"
                      className="size-full object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex size-full items-center justify-center text-base font-semibold text-primary-dark"
                    >
                      {initials(item.author_name)}
                    </span>
                  )}
                </span>
                <span>
                  <span className="block font-semibold text-ink">{item.author_name}</span>
                  <span className="block text-sm text-muted">
                    {[item.author_role, item.organisation].filter(Boolean).join(', ')}
                  </span>
                </span>
              </figcaption>
            </figure>
          </Reveal>
        </li>
      ))}
    </ul>
  );
}
