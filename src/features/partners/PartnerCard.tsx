import { ArrowRight } from 'lucide-react';
import { Img } from '@/components/Img';
import { ProfileLink } from '@/components/ProfileLink';
import { useT } from '@/features/content/useT';
import { cn } from '@/lib/cn';
import { firstParagraph } from '@/lib/text';
import type { Partner } from '@/lib/types';

/** The partner's LinkedIn and website icons (nothing when it has neither). */
export function PartnerLinks({
  partner,
  size = 'sm',
  className,
}: {
  partner: Pick<Partner, 'name' | 'linkedin_url' | 'website_url'>;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const t = useT();
  if (!partner.linkedin_url && !partner.website_url) return null;
  return (
    <div className={cn('flex items-center', className)}>
      {partner.linkedin_url ? (
        <ProfileLink
          kind="linkedin"
          href={partner.linkedin_url}
          label={t('partner.on_linkedin', { name: partner.name })}
          size={size}
        />
      ) : null}
      {partner.website_url ? (
        <ProfileLink
          kind="website"
          href={partner.website_url}
          label={t('partner.website', { name: partner.name })}
          size={size}
        />
      ) : null}
    </div>
  );
}

interface PartnerCardProps {
  partner: Partner;
  /** Opens the partner's full profile. */
  onSelect: () => void;
  /** `lg` for main partners: a wider logo area and a bigger name. */
  size?: 'md' | 'lg';
  headingLevel?: 'h3' | 'h4';
}

/**
 * A glass card: the partner's logo on white, then its name with its LinkedIn and website icons
 * under it. The name is a button stretched over the whole card that opens the full profile.
 * With a mouse (or keyboard focus) the border lights up in moving neon purple and a small card
 * with the start of the description slides up over the logo.
 */
export function PartnerCard({
  partner,
  onSelect,
  size = 'md',
  headingLevel: Heading = 'h3',
}: PartnerCardProps) {
  const t = useT();
  const large = size === 'lg';
  const teaser = firstParagraph(partner.description);

  return (
    <article className="group glass hover-neon flex h-full flex-col rounded-card glass-light has-[[data-card-action]:focus-visible]:outline-3 has-[[data-card-action]:focus-visible]:outline-offset-4 has-[[data-card-action]:focus-visible]:outline-primary">
      <div
        className={cn(
          'relative overflow-hidden rounded-t-card border-b border-line bg-white',
          large ? 'aspect-[2/1]' : 'aspect-[3/2]',
        )}
      >
        <div className="flex size-full items-center justify-center p-4 sm:p-6">
          {partner.logo ? (
            // The name is right under the logo, so the logo needs no text alternative of its own.
            <Img
              image={partner.logo}
              alt=""
              sizes={large ? '336px' : '240px'}
              className={cn(
                'w-auto max-w-full object-contain transition-transform duration-500 ease-soft group-hover:scale-[1.04]',
                large ? 'max-h-20 sm:max-h-28' : 'max-h-14 sm:max-h-20',
              )}
            />
          ) : (
            <span aria-hidden="true" className="text-center text-xl font-semibold text-ink">
              {partner.name}
            </span>
          )}
        </div>

        {/* Hover preview. Screen readers skip it: the profile it leads to has the full text. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2.5 bottom-2.5 translate-y-[calc(100%_+_0.625rem)] opacity-0 transition-[translate,opacity] duration-500 ease-soft group-hover:translate-y-0 group-hover:opacity-100 group-has-[[data-card-action]:focus-visible]:translate-y-0 group-has-[[data-card-action]:focus-visible]:opacity-100"
        >
          <div className="glass rounded-[10px] p-4 text-white glass-purple">
            {teaser ? (
              <p className={cn('text-sm leading-relaxed', large ? 'line-clamp-4' : 'line-clamp-3')}>
                {teaser}
              </p>
            ) : null}
            <p
              className={cn(
                'inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.08em] uppercase',
                teaser && 'mt-3',
              )}
            >
              {t('partner.view_details')}
              <ArrowRight className="size-3.5" />
            </p>
          </div>
        </div>
      </div>

      <div className={cn('flex flex-1 flex-col', large ? 'p-5 sm:p-6' : 'p-4 sm:p-5')}>
        <Heading
          className={cn(
            'leading-snug font-semibold',
            large ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg',
          )}
        >
          <button
            type="button"
            onClick={onSelect}
            data-card-action=""
            className='text-left after:absolute after:inset-0 after:rounded-card after:content-[""] focus-visible:outline-none'
          >
            {partner.name}
          </button>
        </Heading>
        {/* Above the stretched button, so a click opens the link rather than the profile. */}
        <PartnerLinks
          partner={partner}
          size={large ? 'md' : 'sm'}
          className={cn('relative z-10 mt-auto pt-2', large ? '-ml-1.5' : '-ml-1')}
        />
      </div>
    </article>
  );
}
