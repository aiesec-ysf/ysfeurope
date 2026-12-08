import { useContent } from '@/features/content/useContent';
import type { FaqCategory } from '@/lib/types';

export function useFaqs(category: FaqCategory) {
  return useContent((content) => content.faqs.filter((faq) => faq.category === category));
}
