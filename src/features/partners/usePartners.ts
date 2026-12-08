import { useContent } from '@/features/content/useContent';
import type { SiteContent } from '@/lib/types';

const selectPartners = (content: SiteContent) => content.partners;
const selectPackages = (content: SiteContent) => content.packages;
const selectTestimonials = (content: SiteContent) => content.testimonials;

/** Published partners in display order. */
export function usePartners() {
  return useContent(selectPartners);
}

/** Partnership packages, for the Partner with us page. */
export function usePackages() {
  return useContent(selectPackages);
}

/** Partner testimonials, for the Partner with us page. */
export function useTestimonials() {
  return useContent(selectTestimonials);
}
