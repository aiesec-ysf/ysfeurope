import { useId } from 'react';
import { Img } from '@/components/Img';
import { Modal } from '@/components/Modal';
import { RichText } from '@/components/RichText';
import { useT } from '@/features/content/useT';
import type { Partner } from '@/lib/types';
import { PartnerLinks } from './PartnerCard';

interface PartnerProfileProps {
  /** The partner to show; null closes the profile. */
  partner: Partner | null;
  onClose: () => void;
}

/** A partner's full profile in a modal: logo, tier, name, links and the whole description. */
export function PartnerProfile({ partner, onClose }: PartnerProfileProps) {
  const t = useT();
  const titleId = useId();

  return (
    <Modal open={partner !== null} onClose={onClose} labelledBy={titleId} size="lg">
      {partner ? (
        <>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
            {/* Narrower than the dialog on phones, so the close button stays clear of it. */}
            <div className="flex aspect-[2/1] w-56 max-w-[calc(100%-3.5rem)] shrink-0 items-center justify-center rounded-card border border-line bg-white p-5 sm:w-64">
              {partner.logo ? (
                <Img
                  image={partner.logo}
                  alt=""
                  sizes="(min-width: 640px) 216px, 184px"
                  className="max-h-full w-auto max-w-full object-contain"
                />
              ) : (
                <span aria-hidden="true" className="text-center text-lg font-semibold">
                  {partner.name}
                </span>
              )}
            </div>
            <div className="min-w-0 sm:pr-10">
              <p className="text-eyebrow text-primary uppercase">
                {t(`partner.tier.${partner.tier}`)}
              </p>
              <h2
                id={titleId}
                className="mt-2 text-xl leading-tight font-semibold sm:text-[1.75rem]"
              >
                {partner.name}
              </h2>
              <PartnerLinks partner={partner} size="md" className="mt-3 -ml-1.5" />
            </div>
          </div>
          {partner.description ? (
            <RichText text={partner.description} className="mt-6 text-muted sm:mt-8" />
          ) : null}
        </>
      ) : null}
    </Modal>
  );
}
